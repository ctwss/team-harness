import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {DemoModel,STORAGE_KEY,type StoragePort} from '../packages/demo/model'
import {canActOnAnswer,canQuoteAnswerFile} from '../packages/demo/conversation/answer-actions'
import {assistantExamples} from '../packages/demo/assistant-home'

const fixture=JSON.parse(readFileSync('scripts/fixtures/component-states.json','utf8'))
const values=new Map<string,string>([[STORAGE_KEY,JSON.stringify(fixture.state)]])
const storage:StoragePort={getItem:key=>values.get(key)??null,setItem:(key,value)=>{values.set(key,value)}}
const model=new DemoModel(storage,Date.now,false,false)
for(const key of ['research','code','website'])assert.ok(model.getSnapshot().tasks.some(task=>task.id===fixture.ids[key]&&task.status==='succeeded'),'component fixture is valid: '+key)
assert.ok(model.getSnapshot().tasks.every(task=>!('manusScenario' in task)),'test fixtures do not reintroduce a retired product scenario')
assert.ok(assistantExamples.every(example=>!example.id.startsWith('demo-')),'retired example entry points stay out of the product')
const research=model.getSnapshot().tasks.find(task=>task.id===fixture.ids.research)!,event=research.contentStream.items.find(item=>item.type==='answer')!,attachment=research.answer.contents!.blocks.find(block=>block.type==='attachment')!
if(event.type!=='answer'||attachment.type!=='attachment')throw new Error('incomplete component fixture')
assert.equal(canActOnAnswer(research,event.id,true),true)
assert.equal(canActOnAnswer(research,event.id,false),false)
assert.equal(canActOnAnswer({...research,status:'failed'},event.id,true),false)
assert.equal(canQuoteAnswerFile(research,event.id,attachment.attachment),true)
assert.equal(canQuoteAnswerFile(research,event.id,{...attachment.attachment,name:'different'}),false)
const readOnly=structuredClone(research),readOnlyEvent=readOnly.contentStream.items.find(item=>item.type==='answer')!
if(readOnlyEvent.type!=='answer')throw new Error('missing answer event')
readOnlyEvent.readOnly=true
assert.equal(canActOnAnswer(readOnly,event.id,true),false)
assert.equal(canQuoteAnswerFile(readOnly,event.id,attachment.attachment),false)
model.dispose()
console.log('PASS isolated saved component fixtures load without legacy scenario runners')
