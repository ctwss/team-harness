import {seed as baseFixture} from './fixtures/base-snapshot'
import assert from 'node:assert/strict'
import { DemoModel, STORAGE_KEY, executionBlock, runtimeFor, preferredMachine, type StoragePort, type Task } from '../packages/demo/model'
import { answerActionsAllowed } from '../packages/demo/conversation/presentation'
import { assertGraphDependencies } from '../apps/desktop/src/framework/graph'
const memory = ():StoragePort => {
 const values=new Map<string,string>()
 return {getItem:key=>values.get(key)??null,setItem:(key,value)=>{values.set(key,value)}}
}
let now=10000
const storage=memory(), model=new DemoModel(storage,()=>now,false,false)
const first=await model.create('生成验证文档，需要审核','developer','workstation')
assert.equal(await model.create('生成验证文档，需要审核','developer','workstation'),first)
assert.equal(model.getSnapshot().tasks.filter(task=>task.id===first).length,1)
now+=2100;model.advance()
assert.equal(model.getSnapshot().tasks[0].status,'running')
await model.stop(first);now+=8000;model.advance()
assert.equal(model.getSnapshot().tasks[0].status,'cancelled')
assert.equal(model.getSnapshot().artifacts.filter(a=>a.taskId===first).length,0)
await model.retry(first);now+=8100;model.advance()
const completed=model.getSnapshot().tasks[0]
assert.equal(completed.status,'succeeded')
assert.equal(completed.attempt,2)
assert.equal(model.getSnapshot().artifacts.filter(a=>a.taskId===first).length,1)
model.advance()
assert.equal(model.getSnapshot().artifacts.filter(a=>a.taskId===first).length,1)
const share=await model.share(completed.artifactId!)
assert.equal(await model.share(completed.artifactId!),share)
assert.equal(model.getSnapshot().shares[0].artifact.approved,false)
await model.openShare(share);await model.openShare(share)
assert.equal(model.getSnapshot().shares[0].views,2,'opening a local share records visits')
assert.ok((model.getSnapshot().shares[0].lastOpenedAt??0)>0)
await model.approve(first)
assert.equal(model.getSnapshot().artifacts.find(a=>a.id===completed.artifactId)?.approved,true)
assert.equal(model.getSnapshot().shares[0].artifact.approved,false)
await model.revoke(share)
assert.equal(model.getSnapshot().shares[0].revoked,true)
const failed=await model.create('确定失败','developer','workstation',true)
now+=4200;model.advance()
assert.equal(model.getSnapshot().tasks.find(t=>t.id===failed)?.status,'failed')
await model.retry(failed);now+=8100;model.advance()
assert.equal(model.getSnapshot().tasks.find(t=>t.id===failed)?.status,'succeeded')
await model.machine('workstation')
await assert.rejects(model.create('未授权机器','developer','workstation'))
await model.machine('workstation')
await model.bot('developer')
await assert.rejects(model.create('已停用 Bot','developer','workstation'))
await model.bot('developer')
const recovery=await model.create('刷新恢复','developer','workstation')
const restored=new DemoModel(storage,()=>now,false,false)
now+=8100;restored.advance()
assert.equal(restored.getSnapshot().tasks.find(t=>t.id===recovery)?.status,'succeeded')
await restored.reset(true)
const empty=restored.getSnapshot()
for(const key of ['tasks','artifacts','shares','feedback','messages','conversations','conversationWork'] as const)assert.equal(empty[key].length,0,'reset must clear '+key)
const emptyReload=new DemoModel(storage,()=>now,false,false)
for(const key of ['tasks','artifacts','shares','feedback','messages','conversations','conversationWork'] as const)assert.equal(emptyReload.getSnapshot()[key].length,0,'reset must persist an empty '+key)
emptyReload.dispose()
const malformed=memory();malformed.setItem(STORAGE_KEY,'{"schema":6}')
assert.throws(()=>new DemoModel(malformed,()=>now,false,false))
assert.doesNotThrow(()=>assertGraphDependencies([{id:'a',inject:[]},{id:'b',inject:['a']}]))
assert.throws(()=>assertGraphDependencies([{id:'a',inject:['missing']}]),/Missing plugin dependency/)
assert.throws(()=>assertGraphDependencies([{id:'a',inject:['b']},{id:'b',inject:['a']}]),/cycle/)

// Answer content and delivery share one attempt-scoped entity, validated at the model boundary.
const deliveryStorage=memory();deliveryStorage.setItem(STORAGE_KEY,JSON.stringify(baseFixture()))
const deliveryModel=new DemoModel(deliveryStorage,()=>now,false,false)
const deliveryBase=JSON.parse(JSON.stringify(deliveryModel.getSnapshot())),deliveryTask=deliveryBase.tasks[0]
for(const kind of [undefined,'opening','progress','provisional','result']){
 const data=structuredClone(deliveryBase)
 if(kind===undefined)delete data.tasks[0].answer.deliveryKind
 else data.tasks[0].answer.deliveryKind=kind
 deliveryStorage.setItem(STORAGE_KEY,JSON.stringify(data))
 const loaded=new DemoModel(deliveryStorage,()=>now,false,false)
 assert.equal(loaded.getSnapshot().tasks[0].answer.deliveryKind,kind,'delivery kind must round-trip: '+String(kind))
 loaded.dispose()
}
for(const kind of ['other-kind',42,null]){
 const data=structuredClone(deliveryBase)
 data.tasks[0].answer.deliveryKind=kind
 deliveryStorage.setItem(STORAGE_KEY,JSON.stringify(data))
 assert.throws(()=>new DemoModel(deliveryStorage,()=>now,false,false),{message:'本地数据格式不兼容，请重置演示。'},'malformed delivery kind must be rejected')
}
assert.equal(answerActionsAllowed({answer:{text:''}} as Task),true,'unspecified delivery keeps result actions')
assert.equal(answerActionsAllowed({answer:{text:'',deliveryKind:'result'}} as Task),true,'result delivery keeps result actions')
for(const kind of ['opening','progress','provisional'])assert.equal(answerActionsAllowed({answer:{text:'',deliveryKind:kind}} as Task),false,'non-result delivery hides result actions')
for(const invalid of [undefined,'legacy text',{text:3},{text:'ok',deliveryKind:'other'},{text:'ok',legacyText:'other'}]){
 const data=structuredClone(deliveryBase);data.tasks[0].answer=invalid
 deliveryStorage.setItem(STORAGE_KEY,JSON.stringify(data))
 assert.throws(()=>new DemoModel(deliveryStorage,()=>now,false,false),/格式/,'invalid answer entity must be rejected')
}
for(const field of ['answerContents','answerDeliveryKind']){
 const data=structuredClone(deliveryBase);data.tasks[0][field]='obsolete'
 deliveryStorage.setItem(STORAGE_KEY,JSON.stringify(data))
 assert.throws(()=>new DemoModel(deliveryStorage,()=>now,false,false),/格式/,'obsolete parallel fields must be rejected')
}
for(const missing of ['answer','contentStream']){
 const data=structuredClone(deliveryBase),task=data.tasks[0]
 task.attempt=2;task.attemptHistory=[{attempt:1,status:'failed',started:0,step:2,answer:{text:'original'},contentStream:{schema:1,items:[]}}]
 delete task.attemptHistory[0][missing]
 deliveryStorage.setItem(STORAGE_KEY,JSON.stringify(data))
 assert.throws(()=>new DemoModel(deliveryStorage,()=>now,false,false),/格式/,'an incomplete archived attempt cannot inherit current answer or events')
}
deliveryModel.dispose()
model.dispose();restored.dispose()
console.log('PASS mock transitions, duplicate handling, stop/retry, failure, frozen sharing, capability gates, refresh, reset and plugin graph failures')


// Review is version-bound, repeatable and does not mutate an earlier shared artifact.
const reviewStorage=memory();reviewStorage.setItem(STORAGE_KEY,JSON.stringify(baseFixture()))
const review=new DemoModel(reviewStorage,()=>now,false,false)
const v1=review.getSnapshot().artifacts[0]
const original=JSON.stringify(v1)
const frozenShare=await review.share(v1.id)
await review.feedback(v1.id,'action','让按钮文案更明确')
await review.feedback(v1.id,'action','让按钮文案更明确')
assert.equal(review.getSnapshot().feedback.length,1)
await assert.rejects(review.approve(v1.taskId),/反馈/)
const revision=await review.revise(v1.id,'developer')
assert.equal(await review.revise(v1.id,'developer'),revision)
await assert.rejects(review.feedback(v1.id,'hero','另一条反馈'))
const reloaded=new DemoModel(reviewStorage,()=>now,false,false)
now+=8100;reloaded.advance()
const revisedTask=reloaded.getSnapshot().tasks.find(t=>t.id===revision)!
const v2=reloaded.getSnapshot().artifacts.find(a=>a.id===revisedTask.artifactId)!
assert.equal(v2.version,2)
assert.equal(v2.reviewRequired,v1.reviewRequired,'revision retains the explicit review requirement')
assert.equal(v2.previousArtifactId,v1.id)
assert.equal(v2.presentation?.action,'开启团队协作')
assert.equal(reloaded.getSnapshot().feedback[0].status,'resolved')
assert.equal(await reloaded.revise(v1.id,'developer'),revision)
assert.equal(JSON.stringify(reloaded.getSnapshot().artifacts.find(a=>a.id===v1.id)),original)
assert.equal(JSON.stringify(reloaded.getSnapshot().shares.find(s=>s.id===frozenShare)?.artifact),original)
await reloaded.approve(revision,v2.id)
await assert.rejects(reloaded.approve(revision,v1.id))
const follow=await reloaded.followup(revision,'继续优化布局')
assert.equal(reloaded.getSnapshot().tasks.find(t=>t.id===follow)?.parentTaskId,revision)
assert.equal(reloaded.getSnapshot().tasks.find(t=>t.id===follow)?.previousArtifactId,v2.id)
await reloaded.message('检查这个版本',follow)
assert.equal(reloaded.getSnapshot().messages.at(-1)?.taskId,follow)

// Connection loss is not cancellation. Protected takeover pauses and then resumes time.
await reloaded.connectionFailure('workstation')
assert.equal(reloaded.getSnapshot().tasks.find(t=>t.id===follow)?.status,'queued')
assert.equal(reloaded.getSnapshot().machines[0].connectionError,true)
await reloaded.machine('workstation')
await reloaded.control('workstation','request')
await reloaded.control('workstation','take')
const pausedStep=reloaded.getSnapshot().tasks.find(t=>t.id===follow)?.step
now+=10000;reloaded.advance()
assert.equal(reloaded.getSnapshot().tasks.find(t=>t.id===follow)?.step,pausedStep)
assert.equal(reloaded.getSnapshot().tasks.find(t=>t.id===follow)?.status,'queued')
await assert.rejects(reloaded.create('人工控制时不能派发','developer','workstation'))
await reloaded.control('workstation','release')
now+=8100;reloaded.advance()
assert.equal(reloaded.getSnapshot().tasks.find(t=>t.id===follow)?.status,'succeeded')
// Existing schema-1 browser data receives additive defaults, with no data reset.
const old=JSON.parse(reviewStorage.getItem(STORAGE_KEY)!)
delete old.feedback
for(const machine of old.machines){delete machine.control;delete machine.connectionError}
for(const bot of old.bots){delete bot.collaborators;delete bot.defaultMachineId;delete bot.responsibility;delete bot.memory}
reviewStorage.setItem(STORAGE_KEY,JSON.stringify(old))
const migrated=new DemoModel(reviewStorage,()=>now,false,false)
assert.equal(migrated.getSnapshot().bots[0].collaborators.length,2)
assert.equal(migrated.getSnapshot().machines[0].control,'idle')
assert.equal(migrated.getSnapshot().tasks.length,old.tasks.length)
review.dispose();reloaded.dispose();migrated.dispose()
console.log('PASS version-bound feedback, repeat submission, frozen prior share, revised preview, exact review, task replies, takeover pause/resume and additive data upgrade')

// A runtime is one Agent on one machine, independent of the long-lived Bot.
const connectionStorage=memory(),connections=new DemoModel(connectionStorage,()=>now,false,false)
assert.equal(connections.getSnapshot().runtimes.filter(r=>r.machineId==='workstation').length,3)
assert.equal(preferredMachine(connections.getSnapshot(),'developer'),'remote')
assert.equal(executionBlock(connections.getSnapshot(),'designer','remote'),'runtimeMissing')
assert.equal(executionBlock(connections.getSnapshot(),'reviewer','remote'),'runtimeLogin')
await assert.rejects(connections.create('错用未安装工具','designer','remote'),/Agent/)
await assert.rejects(connections.create('尚未登录工具','reviewer','remote'),/登录/)
await connections.prepareRuntime('runtime-remote-claude')
const remoteReview=await connections.create('在远程电脑审核','reviewer','remote')
assert.equal(connections.getSnapshot().tasks.find(t=>t.id===remoteReview)?.runtimeId,'runtime-remote-claude')
const input={name:'我的开发机',host:'dev.example',path:'/workspaces/demo',provider:'Codex' as const}
const added=await connections.addConnection(input)
assert.equal(await connections.addConnection(input),added)
assert.equal(connections.getSnapshot().machines.filter(m=>m.id===added).length,1)
assert.equal(connections.getSnapshot().runtimes.filter(r=>r.machineId===added).length,1)
await connections.addConnection({...input,provider:'DSH'})
assert.equal(connections.getSnapshot().runtimes.filter(r=>r.machineId===added).length,2)
assert.equal(runtimeFor(connections.getSnapshot(),'designer',added)?.machineId,added)
const bound=await connections.create('跨机器运行同一 Bot','developer',added)
assert.equal(connections.getSnapshot().tasks.find(t=>t.id===bound)?.runtimeId,runtimeFor(connections.getSnapshot(),'developer',added)?.id)
await assert.rejects(connections.addConnection({...input,host:'bad host;command'}))
await assert.rejects(connections.addConnection({...input,path:'/workspaces/../other'}))
const legacy=JSON.parse(connectionStorage.getItem(STORAGE_KEY)!)
delete legacy.runtimes
for(const machine of legacy.machines){delete machine.host;delete machine.link}
for(const task of legacy.tasks)delete task.runtimeId
connectionStorage.setItem(STORAGE_KEY,JSON.stringify(legacy))
const upgraded=new DemoModel(connectionStorage,()=>now,false,false)
assert.equal(upgraded.getSnapshot().tasks.find(t=>t.id===remoteReview)?.runtimeId,'runtime-remote-claude')
assert.equal(upgraded.getSnapshot().machines.length,legacy.machines.length)
connections.dispose();upgraded.dispose()
console.log('PASS per-machine Agent runtimes, readiness gates, remote binding, duplicate connections, input boundaries and legacy runtime inference')

await import('./test_stream')
await import('./test_message_content')
await import('./test_chat')
await import('./test_generic_content_stream')
await import('./test_work_trace')
await import('./test_workspace_interactions')

await import('./test_development')

await import('./test_navigation')

await import('./test_workspace_navigation')
await import('./test_connectors')

await import('./test_collaboration')
await import('./test_showcase')
await import('./test_complete_project')

await import("./test_artifact_views")

await import('./test_context')

await import('./test_content')
await import('./test_refinement')

await import('./test_long_details')

await import('./test_history')

await import('./test_conversation_tools')
await import('./test_workspace_resources')
await import('./test_inline_audio')
await import('./test_answer_link')
await import('./test_answer_skill')
await import('./test_search_sources')
await import('./test_reply_create')
await import('./test_response_feedback')
await import('./test_response_survey')
await import('./test_mobile_project_delivery')
await import('./test_project_integration')
await import('./test_terminal_confirmation')
await import('./test_attachment_grid')
await import('./test_game_template')
await import('./test_execution_target')
await import('./test_message_inline')
await import('./test_video_settings')
await import('./test_image_annotation')
await import('./test_inline_quote')
await import('./test_project_instructions')
await import('./test_file_share')
await import('./test_file_history')
await import('./test_file_brief')
await import('./test_image_gallery')
await import('./test_voice_simulation')
await import('./test_latex_preview')
await import('./test_archive_preview')
await import('./test_expense_demo')
await import('./test_component_fixtures')

await import('./test_expense_replay')
await import('./test_expense_checkpoint')
