import assert from 'node:assert/strict'
import {DemoModel,STORAGE_KEY} from '../packages/demo/model'
import {archiveAttempt,attemptViews} from '../packages/demo/conversation/attempts'
import {answerSearchSources,searchSourceDomains,searchSourceItems,validSearchSources,type SearchSources} from '../packages/demo/conversation/search-sources'
import {searchSourcesDetail} from '../packages/demo/conversation/search-source-reader'
import {workspaceResource} from '../packages/demo/conversation/workspace-resources'

const values=new Map<string,string>(),storage={getItem:(key:string)=>values.get(key)??null,setItem:(key:string,value:string)=>{values.set(key,value)}}
const model=new DemoModel(storage,()=>100000,false),data=structuredClone(model.getSnapshot()),task=data.tasks[0]
const source:SearchSources={citations:[{domain:'example.org'},{domain:'example.org'},{domain:'other.test'}],queries:['query'],results:[{title:'Recorded result',url:'https://example.org/a',summary:'saved summary'}],state:'ready',simulated:true}
assert.equal(validSearchSources(source),true)
assert.deepEqual(searchSourceDomains(source),['example.org','other.test'],'domain chips are deduplicated without network requests')
const duplicateItems=searchSourceItems({...source,results:[source.results[0],source.results[0]]})
assert.notEqual(duplicateItems[0].key,duplicateItems[1].key,'duplicate search results still have distinct render identities')
for(const url of ['javascript:alert(1)','https://user:password@example.org/','/relative'])assert.equal(validSearchSources({...source,results:[{...source.results[0],url}]}),false,'source reader only accepts safe saved web URLs')
assert.equal(validSearchSources({...source,citations:[{domain:'example.org/path'}]}),false)
task.attempt=1;task.status='succeeded';task.contentStream={schema:1,items:[{id:'reply-one',type:'answer',searchSources:source}]}
assert.equal(answerSearchSources(task)?.eventId,'reply-one')
const old=archiveAttempt(task)
task.attempt=2;task.attemptHistory=[old];task.contentStream={schema:1,items:[{id:'reply-two',type:'answer',searchSources:{...source,results:[{title:'new',url:'https://other.test/',summary:''}]}}]}
const selection={taskId:task.id,attempt:1,itemId:'reply-one'}
assert.equal(searchSourcesDetail(data,task.id,selection)?.metadata.results[0].title,'Recorded result','reader uses the original attempt')
assert.equal(attemptViews(task)[0].searchSources?.eventId,'reply-one','archived replies expose their own source control')
assert.equal(searchSourcesDetail(data,task.id,{...selection,attempt:2}),undefined,'a retry cannot claim an earlier answer event')
assert.equal(searchSourcesDetail(data,'missing',selection),undefined,'source selection cannot cross conversations')
assert.equal(workspaceResource(data,task.id,{kind:'sources',selection})?.target.kind,'sources')
assert.notEqual(workspaceResource(data,task.id,{kind:'sources',selection})?.id,workspaceResource(data,task.id,{kind:'sources',selection:{...selection,attempt:2,itemId:'reply-two'}})?.id)
task.contentStream.items=[{id:'reply-two',type:'answer',readOnly:true,searchSources:source}]
assert.equal(answerSearchSources(task),undefined,'read-only answers do not show the source trigger')
task.contentStream.items=[{id:'reply-two',type:'answer',searchSources:{...source,citations:[]}}]
assert.equal(answerSearchSources(task),undefined,'search results alone do not invent citations')
values.set(STORAGE_KEY,JSON.stringify(data));assert.doesNotThrow(()=>new DemoModel(storage,()=>100000,false),'answer metadata survives a snapshot round trip')
const invalid=structuredClone(data);(invalid.tasks[0].contentStream!.items[0] as {searchSources:unknown}).searchSources={...source,results:[{...source.results[0],url:'javascript:alert(1)'}]}
values.set(STORAGE_KEY,JSON.stringify(invalid));assert.throws(()=>new DemoModel(storage,()=>100000,false),'unsafe URLs are rejected at the storage boundary')
model.dispose()
console.log('PASS search sources: validated metadata, answer/attempt scope, historical readers and missing citations')
