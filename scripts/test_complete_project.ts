import assert from 'node:assert/strict'
import {DemoModel,STORAGE_KEY,seed,artifactVersions,readPortableArtifact,type Snapshot} from '../packages/demo/model'
import {presentConversation} from '../packages/demo/conversation/presentation'
import {conversationScope} from '../packages/demo/collaboration'
import {conversationList} from '../packages/demo/workspace-navigation'
import {developmentArtifact,isDevelopmentTurn} from '../packages/demo/development'
import {advanceFamilyGame,familyRoundEntries} from '../packages/demo/artifacts/family-game'
import {developmentViewState} from '../packages/demo/artifacts/view-state'
import {resolveReferences} from '../packages/demo/conversation/context'
import {appendLegacyShowcases} from '../packages/demo/showcase-legacy'
import {text} from '../packages/demo/i18n'

const now=1800000000000,values=new Map<string,string>()
const storage={getItem:(key:string)=>values.get(key)??null,setItem:(key:string,value:string)=>{values.set(key,value)}}
const model=new DemoModel(storage,()=>now,false),data=model.getSnapshot()
const project=presentConversation(data,'example-project-32'),turns=project.turns
assert.equal(turns.length,32)
assert.equal(turns.filter(turn=>turn.task.milestone).length,8)
assert.equal(new Set(turns.map(turn=>turn.task.botId)).size,3)
assert.ok(turns.filter(turn=>turn.task.initiator?.kind==='bot').length>=6)
assert.ok(turns.some(turn=>turn.dependencies.length===3))
const annotation=data.feedback.find(item=>item.id==='example-project-13-annotation')!
assert.equal(annotation.artifactId,'artifact-example-project-12')
assert.equal(annotation.revisionTaskId,'example-project-13')
assert.ok(annotation.created<data.tasks.find(item=>item.id===annotation.revisionTaskId)!.started)
assert.equal(project.work?.goal?.status,'complete')
assert.equal(project.work?.plan?.revision,3)
assert.equal(turns[0].task.milestone?.plan?.revision,1,'old plan is a fixed snapshot')
const analysis=turns.slice(6,9).map(turn=>turn.task)
assert.ok(analysis.every(task=>task.started<analysis[0].events!.at(-1)!.at),'parallel preparation has overlapping execution intervals')
const artifacts=data.artifacts.filter(artifact=>conversationScope(data,artifact.taskId)==='example-project')
const app=artifacts.filter(artifact=>artifact.development?.stage==='build')
assert.deepEqual(app.map(artifact=>artifact.version),[1,2,3])
assert.deepEqual(app.map(artifact=>artifact.development?.familyRelease),[1,2,3])
const websiteData=structuredClone(data),website=websiteData.artifacts.find(artifact=>artifact.id===app[0].id)!
website.development!.projectPlatform='web'
const websiteTurns=presentConversation(websiteData,'example-project-32').turns,websiteIndex=websiteTurns.findIndex(turn=>turn.task.id===website.taskId)
assert.ok(websiteIndex>0)
assert.ok(websiteTurns.slice(0,websiteIndex).every(turn=>!turn.forkWebsite),'later website projects never affect earlier fork actions')
assert.ok(websiteTurns.slice(websiteIndex).every(turn=>turn.forkWebsite?.artifact.id===website.id),'the last recorded website stays available for later conversation turns')
assert.equal(websiteTurns.at(-1)?.forkWebsite?.reference.conversationId,'example-project')
assert.equal(artifactVersions(data,app[2]).length,3)
assert.equal(artifactVersions(data,artifacts.find(artifact=>artifact.title==='需求与验收')!).length,2)
assert.equal(artifactVersions(data,artifacts.find(artifact=>artifact.development?.stage==='prototype')!).length,3)
assert.equal(artifactVersions(data,artifacts.find(artifact=>artifact.title==='验收报告')!).length,4)
for(const artifact of artifacts){
 if(artifact.previousArtifactId){const previous=artifacts.find(item=>item.id===artifact.previousArtifactId)!;assert.equal(previous.title,artifact.title,'independent deliverable families');assert.equal(previous.kind,artifact.kind);assert.equal(previous.version+1,artifact.version)}
}
for(const turn of turns){
 for(const dependency of turn.dependencies){const source=turns.find(item=>item.task.id===dependency.id)!;assert.ok(source);assert.ok(source.task.started<turn.task.started);assert.ok(source.task.events!.at(-1)!.at<=turn.task.started,'dependency finishes before consumer')}
 resolveReferences(data,'example-project',turn.task.references??[])
 if(turn.task.references?.length)assert.ok(turn.task.references.every(ref=>ref.version===data.artifacts.find(a=>a.id===ref.artifactId)?.version))
}
assert.equal(turns.find(turn=>turn.task.development?.stage==='design')?.contents.find(content=>content.kind==='artifact')?.kind,'artifact')
const final=turns.at(-1)!.task
assert.equal(developmentArtifact(data,final)?.id,app[2].id,'handoff documents do not replace the app continuation source')
const shared=data.shares.find(share=>share.id==='example-project-share')!
assert.deepEqual(shared.artifact,app[0])
assert.equal(readPortableArtifact(JSON.stringify(shared.artifact))?.development?.familyRelease,1)
assert.equal(readPortableArtifact(JSON.stringify({...shared.artifact,development:{...shared.artifact.development,familyRelease:9}})),undefined)
await assert.rejects(()=>model.develop('example-project-23',{stage:'build'},'artifact-example-project-23'),{message:text('devDecisionExpired')})
const chosen=turns.find(turn=>turn.task.id==='example-project-11')!.contents.find(content=>content.kind==='artifact')
assert.ok(chosen?.kind==='artifact'&&!chosen.current&&chosen.decision?.includes('温暖'))
const before=structuredClone(data)
for(const [i,artifact] of app.entries()){
 const dev=artifact.development!
 let game=developmentViewState(dev).app
 game=advanceFamilyGame(dev,game,'guessed');game=advanceFamilyGame(dev,game,'guessed')
 assert.equal(game.history.length,i===0?1:2,'initial defect remains reproducible; fixed releases accumulate')
 const initial=developmentViewState(dev).app
 assert.equal(advanceFamilyGame(dev,initial,'skipped')===initial,i!==2,'skip only belongs to second product release')
}
const dev=app[2].development!
let game=developmentViewState(dev).app
game=advanceFamilyGame(dev,game,'guessed');game=advanceFamilyGame(dev,game,'skipped')
assert.deepEqual(familyRoundEntries(dev,game).map(entry=>entry.outcome),['guessed','skipped'])
assert.equal(game.history.length,1,'a skipped question is never counted as guessed')
assert.equal(isDevelopmentTurn({...dev,familyRelease:4}),false)
assert.deepEqual(data,before,'playing previews cannot mutate fixed output or shares')
const question=await model.followup(final.id,'这次交付有哪些限制？')
assert.equal(model.getSnapshot().tasks.find(task=>task.id===question)?.chatOnly,true)
// Settle the mock question, then continue against the application rather than a report.
const later=new DemoModel(storage,()=>now+20000,false)
later.advance()
const revision=await later.followup(question,'继续开发，优化首页')
assert.equal(later.getSnapshot().tasks.find(task=>task.id===revision)?.previousArtifactId,app[2].id)
assert.equal(later.getSnapshot().tasks.find(task=>task.id===revision)?.development?.familyRelease,3)
assert.deepEqual(later.getSnapshot().shares.find(share=>share.id===shared.id),shared)
later.dispose();model.dispose()
// Frozen v2 fixtures gain the current catalog without rewriting existing project data.
const old:Snapshot=seed()
appendLegacyShowcases(old,now)
old.tasks=old.tasks.filter(task=>conversationScope(old,task.id)!=='example-project')
old.artifacts=old.artifacts.filter(artifact=>!artifacts.some(item=>item.id===artifact.id))
old.conversations=old.conversations.filter(conversation=>conversation.id!=='example-project')
old.conversationWork=old.conversationWork.filter(work=>work.rootTaskId!=='example-project')
old.feedback=old.feedback.filter(feedback=>feedback.id!=='example-project-13-annotation')
old.shares=old.shares.filter(share=>share.id!=='example-project-share')
old.showcaseInitialized=true
old.showcaseCatalogVersion=2
old.tasks.find(task=>task.id==='example-family')!.answer='用户已编辑，保留此内容'
storage.setItem(STORAGE_KEY,JSON.stringify(old))
const upgraded=new DemoModel(storage,()=>now,false),after=upgraded.getSnapshot()
assert.equal(conversationList(after).length,6)
for(const key of ['tasks','artifacts','shares','conversations','conversationWork'] as const)for(const record of old[key])assert.ok(after[key].some(item=>JSON.stringify(item)===JSON.stringify(record)))
assert.ok(conversationList(after).some(item=>item.id==='example-project'))
const roundtrip=new DemoModel(storage,()=>now,false)
assert.deepEqual(roundtrip.getSnapshot(),after)
roundtrip.dispose();upgraded.dispose()
for(const mutate of [
 (value:Snapshot)=>{value.tasks.find(task=>task.id==='example-project')!.milestone={title:'x',summary:'x',plan:{revision:0,summary:'bad',items:[]}}},
 (value:Snapshot)=>{value.tasks.find(task=>task.id==='example-project')!.dependsOn=['example-business-review']},
 (value:Snapshot)=>{value.tasks.find(task=>task.id==='example-project-5')!.dependsOn=['example-project-6'];value.tasks.find(task=>task.id==='example-project-6')!.dependsOn=['example-project-5']},
 (value:Snapshot)=>{value.tasks.find(task=>task.id==='example-project')!.initiator={id:'x',name:'x',kind:'invalid' as 'bot'}},
]){const bad=structuredClone(before);mutate(bad);storage.setItem(STORAGE_KEY,JSON.stringify(bad));assert.throws(()=>new DemoModel(storage,()=>now,false),{message:text('schemaError')})}
const empty=seed();empty.tasks=[];empty.artifacts=[];empty.conversations=[];empty.messages=[];empty.conversationWork=[];empty.showcaseInitialized=true;empty.showcaseCatalogVersion=2
storage.setItem(STORAGE_KEY,JSON.stringify(empty))
const emptyReload=new DemoModel(storage,()=>now,false)
assert.equal(emptyReload.getSnapshot().tasks.length,0);emptyReload.dispose()
console.log('PASS complete project: 32 turns, 8 chapters, Bot handoffs, dependencies, independent version families, reproducible defect/fix, skip/review, immutable share, continuation and additive v2 upgrade')
