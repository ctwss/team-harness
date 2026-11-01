import assert from 'node:assert/strict'
import {validExecutionTargetRequest} from '../packages/demo/conversation/execution-target'
import {DemoModel,STORAGE_KEY} from '../packages/demo/model'
const request={kind:'device' as const,deviceId:'local-device',deviceName:'示例设备',folderPath:'/demo/project',simulated:true as const}
assert.equal(validExecutionTargetRequest(request),true)
assert.equal(validExecutionTargetRequest({kind:'sandbox',simulated:true}),true)
for(const invalid of [{...request,simulated:false},{...request,deviceId:''},{...request,folderPath:'x'.repeat(1001)},{...request,kind:'sandbox'},{kind:'device',deviceId:'',simulated:true},{...request,unknown:1}])assert.equal(validExecutionTargetRequest(invalid),false)
const values=new Map<string,string>(),storage={getItem:(key:string)=>values.get(key)??null,setItem:(key:string,value:string)=>{values.set(key,value)}}
const original=new DemoModel(storage,()=>100000,false,false),id=await original.create('本地设备请求','developer','workstation')
await original.stop(id)
const data=structuredClone(original.getSnapshot());data.tasks.find(item=>item.id===id)!.executionTargetRequest=request
data.messages.push({id:'target-message',author:'成员',content:'查看目录',created:100000,conversationId:id,executionTargetRequest:request})
storage.setItem(STORAGE_KEY,JSON.stringify(data))
const restored=new DemoModel(storage,()=>100000,false,false)
assert.deepEqual(restored.getSnapshot().tasks.find(item=>item.id===id)?.executionTargetRequest,request)
assert.deepEqual(restored.getSnapshot().messages.find(item=>item.id==='target-message')?.executionTargetRequest,request,'standalone human messages retain the target')
await restored.retry(id)
assert.deepEqual(restored.getSnapshot().tasks.find(item=>item.id===id)?.executionTargetRequest,request,'retry keeps the recorded device request')
original.dispose();restored.dispose()
console.log('PASS simulated execution-target request validation, restoration and retry identity')
