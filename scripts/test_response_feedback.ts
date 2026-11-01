import assert from 'node:assert/strict'
import {DemoModel,STORAGE_KEY,type StoragePort} from '../packages/demo/model'
import {taskAtAttempt} from '../packages/demo/conversation/attempts'
import {validResponseFeedback} from '../packages/demo/conversation/response-feedback'

const values=new Map<string,string>(),storage:StoragePort={getItem:key=>values.get(key)??null,setItem:(key,value)=>{values.set(key,value)}}
let now=1000
const model=new DemoModel(storage,()=>now,false,false),id=await model.create('解释一个简单概念','developer','workstation')
now+=9000;model.advance()
assert.equal(model.getSnapshot().tasks.find(task=>task.id===id)?.status,'succeeded')
await model.reactTask(id,'down')
const feedback={attempt:1,reaction:'down' as const,issue:'instructions' as const,comment:'  需要更清楚的步骤  ',allowCollectInfo:false}
await model.saveResponseFeedback(id,feedback)
assert.equal(model.getSnapshot().tasks.find(task=>task.id===id)?.responseFeedback?.comment,'需要更清楚的步骤')
await assert.rejects(model.saveResponseFeedback(id,{...feedback,attempt:2}))
await assert.rejects(model.saveResponseFeedback(id,{...feedback,issue:'efficient'}))
await assert.rejects(model.saveResponseFeedback(id,{...feedback,comment:'a'.repeat(2001)}))
const reloaded=new DemoModel(storage,()=>now,false,false)
assert.equal(reloaded.getSnapshot().tasks.find(task=>task.id===id)?.responseFeedback?.issue,'instructions')
await reloaded.retry(id)
const retried=reloaded.getSnapshot().tasks.find(task=>task.id===id)!
assert.equal(retried.reaction,undefined)
assert.equal(retried.responseFeedback,undefined)
assert.equal(taskAtAttempt(retried,1)?.responseFeedback?.issue,'instructions','feedback stays with the attempt that received it')
await assert.rejects(reloaded.saveResponseFeedback(id,feedback),'an old form cannot change a later attempt')
const saved=JSON.parse(values.get(STORAGE_KEY)!),invalid=structuredClone(saved)
invalid.tasks.find((task:{id:string})=>task.id===id).attemptHistory[0].responseFeedback.attempt=2
assert.throws(()=>new DemoModel({getItem:()=>JSON.stringify(invalid),setItem:()=>{}},()=>now,false,false),'invalid archived feedback fails at the snapshot boundary')
assert.equal(validResponseFeedback({...feedback,issue:'efficient'},1,'down'),false)
model.dispose();reloaded.dispose()
console.log('PASS response feedback: local persistence, validation and attempt isolation')
