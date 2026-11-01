import assert from 'node:assert/strict'
import {DemoModel,STORAGE_KEY} from '../packages/demo/model'
import {conversationScope} from '../packages/demo/collaboration'
import {fileHistoryVersion,recordedFileHistory,validFileHistories,type FileHistoryRecord} from '../packages/demo/conversation/file-history'

const values=new Map<string,string>(),storage={getItem:(key:string)=>values.get(key)??null,setItem:(key:string,value:string)=>{values.set(key,value)}}
const original=new DemoModel(storage,()=>10000,false,false),id=await original.create('文件历史测试','developer','workstation'),data=structuredClone(original.getSnapshot()),scope=conversationScope(data,id),task=data.tasks.find(item=>item.id===id)!
const file={id:'file',name:'示例.md',type:'text/markdown',size:7,excerpt:'current'}
task.status='succeeded';task.attachments=[file]
const selection={taskId:id,attempt:1,fileId:file.id,origin:'upload' as const}
const record:FileHistoryRecord={...selection,file,status:'ready',canRestore:true,changed:false,currentVersionId:'v2',simulated:true,versions:[{id:'v2',createdAt:2000,author:'成员',file:{...file,id:'version-file-2',reconstructedText:true}},{id:'v1',createdAt:1000,author:'成员',file:{...file,id:'version-file-1',size:3,excerpt:'old',reconstructedText:true}}]}
assert.equal(validFileHistories([record]),true);assert.equal(validFileHistories([record,record]),false)
assert.equal(validFileHistories([{...record,currentVersionId:'missing'}]),false)
assert.equal(validFileHistories([{...record,versions:[...record.versions].reverse()}]),false)
assert.equal(validFileHistories([{...record,versions:[{...record.versions[0],file:{...record.versions[0].file,type:12}}]}]),false,'invalid file metadata is rejected without throwing')
assert.equal(recordedFileHistory(data,scope,selection),undefined,'legacy records do not acquire fabricated history')
data.fileHistories=[record];storage.setItem(STORAGE_KEY,JSON.stringify(data))
const model=new DemoModel(storage,()=>10000,false,false)
assert.equal(fileHistoryVersion(recordedFileHistory(model.getSnapshot(),scope,selection),'v1')?.file.excerpt,'old')
await assert.rejects(model.updateFileHistory('other',selection,{type:'restore',versionId:'v1',expectedHead:'v2'}),/不可用/)
await model.updateFileHistory(scope,selection,{type:'restore',versionId:'v1',expectedHead:'v2'})
const restored=model.getSnapshot().fileHistories![0]
assert.equal(restored.versions.length,3);assert.equal(restored.versions[0].file.excerpt,'old');assert.notEqual(restored.versions[0].id,'v1');assert.equal(restored.currentVersionId,restored.versions[0].id);assert.equal(restored.changed,true)
assert.deepEqual(restored.versions.slice(1),record.versions,'restoration preserves all earlier versions')
assert.equal(model.getSnapshot().tasks.find(item=>item.id===id)?.attachments?.[0].excerpt,'current','simulation does not modify the original recorded attachment')
await assert.rejects(model.updateFileHistory(scope,selection,{type:'restore',versionId:'v1',expectedHead:'v2'}),/不可用/,'a stale confirmation cannot overwrite a newer version')
const reloaded=new DemoModel(storage,()=>10000,false,false);assert.equal(fileHistoryVersion(recordedFileHistory(reloaded.getSnapshot(),scope,selection))?.file.excerpt,'old')
const continued=structuredClone(reloaded.getSnapshot()),oldTask=continued.tasks.find(item=>item.id===id)!
continued.tasks.push({...structuredClone(oldTask),id:id+'-next',parentTaskId:id,status:'running',started:oldTask.started+10000})
storage.setItem(STORAGE_KEY,JSON.stringify(continued));const runningContinuation=new DemoModel(storage,()=>10000,false,false)
await assert.rejects(runningContinuation.updateFileHistory(id,selection,{type:'restore',versionId:'v2',expectedHead:restored.currentVersionId!}),/不可用/,'a running newer turn blocks restoration from an older turn route')
const readonly=structuredClone(reloaded.getSnapshot());readonly.fileHistories![0].canRestore=false;storage.setItem(STORAGE_KEY,JSON.stringify(readonly))
const observer=new DemoModel(storage,()=>10000,false,false);await assert.rejects(observer.updateFileHistory(scope,selection,{type:'restore',versionId:'v2',expectedHead:restored.currentVersionId!}),/不可用/)
readonly.fileHistories![0].canRestore=true;readonly.tasks.find(item=>item.id===id)!.status='running';storage.setItem(STORAGE_KEY,JSON.stringify(readonly))
const running=new DemoModel(storage,()=>10000,false,false);await assert.rejects(running.updateFileHistory(scope,selection,{type:'restore',versionId:'v2',expectedHead:restored.currentVersionId!}),/不可用/,'running conversations cannot restore a file')
readonly.tasks.find(item=>item.id===id)!.status='succeeded';readonly.fileHistories![0].status='error';storage.setItem(STORAGE_KEY,JSON.stringify(readonly))
const retry=new DemoModel(storage,()=>10000,false,false);await retry.updateFileHistory(scope,selection,{type:'retry'});assert.equal(retry.getSnapshot().fileHistories?.[0].status,'ready')
const replaced=structuredClone(retry.getSnapshot());replaced.tasks.find(item=>item.id===id)!.attachments![0].excerpt='different';assert.equal(recordedFileHistory(replaced,scope,selection),undefined)
for(const item of [original,model,reloaded,runningContinuation,observer,running,retry])item.dispose()
console.log('PASS local file history versions, immutable restore, status, identity and stale guards')
