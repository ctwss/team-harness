import assert from 'node:assert/strict'
import {DemoModel,STORAGE_KEY,pendingTasks,readPortableArtifact} from '../packages/demo/model'
import {turnWindow,turnSummaries,plainSummary} from '../packages/demo/turn-navigation'
import {artifactKind} from '../packages/demo/artifacts/presentation'
import {reviewConversationPanel} from '../packages/demo/conversation-panels'
let now=10_000
const saved=new Map<string,string>(),storage={getItem:(k:string)=>saved.get(k)??null,setItem:(k:string,v:string)=>{saved.set(k,v)}}
const model=new DemoModel(storage,()=>now,false,false)
for(const prompt of ['测试','111','你好','现在几点？','分析一下布局']){
 const id=await model.create(prompt);now+=8100;model.advance()
 const task=model.getSnapshot().tasks.find(t=>t.id===id)!
 assert.equal(task.artifactId,undefined,prompt)
 assert.equal(model.getSnapshot().conversationWork.some(w=>w.rootTaskId===id),false,prompt)
 assert.equal(pendingTasks(model.getSnapshot()).some(t=>t.id===id),false)
}
const doc=await model.create('生成一份设计说明文档');now+=8100;model.advance()
const task=model.getSnapshot().tasks.find(t=>t.id===doc)!,artifact=model.getSnapshot().artifacts.find(a=>a.id===task.artifactId)!
assert.equal(artifactKind({...artifact,kind:undefined,presentation:{headline:'旧站点',action:'打开',summary:'说明'}}),'website')
assert.equal(artifactKind({...artifact,kind:undefined}),'document')
assert.equal(artifact.kind,'document');assert.equal(artifact.reviewRequired,false)
assert.equal(reviewConversationPanel.resolve({task,artifact}),undefined)
assert.ok(reviewConversationPanel.resolve({task:{...task,prompt:'请检查这份文档'},artifact}))
const question=await model.followup(doc,'解释一下这个方案？');now+=8100;model.advance()
assert.equal(model.getSnapshot().tasks.find(t=>t.id===question)?.artifactId,undefined)
const trivial=await model.followup(question,'111');now+=8100;model.advance()
assert.equal(model.getSnapshot().tasks.find(t=>t.id===trivial)?.artifactId,undefined)
const next=await model.followup(trivial,'继续修改文档');now+=8100;model.advance()
assert.equal(model.getSnapshot().artifacts.find(a=>a.taskId===next)?.previousArtifactId,artifact.id)
assert.equal(model.getSnapshot().artifacts.find(a=>a.taskId===next)?.presentation,undefined,'document revisions must not invent a website')
const review=await model.create('生成报告文档，需要审核');now+=8100;model.advance()
assert.ok(pendingTasks(model.getSnapshot()).some(t=>t.id===review))
await model.approve(review)
assert.ok(!pendingTasks(model.getSnapshot()).some(t=>t.id===review))
assert.equal(readPortableArtifact(JSON.stringify({...artifact,kind:'invalid'})),undefined)
for(const kind of [null,0,[],['document'],{}, {toString:null},{toString:0},{toString:'document'}]){
 assert.equal(readPortableArtifact(JSON.stringify({...artifact,kind})),undefined,'untrusted kinds must be rejected without coercion or exceptions')
}
assert.equal(readPortableArtifact(JSON.stringify({...artifact,reviewRequired:'yes'})),undefined)
const old=structuredClone(model.getSnapshot());for(const a of old.artifacts){delete a.reviewRequired;delete a.kind}
saved.set(STORAGE_KEY,JSON.stringify(old));const restored=new DemoModel(storage,()=>now,false,false)
assert.ok(!pendingTasks(restored.getSnapshot()).some(t=>t.status==='succeeded'))
assert.equal(restored.getSnapshot().artifacts.length,old.artifacts.length)
for(const count of [0,1,2,50,1000]){
 for(const offset of [0,500,9500]){
  const indexes=turnWindow(count,offset,420,count?0:-1)
  assert.ok(indexes.every(i=>i>=0&&i<count));assert.ok(indexes.length<60)
  if(count)assert.ok(indexes.includes(0))
 }
}
assert.equal(plainSummary('**标题** [链接](https://example.com)\n<script>x</script>'),'标题 链接 x')
assert.deepEqual(turnSummaries([{task:{id:'one',prompt:'**问题**'},response:'## 答复'}]),[{id:'one',number:1,prompt:'问题',response:'答复'}])
model.dispose();restored.dispose()
console.log('PASS conversation output/review intent, generic continuation, legacy optional metadata, plugin gating, plain previews and 0/1/2/50/1000-turn windows')
