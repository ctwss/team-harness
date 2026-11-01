import assert from 'node:assert/strict'
import {DemoModel,STORAGE_KEY} from '../packages/demo/model'
import {conversationScope} from '../packages/demo/collaboration'
import {fileBriefText,recordedFileBrief,validFileBriefs,type FileBriefRecord} from '../packages/demo/conversation/file-brief'

const values=new Map<string,string>(),storage={getItem:(key:string)=>values.get(key)??null,setItem:(key:string,value:string)=>{values.set(key,value)}}
const model=new DemoModel(storage,()=>10000,false,false),id=await model.create('文件状态测试','developer','workstation'),data=structuredClone(model.getSnapshot()),scope=conversationScope(data,id),task=data.tasks.find(item=>item.id===id)!
const file={id:'old',name:'示例.txt',size:3,type:'text/plain',excerpt:'old'},latest={id:'new',name:'新版.txt',size:3,type:'text/plain',excerpt:'new'}
task.status='succeeded';task.attachments=[file,latest]
const selection={taskId:id,attempt:1,fileId:file.id,origin:'upload' as const},targetSelection={taskId:id,attempt:1,fileId:latest.id,origin:'upload' as const},target={...targetSelection,file:latest}
const record:FileBriefRecord={...selection,file,detail:{kind:'editable',state:'outdated',location:'cloud',latest:target},simulated:true}
assert.equal(validFileBriefs([record]),true)
assert.equal(validFileBriefs([record,record]),false,'identical identities are ambiguous')
assert.equal(validFileBriefs([{...record,simulated:false}]),false)
assert.equal(validFileBriefs([{...record,detail:{kind:'editable',state:'saved',location:'cloud',latest:target}}]),false,'only an outdated record may point to a latest file')
const longId='x'.repeat(220),longTarget={...target,taskId:longId,fileId:longId,file:{...latest,id:longId}}
assert.equal(validFileBriefs([{...record,detail:{kind:'editable',state:'outdated',location:'cloud',latest:longTarget}}]),true,'target identifiers use the same bounds as recorded files')
assert.equal(validFileBriefs([{...record,detail:{kind:'skill',owner:'other'}}]),false)
assert.equal(recordedFileBrief(data,scope,selection),undefined,'old records never gain invented status')
data.fileBriefs=[record];assert.deepEqual(recordedFileBrief(data,scope,selection)?.latest,targetSelection)
assert.equal(recordedFileBrief(data,'unrelated',selection),undefined)
const missing=structuredClone(data);missing.fileBriefs![0].detail={kind:'editable',state:'outdated',location:'cloud',latest:{...target,taskId:'unrelated'}}
assert.equal(recordedFileBrief(missing,scope,selection)?.latest,undefined,'a target outside the conversation cannot be opened')
const same=structuredClone(data);same.fileBriefs![0].detail={kind:'editable',state:'outdated',location:'cloud',latest:{origin:'upload',fileId:file.id,attempt:1,taskId:id,file}}
assert.equal(recordedFileBrief(same,scope,selection)?.latest,undefined,'the current file is not offered as its own latest version')
const replacedTarget=structuredClone(data),targetTask=replacedTarget.tasks.find(item=>item.id===id)!
targetTask.attachments![1]={...targetTask.attachments![1],excerpt:'changed'}
assert.equal(recordedFileBrief(replacedTarget,scope,selection)?.latest,undefined,'a reused target ID cannot open another file as the latest version')
const replaced=structuredClone(data),replacedTask=replaced.tasks.find(item=>item.id===id)!
replacedTask.attachments![0]={...replacedTask.attachments![0],excerpt:'changed'}
assert.equal(recordedFileBrief(replaced,scope,selection),undefined,'a reused ID cannot inherit a different file status')
assert.equal(fileBriefText({kind:'editable',state:'saved',location:'local'}),'已保存')
assert.equal(fileBriefText({kind:'editable',state:'running-while-editing',location:'local'}),'Agent 正在运行，编辑仍可继续')
assert.equal(fileBriefText({kind:'pasted'}),'更改会在编辑时自动保存')
assert.match(fileBriefText({kind:'skill',owner:'team',creator:'成员',updatedAt:1000}),/团队.*成员/)
storage.setItem(STORAGE_KEY,JSON.stringify(data));const reloaded=new DemoModel(storage,()=>10000,false,false)
assert.deepEqual(recordedFileBrief(reloaded.getSnapshot(),scope,selection)?.latest,targetSelection,'explicit metadata survives refresh')
model.dispose();reloaded.dispose()
console.log('PASS file brief states, scoped identity, latest target and old-record compatibility')
