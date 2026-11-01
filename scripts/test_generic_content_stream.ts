import assert from 'node:assert/strict'
import {DemoModel,STORAGE_KEY,type StoragePort} from '../packages/demo/model'
import {activeQuestion} from '../packages/demo/conversation/question'
import {presentConversation} from '../packages/demo/conversation/presentation'
import {projectWorkTrace} from '../packages/demo/conversation/work-trace'
import {syncMockContent} from '../packages/demo/mock/work-trace'
import {createConversationPanels,reviewConversationPanel} from '../packages/demo/conversation-panels'

let now=10000
const values=new Map<string,string>()
const storage:StoragePort={getItem:key=>values.get(key)??null,setItem:(key,value)=>{values.set(key,value)}}
const model=new DemoModel(storage,()=>now,false,false)
const id=await model.create('生成需求文档，请先确认呈现方式')
const task=()=>model.getSnapshot().tasks.find(item=>item.id===id)!
const question=activeQuestion(task())!
assert.ok(task().contentStream,'ordinary tasks use the same ordered event stream as recorded tasks')
assert.equal(task().question,undefined,'new questions have one authoritative location')
assert.equal(task().workTrace,undefined,'new tasks do not write a second process history')
assert.deepEqual(task().contentStream!.items.map(item=>item.type),['question'])
await model.answerQuestion(id,question.id,[question.options[0].id],'保留重点')
now+=2100;model.advance()
const before=task().contentStream!.items.map(item=>item.id)
assert.equal(before[0],question.id)
const read=task().contentStream!.items.find(item=>item.type==='tool')!
now+=6100;model.advance()
assert.equal(task().status,'succeeded')
assert.deepEqual(task().contentStream!.items.slice(0,before.length).map(item=>item.id),before,'updates keep their original event positions')
assert.ok(task().contentStream!.items.find(item=>item.id===read.id&&item.type==='tool'&&item.status==='succeeded'))
assert.ok(task().answer.text.includes('保留重点'),'the response is used when generating the local answer')
assert.ok(task().contentStream!.items.find(item=>item.type==='answer'))
assert.ok(task().contentStream!.items.find(item=>item.type==='artifact'))
assert.ok(projectWorkTrace({...task(),answer:{...task().answer,deliveryKind:'progress'}}).at(-1)?.defaultVisibleIds.length,'a terminal run without final delivery keeps its last operation visible')
assert.deepEqual(presentConversation(model.getSnapshot(),id).turns.at(-1)!.contents.map(item=>item.kind).slice(0,2),['question','activity'])
const decorated=structuredClone(model.getSnapshot()),decoratedTask=decorated.tasks.find(item=>item.id===id)!
decoratedTask.contentStream!.items=decoratedTask.contentStream!.items.filter(item=>item.type!=='question')
decoratedTask.reviewRequired=true;decoratedTask.attachments=[{id:'csv',name:'sample.csv',type:'text/csv',size:new TextEncoder().encode('名称,数量\n甲,1').length,excerpt:'名称,数量\n甲,1'}]
const panels=createConversationPanels();panels.register(reviewConversationPanel)
const decoratedContents=presentConversation(decorated,id,panels).turns.at(-1)!.contents
assert.ok(decoratedContents.some(item=>item.kind==='plugin')&&decoratedContents.some(item=>item.kind==='data'))
assert.ok(decoratedContents.some(item=>item.kind==='activity'&&item.wholeTurn),'trailing product panels and data do not erase the single process duration')
const reloaded=new DemoModel(storage,()=>now,false,false)
assert.deepEqual(reloaded.getSnapshot().tasks.find(item=>item.id===id)!.contentStream,task().contentStream,'ordered events survive refresh')
await reloaded.retry(id)
const retried=reloaded.getSnapshot().tasks.find(item=>item.id===id)!
assert.equal(retried.attemptHistory?.[0].contentStream?.items[0].id,question.id,'retry archives the original attempt')
assert.ok(activeQuestion(retried)?.id!==question.id,'retry has a new question identity')
assert.equal(retried.question,undefined)
assert.equal(retried.workTrace,undefined)

const failedId=await model.create('生成失败时保留答复的文档','developer','workstation',true)
now+=4100;model.advance()
const failed=model.getSnapshot().tasks.find(item=>item.id===failedId)!
assert.equal(failed.status,'failed')
assert.ok(failed.answer.text&&failed.contentStream?.items.some(item=>item.type==='answer'),'failure retains an already streamed reply')
assert.ok(presentConversation(model.getSnapshot(),failedId).turns.at(-1)?.contents.some(item=>item.kind==='text'))
const stoppedId=await model.create('生成停止时保留答复的文档')
now+=2100;model.advance();await model.stop(stoppedId)
const stopped=model.getSnapshot().tasks.find(item=>item.id===stoppedId)!
assert.ok(stopped.answer.text&&stopped.contentStream?.items.some(item=>item.type==='answer'),'stopping retains an already streamed reply')
const waitingId=await model.create('生成文档，请先确认呈现方式')
await model.stop(waitingId)
assert.ok(!model.getSnapshot().tasks.find(item=>item.id===waitingId)!.contentStream!.items.some(item=>item.type==='answer'),'stopping at a question does not invent an assistant reply')
const externalAnswer=structuredClone(stopped)
externalAnswer.status='running';externalAnswer.step=4;externalAnswer.contentStream!.items.find(item=>item.type==='answer')!.id='already-recorded-answer'
syncMockContent(externalAnswer)
assert.equal(externalAnswer.contentStream!.items.filter(item=>item.type==='answer').length,1,'scheduler respects an already recorded answer identity')

// The demo deliberately starts fresh when an obsolete snapshot is encountered.
const legacy=JSON.parse(values.get(STORAGE_KEY)!)
legacy.schema=1
values.set(STORAGE_KEY,JSON.stringify(legacy))
const legacyModel=new DemoModel(storage,()=>now,false,false)
assert.equal(legacyModel.getSnapshot().schema,5)
assert.ok(!legacyModel.getSnapshot().tasks.some(task=>task.id===id),'obsolete demo conversations are cleared')
assert.equal(JSON.parse(values.get(STORAGE_KEY)!).schema,5,'the reset is persisted')
const referenceValues=new Map([[STORAGE_KEY,JSON.stringify(legacy)]])
const referenceModel=new DemoModel({getItem:key=>referenceValues.get(key)??null,setItem:(key,value)=>{referenceValues.set(key,value)}},()=>now,false,true)
assert.equal(referenceModel.getSnapshot().schema,5)
assert.ok(referenceModel.getSnapshot().tasks.some(task=>task.id==='example-manus-long-expense'),'reset populates the captured expense conversation')
assert.ok(!referenceModel.getSnapshot().tasks.some(task=>task.id===id),'recorded examples do not retain the discarded conversation')
referenceModel.dispose()
legacyModel.dispose();reloaded.dispose();model.dispose()
console.log('PASS ordinary ordered events, question, delivery, refresh, retry and intentional demo reset')
