import {seed} from './fixtures/base-snapshot'
import assert from 'node:assert/strict'
import {conversationComposer} from '../packages/demo/composer'
import {DemoModel,STORAGE_KEY,type Snapshot} from '../packages/demo/model'
import {conversationInfo,conversationScope,conversationMembers,resolveRecipient,WORKSPACE_CONVERSATION} from '../packages/demo/collaboration'
import {conversationList} from '../packages/demo/workspace-navigation'
import {presentConversation} from '../packages/demo/conversation/presentation'
import {conversationWork,conversationFiles,conversationArtifact} from '../packages/demo/conversation/queries'
let now=1000
const values=new Map<string,string>(),storage={getItem:(key:string)=>values.get(key)??null,setItem:(key:string,value:string)=>{values.set(key,value)}}
const legacy=seed();Reflect.deleteProperty(legacy,'conversations')
legacy.messages=legacy.messages.filter(m=>m.id!=='message-seed-human')
legacy.messages.push({id:'human-1',author:'李明',content:'导航需要更清楚',created:200,taskId:'task-demo'},{id:'global-2',author:'李明',content:'先讨论方案',created:100})
values.set(STORAGE_KEY,JSON.stringify(legacy))
const model=new DemoModel(storage,()=>now,false,false)
assert.equal(conversationList(model.getSnapshot()).length,2)
assert.equal(conversationList(model.getSnapshot()).find(c=>c.id===WORKSPACE_CONVERSATION)?.summary,'先讨论方案')
assert.equal(conversationScope(model.getSnapshot(),'task-demo'),'task-demo')
assert.equal(presentConversation(model.getSnapshot(),'task-demo').timeline.filter(m=>m.kind==='message').length,1)
assert.ok(conversationMembers(model.getSnapshot(),'task-demo').some(m=>m.name==='李明'&&m.kind==='human'))
assert.equal(resolveRecipient(model.getSnapshot(),'可以请 @Atlas 看看吗？','developer').id,'developer')
assert.equal(resolveRecipient(model.getSnapshot(),'@Atlas 请检查','developer').id,'reviewer')
assert.equal(resolveRecipient(model.getSnapshot(),'@李明 好的','developer').kind,'human')
assert.equal(resolveRecipient(model.getSnapshot(),'@不存在 请处理','developer').kind,'unknown')
const before=model.getSnapshot().tasks.length
const attachment={id:'notes',name:'notes.md',size:10,type:'text/markdown',excerpt:'讨论材料'}
assert.equal(await model.converse('task-demo','@李明 请看附件','developer','workstation',[attachment]),'task-demo')
assert.equal(model.getSnapshot().tasks.length,before)
assert.equal(model.getSnapshot().messages.at(-1)?.recipient?.id,'legacy:李明')
assert.equal(conversationFiles(model.getSnapshot(),'task-demo').at(-1)?.id,'notes')
assert.ok(presentConversation(model.getSnapshot(),'task-demo').timeline.some(item=>item.kind==='message'&&item.message.content==='@李明 请看附件'))
assert.equal(conversationList(model.getSnapshot()).filter(c=>c.id==='task-demo').length,1)
await model.coordinator('task-demo','reviewer')
assert.equal(conversationInfo(model.getSnapshot(),'task-demo')?.coordinatorId,'reviewer')
assert.equal(model.getSnapshot().tasks.find(t=>t.id==='task-demo')?.botId,'developer')
now+=100
const directed=await model.converse('task-demo','@Aria 测试','reviewer','workstation')
assert.equal(model.getSnapshot().tasks.find(t=>t.id===directed)?.botId,'designer')
assert.equal(conversationInfo(model.getSnapshot(),directed)?.coordinatorId,'reviewer')
assert.equal(conversationScope(model.getSnapshot(),directed),'task-demo')
assert.equal(conversationList(model.getSnapshot()).filter(c=>c.id==='task-demo').length,1)
now+=9000;model.advance()
assert.equal(model.getSnapshot().tasks.find(t=>t.id===directed)?.artifactId,undefined)
const casual=await model.converse(directed,'一起聊聊','reviewer','workstation')
assert.equal(model.getSnapshot().tasks.find(t=>t.id===casual)?.delegations,undefined)
assert.equal(conversationComposer(model.getSnapshot(),casual,'@李明 好的','reviewer','workstation').busy,false)
await model.converse(casual,'@李明 运行中留言','reviewer','workstation')
now+=9000;model.advance()
const oldArtifact=conversationArtifact(model.getSnapshot(),directed)
assert.equal(oldArtifact?.id,'artifact-demo')
const next=await model.converse(directed,'你好','reviewer','workstation')
assert.equal(model.getSnapshot().tasks.find(t=>t.id===next)?.botId,'reviewer')
assert.equal(conversationList(model.getSnapshot()).find(c=>c.id==='task-demo')?.latestId,next)
now+=9000;model.advance()
// Unscoped discussion can become an AI conversation without losing its original messages.
const workspaceTurn=await model.converse(WORKSPACE_CONVERSATION,'测试','developer','workstation')
assert.equal(conversationScope(model.getSnapshot(),workspaceTurn),WORKSPACE_CONVERSATION)
assert.ok(presentConversation(model.getSnapshot(),workspaceTurn).timeline.some(item=>item.kind==='message'&&item.message.id==='message-seed'))
assert.equal(conversationList(model.getSnapshot()).filter(c=>c.id===WORKSPACE_CONVERSATION).length,1)
now+=9000;model.advance()
// A human-directed new conversation has identity without fabricating an AI task.
const humanOnly=await model.converse(undefined,'@李明 明天确认','developer','workstation')
assert.equal(conversationInfo(model.getSnapshot(),humanOnly)?.id,humanOnly)
assert.equal(presentConversation(model.getSnapshot(),humanOnly).turns.length,0)
now+=100
const firstBot=await model.converse(humanOnly,'请创建应用，多个 Bot 协作','developer','workstation')
assert.equal(conversationScope(model.getSnapshot(),firstBot),humanOnly)
assert.equal(model.getSnapshot().tasks.find(t=>t.id===firstBot)?.delegations?.length,2)
assert.ok(conversationWork(model.getSnapshot(),firstBot)?.goal)
assert.ok(presentConversation(model.getSnapshot(),firstBot).turns[0].collaboration.length)
assert.equal(presentConversation(model.getSnapshot(),firstBot).turns[0].collaborationStatus,'collaborationRunning')
await model.stop(firstBot)
assert.equal(presentConversation(model.getSnapshot(),firstBot).turns[0].collaborationStatus,'chatInterrupted')
await model.retry(firstBot);now+=9000;model.advance()
assert.equal(conversationWork(model.getSnapshot(),firstBot)?.goal?.status,'active') // Design selection still awaits the user's decision.
assert.equal(presentConversation(model.getSnapshot(),firstBot).turns[0].collaborationStatus,'collaborationDone')
assert.ok(presentConversation(model.getSnapshot(),humanOnly).timeline.some(item=>item.kind==='message'))
// No dispatch to disabled Bots or unknown recipients; human messages remain possible.
await model.bot('reviewer')
await assert.rejects(model.converse(next,'@Atlas 请处理','developer','workstation'))
await assert.rejects(model.converse(next,'@陌生人 请处理','developer','workstation'))
await assert.rejects(model.coordinator(next,'reviewer'))
await model.converse(next,'@李明 保留这个消息','developer','workstation')
const restored=new DemoModel(storage,()=>now,false,false)
assert.equal(conversationInfo(restored.getSnapshot(),next)?.coordinatorId,'reviewer')
assert.ok(presentConversation(restored.getSnapshot(),humanOnly).timeline.some(item=>item.kind==='message'))
assert.equal(restored.getSnapshot().shares.length,0)
// A message whose old task is missing remains readable in its own legacy conversation.
const orphan=seed();orphan.messages.push({id:'orphan-message',taskId:'missing-task',author:'李明',content:'保留旧记录',created:10})
const orphanEntry=conversationList(orphan).find(item=>item.id==='legacy:missing-task')!
assert.ok(orphanEntry)
assert.ok(presentConversation(orphan,orphanEntry.latestId).timeline.some(item=>item.id==='orphan-message'))
// Repeated normal discussion text must not be mistaken for a generated review prompt.
const repeated=seed();repeated.messages.push({id:'repeat-prompt',taskId:'task-demo',author:'你',content:repeated.tasks[0].prompt,created:10})
assert.ok(presentConversation(repeated,'task-demo').timeline.some(item=>item.id==='repeat-prompt'))
repeated.tasks[0].feedbackIds=['feedback-history']
assert.ok(!presentConversation(repeated,'task-demo').timeline.some(item=>item.id==='repeat-prompt'))
repeated.messages.at(-1)!.authorRef={id:'member',kind:'human',name:'你'}
assert.ok(presentConversation(repeated,'task-demo').timeline.some(item=>item.id==='repeat-prompt'))
// First-message addressing changes only the responder; parallel independent chats never deduplicate.
const isolatedValues=new Map([[STORAGE_KEY,JSON.stringify(seed())]])
const isolated=new DemoModel({getItem:key=>isolatedValues.get(key)??null,setItem:(key,value)=>{isolatedValues.set(key,value)}},()=>now,false,false)
const addressed=await isolated.converse(undefined,'@Atlas 测试','developer','workstation')
assert.equal(conversationInfo(isolated.getSnapshot(),addressed)?.coordinatorId,'developer')
assert.equal(isolated.getSnapshot().tasks[0].botId,'reviewer')
const differentlyCoordinated=await isolated.converse(undefined,'@Atlas 测试','reviewer','workstation')
assert.notEqual(differentlyCoordinated,addressed)
assert.equal(conversationInfo(isolated.getSnapshot(),differentlyCoordinated)?.coordinatorId,'reviewer')
await isolated.stop(differentlyCoordinated)
await isolated.stop(addressed)
const defaultReply=await isolated.converse(addressed,'测试','developer','workstation')
assert.equal(isolated.getSnapshot().tasks.find(t=>t.id===defaultReply)?.botId,'developer')
const chatA=await isolated.converse(undefined,'@李明 讨论甲','developer','workstation')
const chatB=await isolated.converse(undefined,'@李明 讨论乙','developer','workstation')
const firstA=await isolated.converse(chatA,'测试','developer','workstation')
const firstB=await isolated.converse(chatB,'测试','developer','workstation')
assert.notEqual(firstA,firstB)
assert.equal(conversationScope(isolated.getSnapshot(),firstA),chatA)
assert.equal(conversationScope(isolated.getSnapshot(),firstB),chatB)
isolated.dispose()
// Additive fields are checked on read rather than trusted from storage.
for(const corrupt of [(s:Snapshot)=>{s.conversations=[{id:'bad',title:'bad',coordinatorId:42 as unknown as string}]},(s:Snapshot)=>{s.messages[0].authorRef={id:'bad',name:'bad',kind:'system' as 'human'}},(s:Snapshot)=>{s.tasks[0].delegations=[{botId:'x',assignment:42 as unknown as string}]}]){
 const bad=structuredClone(restored.getSnapshot());corrupt(bad);const port={getItem:()=>JSON.stringify(bad),setItem:()=>{}}
 assert.throws(()=>new DemoModel(port,()=>now,false,false))
}
model.dispose();restored.dispose()
console.log('PASS unified conversation identity, legacy messages, author/recipient routing, coordinator, human-only chat, delegation lifecycle, artifact continuity and persistence validation')
