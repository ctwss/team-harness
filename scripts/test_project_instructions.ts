import assert from 'node:assert/strict'
import {DemoModel,STORAGE_KEY} from '../packages/demo/model'
import {conversationScope} from '../packages/demo/collaboration'
import {appliedInstructionVersion,validProjectInstructionHistories,type ProjectInstructionHistory} from '../packages/demo/conversation/project-instructions'
const history:ProjectInstructionHistory={projectId:'local-project',status:'ready',canView:true,canEdit:true,simulated:true,versions:[{id:'v2',createdAt:2000,author:'成员',instruction:'新指令'},{id:'v1',createdAt:1000,author:'成员',instruction:'旧指令'}]}
assert.equal(validProjectInstructionHistories([history]),true)
assert.equal(appliedInstructionVersion(history,1500)?.id,'v1');assert.equal(appliedInstructionVersion(history,500),undefined);assert.equal(appliedInstructionVersion(history)?.id,'v2')
assert.equal(validProjectInstructionHistories([{...history,versions:[...history.versions].reverse()}]),false,'versions must be ordered newest first')
assert.equal(validProjectInstructionHistories([{...history,canView:false,canEdit:true}]),false)
const values=new Map<string,string>(),storage={getItem:(key:string)=>values.get(key)??null,setItem:(key:string,value:string)=>{values.set(key,value)}}
const original=new DemoModel(storage,()=>10000,false,false),id=await original.create('项目历史测试','developer','workstation'),data=structuredClone(original.getSnapshot()),scope=conversationScope(data,id)
const conversation=data.conversations.find(item=>item.id===scope)
if(conversation)conversation.projectId=history.projectId;else data.conversations.push({id:scope,title:'本地项目',coordinatorId:'developer',projectId:history.projectId})
data.projectInstructions=[history];storage.setItem(STORAGE_KEY,JSON.stringify(data))
const restored=new DemoModel(storage,()=>10000,false,false)
await assert.rejects(restored.restoreProjectInstruction('other-session',history.projectId,'v1','v2'),/不可用/,'another conversation cannot restore this project')
await restored.restoreProjectInstruction(scope,history.projectId,'v1','v2')
const versions=restored.getSnapshot().projectInstructions![0].versions
assert.equal(versions[0].instruction,'旧指令');assert.notEqual(versions[0].id,'v1');assert.deepEqual(versions.slice(1),history.versions,'restoring creates a new version and preserves history')
assert.equal(appliedInstructionVersion(restored.getSnapshot().projectInstructions![0],1500)?.id,'v1','old messages retain the version applied at their timestamp')
await assert.rejects(restored.restoreProjectInstruction(scope,history.projectId,'v1','v2'),/不可用/,'stale confirmation cannot overwrite a newer head')
const readonly=structuredClone(restored.getSnapshot());readonly.projectInstructions![0].canEdit=false;storage.setItem(STORAGE_KEY,JSON.stringify(readonly))
const observer=new DemoModel(storage,()=>10000,false,false);await assert.rejects(observer.restoreProjectInstruction(scope,history.projectId,'v1',versions[0].id),/不可用/,'read-only history cannot be restored')
original.dispose();restored.dispose();observer.dispose()
console.log('PASS local project instruction history, timestamp selection, scoped restore and stale guards')
