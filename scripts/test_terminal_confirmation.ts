import assert from 'node:assert/strict'
import {DemoModel,STORAGE_KEY,type StoragePort} from '../packages/demo/model'
import {presentConversation} from '../packages/demo/conversation/presentation'
import {questionResponse,type TaskQuestion} from '../packages/demo/conversation/question'

const values=new Map<string,string>(),storage:StoragePort={getItem:key=>values.get(key)??null,setItem:(key,value)=>{values.set(key,value)}}
const initial=new DemoModel(storage,()=>10000,false,false),id=await initial.create('终端确认示例','developer','workstation')
const snapshot=structuredClone(initial.getSnapshot()),task=snapshot.tasks.find(item=>item.id===id)!
const question:TaskQuestion={schema:1,id:'terminal-question',prompt:'确认模拟命令',multiple:false,selectSends:true,options:[{id:'allow',label:'允许一次'},{id:'deny',label:'拒绝'},{id:'always',label:'本任务始终允许'},{id:'folder',label:'此文件夹始终允许'}],approval:{kind:'terminal',device:'模拟设备',target:'python demo.py',purpose:'模拟检查'},terminalConfirmation:{toolEventId:'terminal-tool',folder:'示例目录',folderAttached:true}}
task.status='running';task.answer='';task.answerDeliveryKind='progress';delete task.question;delete task.workTrace
task.contentStream={schema:1,items:[{id:'terminal-tool',type:'tool',tool:'terminal',title:'执行示例',status:'running',output:{kind:'terminal',command:'python demo.py',output:''}},{id:question.id,type:'question',question}]}
storage.setItem(STORAGE_KEY,JSON.stringify(snapshot))
const model=new DemoModel(storage,()=>10000,false,false)
const current=presentConversation(model.getSnapshot(),id).turns.find(turn=>turn.task.id===id)!
assert.ok(current.contents.some(item=>item.kind==='question'&&item.question.id===question.id&&item.active))
assert.ok(!current.workTrace.some(group=>group.items.some(item=>item.id==='terminal-tool')),'the pending confirmation replaces its linked tool row')
assert.throws(()=>questionResponse(question,['always'],''),'the broad choice requires its second confirmation')
await assert.rejects(model.answerQuestion(id,question.id,['always'],''))
await model.answerQuestion(id,question.id,['always','terminal-confirm'],'')
const resolved=model.getSnapshot().tasks.find(item=>item.id===id)!
assert.deepEqual(resolved.contentStream?.items.find(item=>item.type==='question')?.question.response?.selected,['always','terminal-confirm'])
const resumed=presentConversation(model.getSnapshot(),id).turns.find(turn=>turn.task.id===id)!
assert.ok(!resumed.contents.some(item=>item.kind==='question'&&item.question.id===question.id))
assert.ok(resumed.workTrace.some(group=>group.items.some(item=>item.id==='terminal-tool')),'the ordinary tool record returns after the simulated choice')
assert.ok(resumed.workTrace.some(group=>group.defaultVisibleIds.includes('terminal-tool')),'the resumed running tool remains visible at the active frontier')
await assert.rejects(model.answerQuestion(id,question.id,['deny'],''),'a completed request cannot be changed')
const invalid=structuredClone(snapshot),bad=invalid.tasks.find(item=>item.id===id)!.contentStream!.items[0]
if(bad.type==='tool'&&bad.output?.kind==='terminal')bad.output.command='another command'
assert.throws(()=>new DemoModel({getItem:()=>JSON.stringify(invalid),setItem:()=>{}},()=>10000,false,false),'the confirmation cannot target a different command')
const finished=structuredClone(snapshot),finishedTool=finished.tasks.find(item=>item.id===id)!.contentStream!.items[0]
if(finishedTool.type==='tool')finishedTool.status='succeeded'
assert.throws(()=>new DemoModel({getItem:()=>JSON.stringify(finished),setItem:()=>{}},()=>10000,false,false),'a pending confirmation cannot claim a finished tool')
const readonly=structuredClone(snapshot),readonlyQuestion=readonly.tasks.find(item=>item.id===id)!.contentStream!.items[1]
if(readonlyQuestion.type==='question')readonlyQuestion.question.terminalConfirmation!.readOnly=true
const readOnlyModel=new DemoModel({getItem:()=>JSON.stringify(readonly),setItem:()=>{}},()=>10000,false,false)
await assert.rejects(readOnlyModel.answerQuestion(id,question.id,['allow'],''),'read-only records cannot change')
const detached=structuredClone(question);detached.terminalConfirmation!.folderAttached=false;detached.options=detached.options.filter(option=>option.id!=='folder')
assert.throws(()=>questionResponse(detached,['folder'],''),'an unattached folder cannot be selected')
initial.dispose();model.dispose();readOnlyModel.dispose()
console.log('PASS terminal confirmation: tool identity, read-only, second confirmation and local decisions')
