import {createQuestionDrafts} from '../packages/demo/browser/question-drafts'
import {artifactArchive,artifactMarkdown} from '../packages/demo/browser/download'
import {fileLibraryView,saveFileLibraryView} from '../packages/demo/browser/file-library'
import assert from 'node:assert/strict'
import {DemoModel,STORAGE_KEY,pendingTasks,type StoragePort} from '../packages/demo/model'
import {presentConversation,presentChatTurn} from '../packages/demo/conversation/presentation'
import {waitingForAnswer,questionResponse,validateQuestion} from '../packages/demo/conversation/question'
import {conversationResources,toolDetail} from '../packages/demo/conversation/tool-detail'
import {conversationActionOptions} from '../packages/demo/workspace-navigation'
import {fixedArtifactReference} from '../packages/demo/conversation/context'

let now=10000
const values=new Map<string,string>()
const storage:StoragePort={getItem:key=>values.get(key)??null,setItem:(key,value)=>{values.set(key,value)}}
let model=new DemoModel(storage,()=>now,false,false)
const id=await model.create('生成需求文档，请先确认呈现方式')
const task=()=>model.getSnapshot().tasks.find(task=>task.id===id)!
const question=task().question!,started=task().started
assert.ok(waitingForAnswer(task()))
assert.ok(pendingTasks(model.getSnapshot()).some(item=>item.id===id))
assert.equal(presentChatTurn(model.getSnapshot(),task()).generating,false)
assert.ok(presentConversation(model.getSnapshot(),id).turns.at(-1)?.contents.some(content=>content.kind==='question'&&content.active))
now+=60000;model.advance()
assert.equal(task().step,0)
assert.equal(task().artifactId,undefined)
assert.equal(task().started,started)
// A card and primary editor use the same recoverable draft, including across refresh.
const drafts=createQuestionDrafts(()=>storage,'test.questions')
drafts.set(question,{selected:[question.options[0].id],note:'主输入回答'})
const recovered=createQuestionDrafts(()=>storage,'test.questions')
assert.equal(recovered.get(question).note,'主输入回答')
assert.deepEqual(recovered.get(question).selected,[question.options[0].id])
let releaseAnswer:(value:boolean)=>void=()=>{},calls=0
const pendingAnswer=recovered.submit(question,async()=>{calls++;return new Promise<boolean>(resolve=>{releaseAnswer=resolve})})
assert.equal(recovered.get(question).submitting,true)
assert.equal(await recovered.submit(question,async()=>{calls++;return true}),false)
releaseAnswer(false);assert.equal(await pendingAnswer,false);assert.equal(calls,1)
assert.equal(recovered.get(question).note,'主输入回答','failure retains editable answer')
assert.equal(await recovered.submit(question,async()=>true),true)
assert.equal(recovered.get(question).note,'','success removes saved answer')
drafts.reconcile([]);assert.equal(drafts.get(question).note,'','stopped and expired questions are pruned')
storage.setItem('test.invalid-questions',JSON.stringify({[question.id]:{selected:['missing',question.options[0].id,question.options[0].id],note:'恢复有效文字'}}))
const sanitized=createQuestionDrafts(()=>storage,'test.invalid-questions').get(question)
assert.deepEqual(sanitized.selected,[question.options[0].id]);assert.equal(sanitized.note,'恢复有效文字')
const badStorage={getItem:()=>'{',setItem:()=>{throw new Error('quota')}}
const volatile=createQuestionDrafts(()=>badStorage,'questions');volatile.set(question,{note:'仍然可编辑'})
assert.equal(volatile.get(question).note,'仍然可编辑');assert.equal(volatile.get(question).storageError,true)
const view={query:'需求',filter:'generated',kind:'document',expanded:['v1']};saveFileLibraryView('scope-a',view)
assert.deepEqual(fileLibraryView('scope-a'),view);assert.equal(fileLibraryView('scope-b').query,'')
const artifact=model.getSnapshot().artifacts[0]!
const archive=artifactArchive([artifact,{...artifact,id:'another',title:'同名/成果'}]),zip=new DataView(archive.buffer)
assert.equal(zip.getUint32(0,true),0x04034b50)
assert.equal(zip.getUint32(archive.length-22,true),0x06054b50)
assert.equal(zip.getUint16(archive.length-14,true),2)
assert.ok(new TextDecoder().decode(archive).includes(artifactMarkdown(artifact)))
assert.throws(()=>artifactArchive([]))
model.dispose();model=new DemoModel(storage,()=>now,false,false)
assert.ok(waitingForAnswer(task()),'waiting survives refresh without producing a result')
for(const [selected,note] of [[[], ''],[['missing'],''],[[question.options[0].id,question.options[1].id],''],[[question.options[0].id,question.options[0].id],''],[[],'x'.repeat(1001)]] as [string[],string][]){await assert.rejects(model.answerQuestion(id,question.id,selected,note))}
await assert.rejects(model.answerQuestion(id,'old-question',[],'回答'))
assert.ok(waitingForAnswer(task()))
// Machine takeover and a human question are independent pauses.
await model.control('workstation','request')
await assert.rejects(model.answerQuestion(id,question.id,[question.options[0].id],''))
now+=10000;await model.control('workstation','release')
assert.equal(task().started,started)
assert.ok(waitingForAnswer(task()))
await Promise.all([model.answerQuestion(id,question.id,[question.options[0].id],' 保留重点 '),model.answerQuestion(id,question.id,[question.options[0].id],'保留重点')])
const accepted=JSON.stringify(task())
assert.equal(task().started,started,'the original message timestamp and order stay stable')
assert.equal(task().executionStartedAt,now)
assert.equal(task().question?.response?.text,'保留重点')
await model.answerQuestion(id,question.id,[question.options[0].id],'保留重点')
assert.equal(JSON.stringify(task()),accepted,'replayed submissions do not restart execution or duplicate events')
await assert.rejects(model.answerQuestion(id,question.id,[],'另一份回答'))
now+=2100;model.advance()
assert.equal(task().step,1)
await model.control('workstation','request');const pausedStart=task().executionStartedAt!
now+=20000;await model.control('workstation','release')
assert.equal(task().executionStartedAt,pausedStart+20000)
assert.equal(task().started,started)
now+=6100;model.advance()
assert.equal(task().status,'succeeded')
assert.ok(task().answer?.includes('保留重点'))
assert.equal(presentChatTurn(model.getSnapshot(),task()).activity.durationSeconds,8)
const firstTool=task().workTrace!.groups.flatMap(group=>group.items).find(item=>item.type==='tool')!
assert.equal(toolDetail(model.getSnapshot(),id,{taskId:id,itemId:firstTool.id})?.artifacts.length,0,'reading inputs must not claim the final output')
assert.equal(toolDetail(model.getSnapshot(),'task-demo',{taskId:id,itemId:firstTool.id}),undefined)
const mixed=structuredClone(model.getSnapshot())
const mixedGroup=mixed.tasks.find(item=>item.id===id)!.workTrace!.groups[0]
mixedGroup.items.push({id:'failed-peer',type:'tool',tool:'file',title:'失败的其他操作',status:'failed'})
const succeededDetail=toolDetail(mixed,id,{taskId:id,itemId:firstTool.id})!
assert.equal(succeededDetail.group.state,'failed')
assert.equal(succeededDetail.state,'completed','a failed peer does not relabel a succeeded tool')

assert.equal(conversationResources(model.getSnapshot(),id).families.length,1)
assert.equal(conversationResources(model.getSnapshot(),'task-demo').families.some(family=>family.artifact.taskId===id),false)
assert.ok(conversationActionOptions(model.getSnapshot(),id).some(option=>option.id==='pin'))
await model.pinConversation(id)
assert.ok(conversationActionOptions(model.getSnapshot(),id).some(option=>option.id==='unpin'))
const originalArtifact=model.getSnapshot().artifacts.find(artifact=>artifact.taskId===id)!
const revision=await model.followup(id,'完善这份文档',[],undefined,undefined,[fixedArtifactReference(id,originalArtifact)])
now+=8100;model.advance()
const revisedTask=model.getSnapshot().tasks.find(task=>task.id===revision)!
const revisedFamily=conversationResources(model.getSnapshot(),revision).families
assert.equal(revisedFamily.length,1)
assert.equal(revisedFamily[0].artifact.id,revisedTask.artifactId)
assert.equal(revisedFamily[0].versions.length,2,'resource queries use the selected turn, not just its draft scope')
const revisedTool=revisedTask.workTrace!.groups.flatMap(group=>group.items).find(item=>item.type==='tool')!
assert.equal(toolDetail(model.getSnapshot(),revision,{taskId:revision,itemId:revisedTool.id})?.task.id,revision)
assert.equal(toolDetail(model.getSnapshot(),id,{taskId:revision,itemId:revisedTool.id}),undefined,'a historical turn does not expose future branch tools')
await model.retry(id)
assert.notEqual(task().question!.id,question.id)
assert.equal(task().executionStartedAt,undefined)
assert.equal(toolDetail(model.getSnapshot(),id,{taskId:id,itemId:firstTool.id}),undefined,'retry cannot resolve old tool identities')
await assert.rejects(model.answerQuestion(id,question.id,[],'旧问题'))
await model.stop(id)
assert.equal(waitingForAnswer(task()),false)
await assert.rejects(model.answerQuestion(id,task().question!.id,[],'已停止'))
const multi=await model.create('生成多选需求文档，请先询问我')
const q=model.getSnapshot().tasks.find(task=>task.id===multi)!.question!
assert.equal(q.multiple,true)
assert.deepEqual(questionResponse(q,[q.options[1].id,q.options[0].id],'' ).selected,q.options.slice(0,2).map(option=>option.id))
await model.answerQuestion(multi,q.id,[q.options[1].id,q.options[0].id],'')
await model.answerQuestion(multi,q.id,[q.options[0].id,q.options[1].id],'')
const free=await model.create('生成需求文档，先确认，自由回答')
const freeQ=model.getSnapshot().tasks.find(task=>task.id===free)!.question!
assert.equal(freeQ.options.length,0)
await model.answerQuestion(free,freeQ.id,[],'详细说明')
validateQuestion({...question,response:{selected:[question.options[0].id],text:'',at:now}})
assert.throws(()=>validateQuestion({...question,options:[question.options[0],question.options[0]]}))
const stored=JSON.parse(storage.getItem(STORAGE_KEY)!)
stored.tasks.find((item:{id:string})=>item.id===free).question.response.selected=['invalid']
storage.setItem(STORAGE_KEY,JSON.stringify(stored))
assert.throws(()=>new DemoModel(storage,()=>now,false,false),'malformed persisted answers must fail validation')
model.dispose()
console.log('PASS recoverable inline questions, validated and idempotent answers, stable message order, independent pauses, tool scope/retry isolation and conversation resource families')
