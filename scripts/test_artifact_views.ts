import assert from 'node:assert/strict'
import {seed,type Task,type Artifact} from '../packages/demo/model'
import {artifactCapabilities,developmentWorkspaceView} from '../packages/demo/artifacts/presentation'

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
