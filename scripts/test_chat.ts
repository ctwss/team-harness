import assert from 'node:assert/strict'
import {DemoModel,STORAGE_KEY,type StoragePort} from '../packages/demo/model'
import {answerFor} from '../packages/demo/mock/replies'
import {presentConversation,presentChatTurn,taskActivity,followUpSuggestions} from '../packages/demo/conversation/presentation'
import {conversationTasks,conversationWork,conversationFiles,conversationKey} from '../packages/demo/conversation/queries'
import {readChatFiles} from '../packages/demo/browser/files'
import {appendComposerPrompt} from '../packages/demo/browser/composers'
import {conversationComposer} from '../packages/demo/composer'
import {validateAttachments} from '../packages/demo/attachments'
import {createConversationPanels,reviewConversationPanel} from '../packages/demo/conversation-panels'
import {markdownDocument,markdownHref} from '../packages/demo/markdown'
import {composerShortcut} from '../packages/demo/web-ui'
import {mobileComposer,saveMobileComposer,clearMobileComposers} from '../apps/mobile/model'
let now=10000
const enter={key:'Enter',shiftKey:false,ctrlKey:false,metaKey:false,altKey:false,isComposing:false,keyCode:13}
assert.equal(composerShortcut(enter,'你好',false),'submit')
assert.equal(composerShortcut(enter,'你好',true),undefined)
for(const modifier of ['isComposing','shiftKey','ctrlKey','metaKey','altKey'])assert.equal(composerShortcut({...enter,[modifier]:true},'你好',false),undefined)
assert.equal(composerShortcut({...enter,keyCode:229},'你好',false),undefined)
assert.equal(composerShortcut({...enter,key:'/'},'',false),'context')
assert.equal(composerShortcut({...enter,key:'/'},'目录',false),undefined)
assert.equal(appendComposerPrompt('','建议'),'建议')
assert.equal(appendComposerPrompt('原有草稿\n','建议'),'原有草稿\n\n建议')
assert.throws(()=>appendComposerPrompt('x'.repeat(1999),'123'),/输入上限/)
const values=new Map<string,string>(),storage:StoragePort={getItem:key=>values.get(key)??null,setItem:(key,value)=>{values.set(key,value)}}
const model=new DemoModel(storage,()=>now,false,false)
const files=await readChatFiles([new File(['标题与验收条件'], 'brief.md',{type:'text/markdown',lastModified:1})])
assert.equal(files[0].excerpt,'标题与验收条件')
assert.equal((await readChatFiles([new File(['标题与验收条件'],'brief.md',{type:'text/markdown',lastModified:1})],files)).length,1)
await assert.rejects(readChatFiles([new File(['no'],'script.exe')]),/支持/)
assert.throws(()=>validateAttachments([{...files[0],size:20*1024*1024+1}]),/20 MB/)
assert.throws(()=>validateAttachments(Array.from({length:6},(_,index)=>({...files[0],id:String(index)}))),/最多/)
assert.equal((await readChatFiles([new File(['a'.repeat(5000)],'long.txt')]))[0].excerpt?.length,4000)
const id=await model.create('请生成需求文档', 'developer','workstation',false,undefined,files)
assert.ok(conversationWork(model.getSnapshot(),id)?.goal)
assert.equal(conversationFiles(model.getSnapshot(),id)[0].name,'brief.md')
assert.equal(await model.create('请生成需求文档','developer','workstation',false,undefined,files),id)
assert.equal(model.getSnapshot().tasks[0].attachments?.[0].name,'brief.md')
assert.equal(answerFor(model.getSnapshot(),model.getSnapshot().tasks[0]),'')
now+=1200;model.advance()
const partial=model.getSnapshot().tasks[0].answer!
assert.ok(partial.length>0)
assert.equal(partial.includes('已完成本轮处理'),false,'running replies must not claim completion')
assert.equal(partial.includes('已生成固定版本'),false,'running replies must not claim a delivered artifact')
now+=1000;model.advance();assert.ok(model.getSnapshot().tasks[0].answer!.length>partial.length)
await assert.rejects(model.followup(id,'还在运行'),/执行/)
await model.control('workstation','request')
const pausedTurn=presentChatTurn(model.getSnapshot(),model.getSnapshot().tasks[0])
assert.equal(pausedTurn.busy,true)
assert.equal(pausedTurn.generating,false)
assert.equal(pausedTurn.statusLabel,'waitingControl')
assert.equal(pausedTurn.activity.generating,false)
assert.equal(pausedTurn.activity.events.at(-1)?.status,'waitingControl')
const paused=model.getSnapshot().tasks[0].answer
now+=10000;model.advance();assert.equal(model.getSnapshot().tasks[0].answer,paused)
await model.control('workstation','release')
await model.stop(id)
const stopped=model.getSnapshot().tasks[0].answer
now+=12000;model.advance();assert.equal(model.getSnapshot().tasks[0].answer,stopped)
assert.equal(taskActivity(model.getSnapshot().tasks[0]).events.at(-1)?.status,'cancelled')
const restored=new DemoModel(storage,()=>now,false,false)
assert.equal(restored.getSnapshot().tasks[0].answer,stopped)
await restored.retry(id);assert.equal(restored.getSnapshot().tasks[0].answer,'')
const queuedRetry=taskActivity(restored.getSnapshot().tasks[0])
assert.equal(queuedRetry.durationSeconds,undefined,'a retry must not reuse the previous attempt terminal event')
assert.equal(queuedRetry.completedAt,undefined)
now+=8100;restored.advance()
const done=restored.getSnapshot().tasks[0]
assert.ok(done.answer?.includes('标题与验收条件'))
assert.ok(done.answer?.includes('以下为本轮结果摘要'))
assert.ok(done.answer?.includes('执行与交付'))
assert.ok(done.answer?.includes('已生成固定版本'))
const doneActivity=taskActivity(done)
assert.equal(doneActivity.visible,true)
assert.equal(doneActivity.defaultExpanded,false)
assert.ok((doneActivity.durationSeconds??0)>=1)
const noEvents=taskActivity({...done,events:undefined})
assert.equal(noEvents.durationSeconds,undefined,'missing events must not fabricate duration')
assert.equal(noEvents.completedAt,undefined)
const zeroStarted=taskActivity({...done,started:0,status:'succeeded',events:[{status:'queued',at:0},{status:'running',at:2000},{status:'succeeded',at:8000}]})
assert.equal(zeroStarted.durationSeconds,8,'timestamp zero is a valid start time')
assert.equal(doneActivity.events.at(-1)?.status,'succeeded')
assert.equal(conversationWork(restored.getSnapshot(),id)?.goal?.status,'complete')
assert.ok(conversationWork(restored.getSnapshot(),id)?.todos.every(todo=>todo.status==='done'))
const doneView=presentConversation(restored.getSnapshot(),id)
assert.equal(doneView.turns.filter(turn=>turn.showFollowups).length,1,'only the latest completed turn exposes follow-ups')
assert.equal(doneView.turns.at(-1)?.isLatest,true)
assert.ok(doneView.turns.filter(turn=>turn.showSources).length<=1,'at most one recent delivery exposes sources')
const doneTurn=presentChatTurn(restored.getSnapshot(),done)
assert.equal(doneTurn.statusLabel,'chatSettled')
assert.equal(doneTurn.followups.length,3)
const reviewArtifact={...restored.getSnapshot().artifacts[0],taskId:done.id,approved:false,reviewRequired:true,development:{stage:'build' as const,name:'应用',direction:'clear',changes:{}}}
assert.deepEqual(followUpSuggestions(done,reviewArtifact).map(item=>item.id),['followReview','followExplain','followImprove'],'review requirement must take priority over development')
assert.equal(followUpSuggestions(done,{...reviewArtifact,approved:true}).some(item=>item.id==='followImprove'),false)
assert.deepEqual(followUpSuggestions({...done,artifactId:undefined,chatOnly:true}).map(item=>item.id),['followChatSummarize','followChatNext','followChatExplain'])
const foreign=restored.getSnapshot().artifacts.find(artifact=>artifact.taskId!==done.id)!
assert.equal(presentChatTurn(restored.getSnapshot(),{...done,artifactId:foreign.id}).sources.length,0,'foreign artifacts must not leak into a turn')
assert.equal(taskActivity({...done,status:'failed',step:2}).defaultExpanded,true)
assert.equal(taskActivity({...done,status:'cancelled',step:1}).summary,'cancelled')
const fixed=done.answer;restored.advance();assert.equal(restored.getSnapshot().tasks[0].answer,fixed)
assert.equal(restored.getSnapshot().artifacts.filter(artifact=>artifact.taskId===id).length,1)
const artifactCount=restored.getSnapshot().artifacts.length
for(const suggestion of doneTurn.followups.filter(item=>item.id!=='followImprove')){
 const chat=await restored.converse(id,suggestion.prompt,'developer','workstation')
 now+=8100;restored.advance()
 const created=restored.getSnapshot().tasks.find(task=>task.id===chat)!
 assert.equal(created.chatOnly,true,'analysis follow-ups must stay chat-only')
 assert.equal(created.artifactId,undefined,'analysis follow-ups must not create an artifact')
}
assert.equal(restored.getSnapshot().artifacts.length,artifactCount,'analysis follow-ups must not create a new version')

const routingBase=restored.getSnapshot(),coordinator=routingBase.bots[0].id,executor=routingBase.bots[1].id
const routedTask={...routingBase.tasks[0],id:'routing-task',conversationId:'routing-conversation',botId:executor,status:'running' as const,pausedAt:undefined}
const routedData={...routingBase,conversations:[...routingBase.conversations,{id:'routing-conversation',title:'routing',coordinatorId:coordinator}],tasks:[routedTask,...routingBase.tasks]}
assert.equal(conversationComposer(routedData,'routing-task','',coordinator,'workstation').busyBotId,executor,'busy hint names the executing Bot, not the coordinator')
assert.equal(conversationComposer(routedData,'routing-task','',coordinator,'workstation').busyState,'running')
assert.equal(conversationComposer({...routedData,tasks:[{...routedTask,status:'queued'},...routingBase.tasks]},'routing-task','',coordinator,'workstation').busyState,'queued')
assert.equal(conversationComposer({...routedData,tasks:[{...routedTask,pausedAt:now},...routingBase.tasks]},'routing-task','',coordinator,'workstation').busyState,'paused')
const next=await restored.followup(id,'请继续优化导航')
assert.equal(conversationWork(restored.getSnapshot(),next)?.plan?.revision,2)
assert.equal(conversationWork(restored.getSnapshot(),next)?.goal?.status,'active')
await restored.goalStatus(id,'paused')
assert.equal(conversationWork(restored.getSnapshot(),next)?.goal?.status,'paused')
assert.deepEqual(conversationTasks(restored.getSnapshot(),next).map(task=>task.id),[id,next])
assert.equal(conversationKey(restored.getSnapshot(),next),id)
assert.equal(conversationKey(restored.getSnapshot()),'new')
saveMobileComposer(id,{draft:'会话 A 草稿',attachments:files})
saveMobileComposer('other-conversation',{draft:'会话 B 草稿',attachments:[]})
assert.equal(mobileComposer(id).attachments[0].name,'brief.md')
assert.equal(mobileComposer('other-conversation').draft,'会话 B 草稿')
clearMobileComposers();assert.equal(mobileComposer(id).draft,'')
assert.equal(await restored.followup(id,'请继续优化导航'),next)
now+=8100;restored.advance();assert.ok(restored.getSnapshot().tasks[0].answer?.includes('接续上一轮后的结果摘要'))
assert.equal(conversationWork(restored.getSnapshot(),next)?.goal?.status,'complete')
const question=await restored.create('现在几点？')
now+=8100;restored.advance()
assert.equal(restored.getSnapshot().tasks.find(task=>task.id===question)?.status,'succeeded')
assert.ok(restored.getSnapshot().tasks.find(task=>task.id===question)?.answer?.includes('暂未接入真实模型'))
const corrupt=JSON.parse(values.get(STORAGE_KEY)!)
const foreignArtifact=corrupt.artifacts.find((artifact:{taskId:string})=>artifact.taskId!==corrupt.tasks[0].id)
corrupt.tasks[0].artifactId=foreignArtifact.id
assert.throws(()=>new DemoModel({getItem:()=>JSON.stringify(corrupt),setItem:()=>{}},()=>now,false,false),/格式/,'task and artifact must belong to the same turn')
const legacy=JSON.parse(values.get(STORAGE_KEY)!)
for(const task of legacy.tasks){delete task.answer;delete task.attachments;delete task.chatOnly;delete task.events}
delete legacy.conversationWork
values.set(STORAGE_KEY,JSON.stringify(legacy))
const upgrade=new DemoModel(storage,()=>now,false,false)
assert.ok(answerFor(upgrade.getSnapshot(),upgrade.getSnapshot().tasks.find(task=>task.status==='succeeded')!))
assert.equal(upgrade.getSnapshot().tasks.length,legacy.tasks.length)
const upgradedQuestion=upgrade.getSnapshot().tasks.find(task=>task.id===question)!
assert.equal(upgradedQuestion.chatOnly,undefined,'legacy data stays additive without rewriting chatOnly')
assert.equal(taskActivity(upgradedQuestion).visible,false,'legacy pure questions stay visually quiet')
assert.ok(answerFor(upgrade.getSnapshot(),upgradedQuestion).includes('暂未接入真实模型'),'legacy pure questions infer chat-only replies')
assert.equal(upgrade.getSnapshot().tasks.some(task=>task.artifactId),true)
assert.equal(conversationWork(upgrade.getSnapshot(),'task-demo')?.goal?.status,'complete')

const legacyRunValues=new Map<string,string>()
const legacyRunBase=new DemoModel({getItem:key=>legacyRunValues.get(key)??null,setItem:(key,value)=>{legacyRunValues.set(key,value)}},()=>now,false,false).getSnapshot()
const sourceQuestion=legacyRunBase.tasks.find(task=>task.chatOnly)!
const legacyRunTask={...sourceQuestion,id:'legacy-running-question',title:'现在几点？',prompt:'现在几点？',status:'running',started:now-8100,step:3,attempt:1,failFirst:false,chatOnly:undefined,artifactId:undefined,output:undefined,development:undefined,parentTaskId:undefined,conversationId:undefined,previousArtifactId:undefined,answer:'',events:[{status:'queued',at:now-8100},{status:'running',at:now-6000}]}
legacyRunValues.set(STORAGE_KEY,JSON.stringify({...legacyRunBase,tasks:[legacyRunTask,...legacyRunBase.tasks]}))
const legacyRunModel=new DemoModel({getItem:key=>legacyRunValues.get(key)??null,setItem:(key,value)=>{legacyRunValues.set(key,value)}},()=>now,false,false)
const artifactCountBefore=legacyRunModel.getSnapshot().artifacts.length
legacyRunModel.advance()
const legacyRunDone=legacyRunModel.getSnapshot().tasks.find(task=>task.id==='legacy-running-question')!
assert.equal(legacyRunDone.status,'succeeded')
assert.equal(legacyRunDone.chatOnly,undefined,'running legacy data is not rewritten')
assert.equal(legacyRunDone.artifactId,undefined,'a legacy question must not create an artifact')
assert.equal(legacyRunModel.getSnapshot().artifacts.length,artifactCountBefore)
assert.ok(legacyRunDone.answer?.includes('暂未接入真实模型'))
assert.equal(markdownDocument('<script>alert(1)</script>')[0].tag,'text')
assert.equal(markdownHref('javascript:alert(1)'),undefined)
assert.equal(markdownHref('/private/file'),undefined)
const rich=markdownDocument('## 标题\n\n**加粗**与[链接](https://example.com)\n\n1. 第一项\n2. 第二项\n\n| 文件 | 状态 |\n| --- | --- |\n| a.ts | 完成 |\n\n```ts\nconst x = 1\n```')
assert.deepEqual(rich.map(node=>node.tag),['h2','p','ol','table','pre'])
assert.equal(rich[1].children[0].tag,'strong')
assert.equal(rich.at(-1)?.text,'const x = 1')
assert.equal(markdownDocument('```ts\nconst x =')[0].tag,'pre')
assert.equal(markdownDocument('[引用][target]\n\n> [target]: https://example.com')[0].children[0].href,'https://example.com/')
assert.equal(markdownDocument('[引用][target]\n\n[target]: https://first.example\n[target]: https://second.example')[0].children[0].href,'https://first.example/')
const panels=createConversationPanels()
let updates=0
const unsubscribe=panels.subscribe(()=>updates++)
const removeReview=panels.register(reviewConversationPanel)
assert.equal(panels.resolve({...done,prompt:'请检查本轮成果'},restored.getSnapshot().artifacts[0])[0].actions[0].intent.prompt?.includes('请检查这份成果'),true)
assert.throws(()=>panels.register(reviewConversationPanel),/already registered/)
const projected=presentConversation(restored.getSnapshot(),done.id,panels)
assert.deepEqual(projected.turns.at(-1)?.contents.filter(item=>!['activity','text','collaboration'].includes(item.kind)).map(item=>item.kind),['artifact'])
const history=presentConversation(restored.getSnapshot(),next,panels)
assert.equal(history.turns.length,2)
assert.deepEqual(history.turns[0].contents.filter(item=>!['activity','text','collaboration'].includes(item.kind)).map(item=>item.kind),['artifact'])
assert.deepEqual(history.turns[1].contents.filter(item=>!['activity','text','collaboration'].includes(item.kind)).map(item=>item.kind),['artifact'])
assert.notEqual(history.turns[0].contents.filter(item=>!['activity','text','collaboration'].includes(item.kind)).find(item=>item.kind==='artifact')?.artifact.id,history.turns[1].contents.filter(item=>!['activity','text','collaboration'].includes(item.kind)).find(item=>item.kind==='artifact')?.artifact.id)
assert.equal(presentConversation(restored.getSnapshot(),question,panels).turns[0].contents.filter(item=>!['activity','text','collaboration'].includes(item.kind)).length,0)
assert.equal(rich[0].key,markdownDocument('## 标题新增')[0].key)

const failure=new Error('private plugin context'),warnings:unknown[][]=[],warn=console.warn
let broken=true
const contribution={id:'broken',resolve:({task}:{task:typeof done})=>{if(broken&&task.id===done.id)throw failure;return undefined}}
const removeBroken=panels.register(contribution),otherPanels=createConversationPanels()
const removeOther=otherPanels.register(contribution)
console.warn=(...args)=>{warnings.push(args)}
try{
 assert.equal(panels.resolve(done).at(-1)?.kind,'notice')
 assert.equal(panels.getFailure('broken',done.id)?.error,failure)
 assert.equal(panels.getFailure('broken',done.id)?.taskId,done.id)
 assert.ok(presentConversation(restored.getSnapshot(),done.id,panels).turns.length>0)
 panels.resolve(restored.getSnapshot().tasks.find(task=>task.id===next)!)
 assert.equal(panels.getFailure('broken',done.id)?.error,failure)
 assert.equal(otherPanels.getFailure('broken',done.id),undefined)
 assert.equal(warnings.length,1)
 assert.deepEqual(warnings[0],['Conversation panel resolver failed',{code:'resolver-failed',pluginId:'broken',taskId:done.id}])
 broken=false
 otherPanels.resolve(done)
 removeOther()
 assert.equal(panels.getFailure('broken',done.id)?.error,failure)
 panels.resolve(done)
 assert.equal(panels.getFailure('broken',done.id),undefined)
}finally{console.warn=warn}
removeBroken()
removeReview();removeReview();unsubscribe()
assert.equal(panels.getSnapshot().length,0)
assert.equal(updates,4)
model.dispose();restored.dispose();upgrade.dispose()
console.log('PASS mock conversation streaming, optional goals/plans, question-only replies, plan revision, pause/stop, attachment boundaries and legacy recovery')
