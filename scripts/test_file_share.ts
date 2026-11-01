import assert from 'node:assert/strict'
import {DemoModel,STORAGE_KEY} from '../packages/demo/model'
import {conversationScope} from '../packages/demo/collaboration'
import {fileShareScopes,recordedFileShare,validFileShares,type FileShareRecord} from '../packages/demo/conversation/file-share'
import {recordedFileFavorite,validFileFavorites,type FileFavoriteRecord} from '../packages/demo/conversation/file-favorite'
import {appendExamples} from '../packages/demo/showcases/assemble'
import {knowledgeProject} from './fixtures/legacy-showcases/knowledge'

const values=new Map<string,string>(),storage={getItem:(key:string)=>values.get(key)??null,setItem:(key:string,value:string)=>{values.set(key,value)}}
const original=new DemoModel(storage,()=>10000,false,false),id=await original.create('文件分享测试','developer','workstation'),data=structuredClone(original.getSnapshot()),scope=conversationScope(data,id)
const example=structuredClone(data);appendExamples(example,10000,[{key:'knowledge-project',title:'知识库选型'}],{'knowledge-project':knowledgeProject()})
assert.equal(recordedFileShare(example,'example-knowledge-project-16',{taskId:'example-knowledge-project-5',attempt:1,fileId:'knowledge-vendors',origin:'upload'})?.simulated,true,'the fixture exposes an explicitly simulated share policy')
assert.equal(recordedFileFavorite(example,'example-knowledge-project-16',{taskId:'example-knowledge-project-5',attempt:1,fileId:'knowledge-vendors',origin:'upload'})?.favorite,false,'the fixture explicitly enables a simulated favorite')
const file={id:'a',name:'示例.txt',type:'text/plain',size:3,excerpt:'abc'}
const task=data.tasks.find(item=>item.id===id)!;task.attachments=[file]
const record:FileShareRecord={taskId:id,attempt:1,fileId:'a',origin:'upload',file,owner:true,teamAccount:true,maxScope:'public',scope:'task',status:'ready',simulated:true}
const favorite:FileFavoriteRecord={taskId:id,attempt:1,fileId:'a',origin:'upload',file,favorite:false,canChange:true,simulated:true}
const selection={taskId:id,attempt:1,fileId:'a',origin:'upload' as const}
assert.deepEqual(fileShareScopes(record),['task','team','public'])
assert.deepEqual(fileShareScopes({...record,teamAccount:false}),['task','public'])
assert.equal(validFileShares([record]),true)
assert.equal(validFileShares([record,record]),false,'duplicate policies are rejected')
assert.equal(validFileShares([{...record,scope:'public',maxScope:'team'}]),false)
assert.equal(validFileShares([{...record,teamAccount:false,maxScope:'team'}]),false)
assert.equal(validFileShares([{...record,simulated:false}]),false)
assert.equal(validFileFavorites([favorite]),true);assert.equal(validFileFavorites([favorite,favorite]),false)
assert.equal(recordedFileShare(data,scope,selection),undefined,'legacy files do not acquire invented permissions')
data.fileShares=[record];data.fileFavorites=[favorite];storage.setItem(STORAGE_KEY,JSON.stringify(data))
const restored=new DemoModel(storage,()=>10000,false,false)
await assert.rejects(restored.updateFileShare('other-session',selection,{type:'scope',expected:'task',value:'team'}),/不可用/)
await restored.updateFileShare(scope,selection,{type:'scope',expected:'task',value:'team'})
assert.equal(restored.getSnapshot().fileShares?.[0].scope,'team')
await assert.rejects(restored.updateFileShare(scope,selection,{type:'scope',expected:'task',value:'public'}),/不可用/,'stale controls cannot overwrite the recorded scope')
await assert.rejects(restored.updateFileFavorite('other-session',selection,false),/不可用/)
await restored.updateFileFavorite(scope,selection,false);assert.equal(restored.getSnapshot().fileFavorites?.[0].favorite,true)
await assert.rejects(restored.updateFileFavorite(scope,selection,false),/不可用/,'a stale favorite toggle cannot reverse a newer state')
const snapshot=structuredClone(restored.getSnapshot());snapshot.fileShares![0].owner=false;snapshot.fileFavorites![0].canChange=false;storage.setItem(STORAGE_KEY,JSON.stringify(snapshot))
const readonly=new DemoModel(storage,()=>10000,false,false)
assert.equal(readonly.getSnapshot().fileFavorites?.[0].favorite,true,'the simulated favorite survives reload')
await assert.rejects(readonly.updateFileShare(scope,selection,{type:'scope',expected:'team',value:'public'}),/不可用/)
await assert.rejects(readonly.updateFileFavorite(scope,selection,true),/不可用/)
snapshot.fileShares![0].owner=true;snapshot.fileShares![0].status='error';storage.setItem(STORAGE_KEY,JSON.stringify(snapshot))
const retry=new DemoModel(storage,()=>10000,false,false)
await assert.rejects(retry.updateFileShare(scope,selection,{type:'scope',expected:'team',value:'public'}),/不可用/)
await retry.updateFileShare(scope,selection,{type:'retry'});assert.equal(retry.getSnapshot().fileShares?.[0].status,'ready')
await assert.rejects(retry.updateFileShare(scope,selection,{type:'retry'}),/不可用/)
const ambiguous=structuredClone(retry.getSnapshot()),ambiguousTask=ambiguous.tasks.find(item=>item.id===id)!
ambiguousTask.contentStream={schema:1,items:[{id:'reply-file',type:'resource',file}]}
assert.equal(recordedFileShare(ambiguous,scope,{taskId:id,attempt:1,fileId:'a'}),undefined,'one policy cannot identify which identical origin was opened')
ambiguous.fileShares!.push({...record,origin:'reply'})
assert.equal(recordedFileShare(ambiguous,scope,{taskId:id,attempt:1,fileId:'a'}),undefined,'duplicate origins require an explicit selection')
assert.equal(recordedFileShare(ambiguous,scope,selection)?.origin,'upload')
const replaced=structuredClone(retry.getSnapshot());replaced.tasks.find(item=>item.id===id)!.attachments![0].excerpt='other'
assert.equal(recordedFileShare(replaced,scope,selection),undefined,'a reused ID cannot inherit permissions after its file content changes')
assert.equal(recordedFileFavorite(replaced,scope,selection),undefined,'a reused ID cannot inherit another file favorite')
storage.setItem(STORAGE_KEY,JSON.stringify(ambiguous));const double=new DemoModel(storage,()=>10000,false,false)
await assert.rejects(double.updateFileShare(scope,{taskId:id,attempt:1,fileId:'a'},{type:'scope',expected:'team',value:'public'}),/不可用/)
for(const model of [original,restored,readonly,retry,double])model.dispose()
console.log('PASS local file sharing and favorites, persisted identity, read-only, retry and stale guards')
