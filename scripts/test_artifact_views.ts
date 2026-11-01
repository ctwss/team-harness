import {seed} from './fixtures/base-snapshot'
import assert from 'node:assert/strict'
import {type Task,type Artifact} from '../packages/demo/model'
import {artifactDocumentPreview,artifactResultMetadata,artifactLibrarySummary,artifactCapabilities,developmentWorkspaceView} from '../packages/demo/artifacts/presentation'

const data=seed(),base=data.tasks[0]
const artifact:Artifact={...data.artifacts[0],id:'view-v1',taskId:'view-task',approved:false,reviewRequired:true,development:{stage:'build',name:'应用',direction:'clear',changes:{}}}
const task:Task={...base,id:artifact.taskId,artifactId:artifact.id,status:'succeeded',development:artifact.development,step:4}
data.tasks=[task];data.artifacts=[artifact];data.feedback=[]
assert.equal(artifactCapabilities(data,artifact).canApprove,true)
assert.equal(artifactCapabilities(data,{...artifact,reviewRequired:undefined}).canReview,false,'ordinary artifacts have no review menu')
assert.equal(artifactCapabilities(data,{...artifact,approved:true}).canApprove,false,'approval stays a historical fact')
const generating:Task={...task,id:'next-turn',previousArtifactId:artifact.id,artifactId:undefined,status:'running',step:2}
data.tasks.push(generating)
const live=developmentWorkspaceView(data,artifact,generating,false)
assert.equal(live.generating,true)
assert.equal(live.live,true)
assert.equal(live.canAnnotate,false,'a running revision cannot edit the previous version')
assert.equal(artifactCapabilities(data,artifact).canApprove,false,'a superseded artifact cannot be approved')
const pinned=developmentWorkspaceView(data,artifact,generating,true)
assert.equal(pinned.generating,false)
assert.equal(pinned.live,false,'historical previews stay fixed during generation')
assert.equal(pinned.display,artifact.development)
generating.status='failed'
assert.equal(developmentWorkspaceView(data,artifact,generating,false).failed,true)
assert.equal(developmentWorkspaceView(data,artifact,generating,true).failed,false)
assert.equal(artifactCapabilities(data,artifact).canApprove,true,'a failed revision leaves the last usable version current')
data.tasks=[task]
const answering:Task={...task,id:'question-turn',artifactId:undefined,parentTaskId:task.id,chatOnly:true,status:'running'}
data.tasks.push(answering)
const duringQuestion=developmentWorkspaceView(data,artifact,answering,true)
assert.equal(duringQuestion.canAdvance,false,'fixed preview cannot advance a running conversation')
assert.equal(duringQuestion.canAnnotate,false,'both clients use the same capability during a reply')
data.tasks=[task]
data.feedback=[{id:'submitted',artifactId:artifact.id,created:0,target:'layout',content:'改布局',status:'open',revisionTaskId:'next-turn'}]
const submitted=developmentWorkspaceView(data,artifact,task,true)
assert.equal(submitted.canAdvance,true)
assert.equal(submitted.canAnnotate,false,'submitted feedback stays read only')
console.log('PASS shared artifact capabilities: ordinary/reviewed/historical artifacts, live versus pinned previews, failed revisions and submitted annotations')

const summarySource={...artifact,content:'# 交付说明\n\n| 成果 | 用途 |\n| --- | --- |\n| 应用 | 试用 |\n\n```ts\ntype State = string\n```\n\n## 版本说明\n当前版本已修复记录累积。'}
assert.equal(artifactLibrarySummary(summarySource),'当前版本已修复记录累积。','cover prefers readable prose over table markup and implementation code')
assert.equal(artifactLibrarySummary({...artifact,content:'| 候选 | 费用 |\n| --- | --- |\n| A | 800元 |'}),'候选 · 费用；A · 800元','table-only documents keep meaningful cells')
assert.equal(artifactLibrarySummary({...artifact,content:''}),'')
const documentArtifact={...artifact,kind:'document' as const,development:undefined,presentation:undefined,content:'文'.repeat(1599)+'😀尾部'}
const documentPreview=artifactDocumentPreview(documentArtifact)!
assert.equal(documentPreview.text,'文'.repeat(1599),'a bounded preview never splits a surrogate pair')
assert.equal(documentPreview.truncated,true)
assert.ok(documentArtifact.content.endsWith('😀尾部'),'previewing never rewrites the stored version')
assert.equal(artifactDocumentPreview({...documentArtifact,content:'  '}),undefined,'empty documents keep the compact result')
assert.equal(artifactDocumentPreview({...documentArtifact,kind:'website'}),undefined,'website artifacts keep their distinct preview')
assert.equal(artifactResultMetadata({...documentArtifact,version:2},1),'文档 · v2 · 从 v1 更新至 v2 · 可预览 · 待审核','both clients retain version and review labels')
assert.equal(artifactResultMetadata({...documentArtifact,version:2,approved:true},1),'文档 · v2 · 从 v1 更新至 v2 · 已审核')

const {artifactWorkspace}=await import('../packages/demo/artifacts/workspace')
const policy=artifactWorkspace(data,artifact)
assert.equal(policy.kind,'development')
assert.ok(policy.modes.includes('review'))
assert.deepEqual(policy.actions.slice(0,3).map(a=>a.id),['copy-content','reference','download'])
const approved=artifactWorkspace(data,{...artifact,approved:true})
assert.ok(!approved.actions.some(a=>a.id==='approve'))
const ordinary=artifactWorkspace(data,{...artifact,development:undefined,presentation:undefined,reviewRequired:false})
assert.equal(ordinary.kind,'document')
assert.ok(!ordinary.modes.includes('review'))
assert.ok(!ordinary.actions.some(a=>a.id==='review'||a.id==='approve'))
console.log('PASS shared preview content, modes and allowed actions for reviewable, approved and ordinary revisions')
