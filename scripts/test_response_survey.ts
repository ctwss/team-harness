import assert from 'node:assert/strict'
import {DemoModel,STORAGE_KEY,type StoragePort} from '../packages/demo/model'
import {taskAtAttempt} from '../packages/demo/conversation/attempts'
import {presentConversation} from '../packages/demo/conversation/presentation'
import {canReactToSurvey,validResponseSurvey} from '../packages/demo/conversation/response-survey'

const values=new Map<string,string>(),storage:StoragePort={getItem:key=>values.get(key)??null,setItem:(key,value)=>{values.set(key,value)}}
let now=1000
const initial=new DemoModel(storage,()=>now,false,false),id=await initial.create('解释一个简单概念','developer','workstation')
now+=9000;initial.advance()
const saved=JSON.parse(values.get(STORAGE_KEY)!),task=saved.tasks.find((item:{id:string})=>item.id===id)
task.responseSurvey={attempt:1,status:'offered',allowCollectInfo:true}
values.set(STORAGE_KEY,JSON.stringify(saved));initial.dispose()
const model=new DemoModel(storage,()=>now,false,false),turn=()=>presentConversation(model.getSnapshot(),id).turns.find(item=>item.task.id===id)!
assert.equal(turn().showResponseSurvey,true,'a recorded survey appears for the latest completed answer')
await assert.rejects(model.updateResponseSurvey(id,1,{kind:'rate',score:0 as 1}))
await assert.rejects(model.updateResponseSurvey(id,2,{kind:'rate',score:2}))
await assert.rejects(model.updateResponseSurvey(id,1,{kind:'skip'}),'skip is offered after rating')
await model.updateResponseSurvey(id,1,{kind:'rate',score:2})
assert.equal(canReactToSurvey(turn().task.responseSurvey),false)
await assert.rejects(model.updateResponseSurvey(id,1,{kind:'submit',issue:'unknown' as 'bug',comment:'',allowCollectInfo:true}))
await assert.rejects(model.updateResponseSurvey(id,1,{kind:'submit',comment:'a'.repeat(2001),allowCollectInfo:true}))
await model.updateResponseSurvey(id,1,{kind:'rate',score:5})
await assert.rejects(model.updateResponseSurvey(id,1,{kind:'submit',issue:'bug',comment:'',allowCollectInfo:true}),'high scores cannot carry a low-score issue')
await model.updateResponseSurvey(id,1,{kind:'rate',score:2})
await model.updateResponseSurvey(id,1,{kind:'submit',issue:'bug',comment:'  希望改善  ',allowCollectInfo:false})
assert.equal(turn().showResponseSurvey,false)
assert.deepEqual(turn().task.responseSurvey,{attempt:1,status:'submitted',score:2,issue:'bug',comment:'希望改善',allowCollectInfo:false})
await assert.rejects(model.updateResponseSurvey(id,1,{kind:'rate',score:3}))
const reloaded=new DemoModel(storage,()=>now,false,false)
assert.equal(reloaded.getSnapshot().tasks.find(item=>item.id===id)?.responseSurvey?.issue,'bug','saved feedback remains local after reload')
await reloaded.retry(id)
const retry=reloaded.getSnapshot().tasks.find(item=>item.id===id)!
assert.equal(retry.responseSurvey,undefined)
assert.equal(taskAtAttempt(retry,1)?.responseSurvey?.status,'submitted','the survey remains bound to the archived attempt')
await assert.rejects(reloaded.updateResponseSurvey(id,1,{kind:'rate',score:3}))
const original=structuredClone(saved)
const read=(snapshot:unknown)=>new DemoModel({getItem:()=>JSON.stringify(snapshot),setItem:()=>{}},()=>now,false,false)
const readonly=structuredClone(original);readonly.tasks.find((item:{id:string})=>item.id===id).responseSurvey.readOnly=true
const readOnlyModel=read(readonly)
assert.equal(presentConversation(readOnlyModel.getSnapshot(),id).turns.find(item=>item.task.id===id)?.showResponseSurvey,false)
await assert.rejects(readOnlyModel.updateResponseSurvey(id,1,{kind:'rate',score:1}))
assert.equal(canReactToSurvey({attempt:1,status:'rated',score:2,allowCollectInfo:true,readOnly:true}),true,'a read-only survey does not suppress normal actions')
const later=structuredClone(original);later.messages.push({id:'later-human',taskId:id,author:'成员',authorRef:{id:'member',name:'成员',kind:'human'},content:'下一个问题',created:now+1})
const laterModel=read(later)
assert.equal(presentConversation(laterModel.getSnapshot(),id).turns.find(item=>item.task.id===id)?.showResponseSurvey,false)
await assert.rejects(laterModel.updateResponseSurvey(id,1,{kind:'rate',score:1}),'a later human message invalidates an old survey')
const child=structuredClone(original),parent=child.tasks.find((item:{id:string})=>item.id===id),next={...parent,id:'later-child',parentTaskId:id,started:now+2,events:[{status:'succeeded',at:now+3}]};delete next.responseSurvey;child.tasks.push(next)
const childModel=read(child)
assert.equal(presentConversation(childModel.getSnapshot(),id).turns.find(item=>item.task.id===id)?.showResponseSurvey,false,'an older visible branch cannot expose a stale survey')
await assert.rejects(childModel.updateResponseSurvey(id,1,{kind:'rate',score:1}))
const reacted=structuredClone(original);reacted.tasks.find((item:{id:string})=>item.id===id).reaction='up'
const reactedModel=read(reacted)
assert.equal(presentConversation(reactedModel.getSnapshot(),id).turns.find(item=>item.task.id===id)?.showResponseSurvey,false)
await assert.rejects(reactedModel.updateResponseSurvey(id,1,{kind:'rate',score:1}))
const missing=structuredClone(original);missing.tasks.find((item:{id:string})=>item.id===id).answer.text=''
const missingModel=read(missing)
assert.equal(presentConversation(missingModel.getSnapshot(),id).turns.find(item=>item.task.id===id)?.showResponseSurvey,false,'a synthesized legacy reply does not authorize a survey without a stored final answer')
await assert.rejects(missingModel.updateResponseSurvey(id,1,{kind:'rate',score:1}))
assert.equal(validResponseSurvey({attempt:1,status:'submitted',score:5,issue:'bug',allowCollectInfo:true},1),false)
for(const instance of [model,reloaded,readOnlyModel,laterModel,childModel,reactedModel,missingModel])instance.dispose()
console.log('PASS response survey: explicit local offer, validation, visibility, retry and attempt isolation')
