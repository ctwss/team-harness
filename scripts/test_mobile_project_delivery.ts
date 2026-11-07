import assert from 'node:assert/strict'
import {DemoModel,STORAGE_KEY,readPortableArtifact,serializePortableArtifact,type StoragePort} from '../packages/demo/model'
import {projectDeliveryView,projectPlatform,projectPublishedUrl,validLocalProjects,validProjectDeliveries} from '../packages/demo/conversation/project-delivery'
import {presentConversation} from '../packages/demo/conversation/presentation'
import {inviteProblem,webPublishView} from '../packages/demo/conversation/web-publish'
import {projectQrDisplaySize} from '../packages/demo/browser/project-qr'

const values=new Map<string,string>(),storage:StoragePort={getItem:key=>values.get(key)??null,setItem:(key,value)=>{values.set(key,value)}}
const model=new DemoModel(storage,()=>100000,false),scope='example-manus-long-expense-5'
const versions=model.getSnapshot().artifacts.filter(item=>item.development?.expenseRelease).sort((a,b)=>a.version-b.version),older=versions[1],latest=versions[2]
assert.equal(versions.length,3)
const withThumbnail={...older,projectThumbnail:'data:image/png;base64,'+'A'.repeat(30000)},portable=serializePortableArtifact(withThumbnail)
assert.ok(!('projectThumbnail' in JSON.parse(portable))&&readPortableArtifact(portable)?.id===older.id&&withThumbnail.projectThumbnail.length>16000,'portable links omit local screenshots without mutating the original artifact')
let view=projectDeliveryView(model.getSnapshot(),older)!
assert.equal(view.active.id,latest.id);assert.equal(view.published,undefined);assert.equal(view.readOnly,false);assert.equal(view.projectName,undefined,'an unlinked project has no invented project name');assert.equal(validLocalProjects(model.getSnapshot().projects),true)
const historical=projectDeliveryView(model.getSnapshot(),older,'example-manus-long-expense-4')!
assert.equal(historical.active.id,older.id);assert.equal(historical.canManage,false,'an earlier visible history cannot change a later project head')
const historicalCard=presentConversation(model.getSnapshot(),'example-manus-long-expense-4').turns.flatMap(turn=>turn.contents).find(item=>item.kind==='artifact'&&item.artifact.id===older.id)
assert.ok(historicalCard?.kind==='artifact'&&historicalCard.projectDelivery?.activeReference.artifactId===older.id&&!historicalCard.projectDelivery.canManage,'historical cards follow only versions visible to that view')
let card=presentConversation(model.getSnapshot(),scope).turns.flatMap(turn=>turn.contents).find(item=>item.kind==='artifact'&&item.artifact.id===older.id)
assert.ok(card?.kind==='artifact'&&card.projectDelivery?.activeReference.artifactId===latest.id,'a historical card opens the current project preview')
await assert.rejects(model.updateProjectDelivery(older.id,{kind:'publish',expectedActiveArtifactId:latest.id,visibility:'link'}))
await assert.rejects(model.updateProjectDelivery(older.id,{kind:'rollback',expectedActiveArtifactId:older.id}))
await assert.rejects(model.updateProjectDelivery(older.id,{kind:'set-auto-publish',expectedActiveArtifactId:latest.id,enabled:true}),'historical versions cannot change publication settings')
await model.updateProjectDelivery(latest.id,{kind:'set-auto-publish',expectedActiveArtifactId:latest.id,enabled:true})
assert.equal(projectDeliveryView(model.getSnapshot(),latest)?.autoPublish,true)
await model.updateProjectDelivery(latest.id,{kind:'add-invite',expectedActiveArtifactId:latest.id,email:' Person@Example.invalid '})
assert.deepEqual(projectDeliveryView(model.getSnapshot(),latest)?.invitedEmails,['person@example.invalid']);assert.equal(projectDeliveryView(model.getSnapshot(),latest)?.inviteMeta['person@example.invalid']?.status,'pending','a new simulated invite starts pending')
await assert.rejects(model.updateProjectDelivery(latest.id,{kind:'add-invite',expectedActiveArtifactId:latest.id,email:'PERSON@example.invalid'}),'duplicate simulated members are rejected case insensitively')
await assert.rejects(model.updateProjectDelivery(latest.id,{kind:'add-invite',expectedActiveArtifactId:latest.id,email:'not-an-email'}))
await assert.rejects(model.updateProjectDelivery(older.id,{kind:'remove-invite',expectedActiveArtifactId:latest.id,email:'person@example.invalid'}),'an old version cannot alter members')
await model.updateProjectDelivery(latest.id,{kind:'remove-invite',expectedActiveArtifactId:latest.id,email:'person@example.invalid'})
assert.deepEqual(projectDeliveryView(model.getSnapshot(),latest)?.invitedEmails,[])
await model.updateProjectDelivery(latest.id,{kind:'add-invite',expectedActiveArtifactId:latest.id,email:'person@example.invalid'})
await model.updateProjectDelivery(latest.id,{kind:'add-to-project',expectedActiveArtifactId:latest.id,projectId:'project-expense',projectName:'报销助手'})
assert.equal(projectDeliveryView(model.getSnapshot(),latest)?.projectName,'报销助手','a website can be added to a local project')
assert.equal(model.getSnapshot().projects?.find(project=>project.id==='project-expense')?.websiteFamilyId,view.familyId,'the project records its linked website family')
await assert.rejects(model.updateProjectDelivery(latest.id,{kind:'add-to-project',expectedActiveArtifactId:latest.id,projectId:'',projectName:'Missing'}),'a blank project id cannot be attached')
await model.updateProjectDelivery(latest.id,{kind:'add-to-project',expectedActiveArtifactId:latest.id,projectId:'project-starlight',projectName:'Starlight 官网'})
assert.equal(projectDeliveryView(model.getSnapshot(),latest)?.projectName,'Starlight 官网')
assert.equal(model.getSnapshot().projects?.find(project=>project.id==='project-starlight')?.websiteFamilyId,view.familyId,'replacing a linked project moves the website link')
assert.equal(model.getSnapshot().projects?.find(project=>project.id==='project-expense')?.websiteFamilyId,undefined,'the previous project link is cleared without deleting the project')
const autoCard=presentConversation(model.getSnapshot(),scope).turns.flatMap(turn=>turn.contents).find(item=>item.kind==='artifact'&&item.artifact.id===latest.id)
assert.ok(autoCard?.kind==='artifact'&&autoCard.projectDelivery&&webPublishView(autoCard.projectDelivery,'private').status==='unpublished'&&autoCard.projectDelivery.autoPublish,'the panel consumes the recorded setting')
if(autoCard?.kind==='artifact'&&autoCard.projectDelivery){
 const project={...autoCard.projectDelivery,publishedId:older.id,visibility:'private' as const}
 assert.equal(webPublishView(project,'private').status,'changed')
 assert.equal(webPublishView({...project,publishedId:project.activeId},'private').canPublish,false,'unchanged published state does not offer a redundant publish')
 assert.equal(webPublishView({...project,publishedId:project.activeId},'public').canPublish,true,'a scope change remains actionable')
 // A published link behind the current version is reported and stays syncable.
 const stale=webPublishView(project,'private')
 assert.equal(stale.outdated,true,'a stale published version is reported')
 assert.equal(stale.seoRecorded,false,'an invited-only publication records no public SEO')
 assert.equal(webPublishView({...project,visibility:'public'},'public').outdated,true,'the drift is scope independent')
 const current=webPublishView({...project,publishedId:project.activeId},'private')
 assert.equal(current.outdated,false,'a matching publication is not stale')
 assert.equal(webPublishView({...project,publishedId:project.activeId,visibility:'public'},'private').confirmPrivate,true,'leaving a public publication asks for confirmation')
 assert.equal(webPublishView({...project,publishedId:project.activeId,visibility:'private'},'private').confirmPrivate,false,'an already invited-only publication needs no confirmation')
 assert.equal(webPublishView({...project,publishedId:undefined},'private').confirmPrivate,false,'an unpublished project cannot confirm a scope change')
 assert.equal(webPublishView({...project,publishedId:project.activeId,visibility:'public'},'public').seoRecorded,true,'a public publication records the SEO state')
 assert.equal(inviteProblem(project,''),'format');assert.equal(inviteProblem(project,'not-an-email'),'format')
 assert.equal(inviteProblem(project,'Person@Example.invalid'),'duplicate','an existing member is rejected before it reaches the record')
 assert.equal(inviteProblem(project,'other@example.invalid'),undefined)
}
await model.updateProjectDelivery(latest.id,{kind:'publish',expectedActiveArtifactId:latest.id,visibility:'private'})
view=projectDeliveryView(model.getSnapshot(),latest)!
assert.equal(view.published?.id,latest.id);assert.equal(view.visibility,'private')
const reloaded=new DemoModel(storage,()=>100001,false,false)
assert.equal(projectDeliveryView(reloaded.getSnapshot(),older)?.published?.id,latest.id)
assert.equal(projectDeliveryView(reloaded.getSnapshot(),older)?.autoPublish,true,'automatic publication preference survives reload without publishing another version')
assert.deepEqual(projectDeliveryView(reloaded.getSnapshot(),older)?.invitedEmails,['person@example.invalid'],'simulated members survive reload');assert.equal(projectDeliveryView(reloaded.getSnapshot(),older)?.projectName,'Starlight 官网','the local project link survives reload')
await reloaded.updateProjectDelivery(older.id,{kind:'rollback',expectedActiveArtifactId:latest.id})
view=projectDeliveryView(reloaded.getSnapshot(),older)!
assert.equal(view.active.id,older.id);assert.equal(view.published?.id,latest.id,'rollback does not silently change publication')
await assert.rejects(reloaded.updateProjectDelivery(latest.id,{kind:'publish',expectedActiveArtifactId:latest.id,visibility:'link'}),'stale controls cannot publish a different version')
await reloaded.updateProjectDelivery(older.id,{kind:'publish',expectedActiveArtifactId:older.id,visibility:'link'})
const state=reloaded.getSnapshot(),after=projectDeliveryView(state,older)!
assert.equal(after.published?.id,older.id);assert.equal(after.visibility,'link')
const recordedUrl=structuredClone(state);recordedUrl.projectDeliveries![0].publishedUrl='https://example.invalid/项目?q=测试'
assert.equal(validProjectDeliveries(recordedUrl),true);assert.equal(projectDeliveryView(recordedUrl,older)?.publishedUrl,'https://example.invalid/%E9%A1%B9%E7%9B%AE?q=%E6%B5%8B%E8%AF%95','a recorded URL is normalized for local encoding')
const privateUrl=structuredClone(recordedUrl);privateUrl.projectDeliveries![0].visibility='private'
assert.equal(projectDeliveryView(privateUrl,older)?.publishedUrl,undefined,'private project records do not expose a shareable URL')
const laterUrl=structuredClone(recordedUrl);laterUrl.projectDeliveries![0].publishedArtifactId=latest.id
assert.equal(projectDeliveryView(laterUrl,older,'example-manus-long-expense-4')?.publishedUrl,undefined,'earlier history cannot see a later recorded publication URL')
const withoutPublished=structuredClone(recordedUrl);delete withoutPublished.projectDeliveries![0].publishedArtifactId;delete withoutPublished.projectDeliveries![0].visibility
assert.equal(validProjectDeliveries(withoutPublished),false,'an address cannot be attached to an unpublished project')
for(const url of ['javascript:alert(1)','https://user:password@example.invalid/','https://example.invalid/'+('a'.repeat(2049)),'https://example.invalid/'+('汉'.repeat(500))])assert.equal(projectPublishedUrl(url),undefined,'unsafe or oversized project addresses are rejected')
assert.equal(projectQrDisplaySize(29,320),148);assert.equal(projectQrDisplaySize(89,320),194)
assert.equal(projectQrDisplaySize(165,320),undefined,'a dense QR is not displayed too small to scan')
assert.equal(projectQrDisplaySize(165,1440),346,'a wider screen can display the same dense QR at two pixels per module')
assert.equal(projectQrDisplaySize(89,320,250),undefined,'a short viewport also prevents displaying a dense QR too small')
card=presentConversation(state,scope).turns.flatMap(turn=>turn.contents).find(item=>item.kind==='artifact'&&item.artifact.id===latest.id)
assert.ok(card?.kind==='artifact'&&card.projectDelivery?.activeReference.artifactId===older.id,'all cards follow the same local active version')
const next=structuredClone(state),future={...structuredClone(latest),id:'new-mobile-version',version:latest.version+1,previousArtifactId:latest.id}
next.artifacts.push(future)
assert.equal(projectDeliveryView(next,older)?.active.id,future.id,'a newly delivered version supersedes a prior rollback')
assert.equal(projectDeliveryView(next,older)?.published?.id,older.id,'a new delivery does not fabricate a publication')
const ambiguous=structuredClone(next);ambiguous.artifacts.push({...future,id:'parallel-mobile-version'})
assert.equal(projectDeliveryView(ambiguous,older),undefined,'parallel heads with the same version must not guess the active project')
const invalid=structuredClone(state);invalid.projectDeliveries![0].activeArtifactId='unknown'
assert.equal(validProjectDeliveries(invalid),false)
assert.throws(()=>new DemoModel({getItem:()=>JSON.stringify(invalid),setItem:()=>{}},()=>100002,false,false))
const invalidSetting=structuredClone(state);Reflect.set(invalidSetting.projectDeliveries![0],'autoPublish','yes')
assert.equal(validProjectDeliveries(invalidSetting),false,'persisted settings must be typed')
const invalidInvites=structuredClone(state);invalidInvites.projectDeliveries![0].invitedEmails=['person@example.invalid','person@example.invalid']
assert.equal(validProjectDeliveries(invalidInvites),false,'duplicate persisted simulated members are rejected')
const failed=structuredClone(state);failed.projectDeliveries![0].publishError='模拟构建失败'
const failedModel=new DemoModel({getItem:()=>JSON.stringify(failed),setItem:()=>{}},()=>100002,false,false)
const failedCard=presentConversation(failedModel.getSnapshot(),scope).turns.flatMap(turn=>turn.contents).find(item=>item.kind==='artifact'&&item.artifact.id===older.id)
assert.ok(failedCard?.kind==='artifact'&&failedCard.projectDelivery&&webPublishView(failedCard.projectDelivery,'link').fixPrompt?.includes('模拟构建失败'),'only recorded errors are passed to a repair draft')
await failedModel.updateProjectDelivery(older.id,{kind:'publish',expectedActiveArtifactId:older.id,visibility:'link'})
assert.equal(projectDeliveryView(failedModel.getSnapshot(),older)?.publishError,undefined,'a simulated retry clears the recorded error')
const unsafeThumbnail=structuredClone(state);unsafeThumbnail.artifacts.find(item=>item.id===older.id)!.projectThumbnail='https://example.com/screenshot.png'
assert.throws(()=>new DemoModel({getItem:()=>JSON.stringify(unsafeThumbnail),setItem:()=>{}},()=>100002,false,false),'recorded project thumbnails cannot trigger remote requests')
const readonly=structuredClone(state);readonly.projectDeliveries![0].readOnly=true
const readOnlyModel=new DemoModel({getItem:()=>JSON.stringify(readonly),setItem:()=>{}},()=>100002,false,false)
assert.equal(projectDeliveryView(readOnlyModel.getSnapshot(),older)?.readOnly,true)
await assert.rejects(readOnlyModel.updateProjectDelivery(latest.id,{kind:'rollback',expectedActiveArtifactId:older.id}))
await assert.rejects(readOnlyModel.updateProjectDelivery(older.id,{kind:'set-auto-publish',expectedActiveArtifactId:older.id,enabled:false}))
await assert.rejects(readOnlyModel.updateProjectDelivery(older.id,{kind:'add-invite',expectedActiveArtifactId:older.id,email:'other@example.invalid'}))
for(const platform of ['web','game'] as const){
 const copy=structuredClone(state)
 for(const artifact of copy.artifacts.filter(item=>item.development?.expenseRelease))artifact.development={stage:'build',name:'本地项目',direction:'clear',changes:{},...(platform==='web'?{focusRelease:1 as const}:{projectPlatform:'game' as const})}
 const entry=copy.artifacts.find(item=>item.id===older.id)!
 assert.equal(projectPlatform(entry),platform)
 assert.equal(projectDeliveryView(copy,entry)?.platform,platform)
 assert.equal(projectDeliveryView(copy,entry)?.published?.id,older.id,'web and game reuse the same version authority')
 assert.equal(validProjectDeliveries(copy),true)
}
for(const instance of [model,reloaded,readOnlyModel,failedModel])instance.dispose()
console.log('PASS project delivery: version and publication state, web and game dispatch, stale controls and read-only isolation')
