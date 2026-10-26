import assert from 'node:assert/strict'
import {DemoModel,pendingTasks,STORAGE_KEY,type Snapshot} from '../packages/demo/model'
import {conversationEntries,presentConversation,timelineSummaries,conversationChapters,taskActivity} from '../packages/demo/conversation/presentation'
import {addStoredAttachment,addArtifactSource,continueFromHistory,emptyComposer,forkComposer} from '../packages/demo/browser/composers'
import {contentDiff,diffRows} from '../packages/demo/artifacts/content'
import {artifactSources,conversationFileOrigin} from '../packages/demo/conversation/queries'
import {resolveReferences} from '../packages/demo/conversation/context'
import {turnNavigationLabel} from '../packages/demo/turn-navigation'
const values=new Map<string,string>(),storage={getItem:(key:string)=>values.get(key)??null,setItem:(key:string,value:string)=>{values.set(key,value)}}
const model=new DemoModel(storage,()=>100000,false)
const data=model.getSnapshot(),project=presentConversation(data,'example-project-32'),release=presentConversation(data,'example-release-project-19')
assert.equal(project.turns.length,32)
assert.ok(project.turns.filter(turn=>turn.contents.some(item=>item.kind==='activity')).length<32)
const simple=project.turns[1].task
assert.equal(taskActivity(simple).visible,false)
assert.equal(taskActivity({...simple,status:'running'}).visible,false,'simple chat streams without a work disclosure')
assert.equal(taskActivity({...simple,status:'failed'}).visible,true)
const navigation=timelineSummaries(release.timeline),tasks=navigation.filter(item=>item.kind==='turn')
assert.equal(navigation.length,21)
assert.deepEqual(tasks.map(item=>item.number),tasks.map((_,index)=>index+1))
assert.equal(navigation.filter(item=>item.kind==='message').length,2)
assert.ok(navigation.filter(item=>item.kind!=='turn').every(item=>!turnNavigationLabel(item).includes('第 ')))
assert.ok(timelineSummaries(presentConversation(data,'example-business-review-18').timeline).every(item=>!item.response.includes('```')&&!item.response.includes('\n')))
const chapters=conversationChapters(release.timeline)
assert.equal(chapters.length,4)
assert.equal(chapters.flatMap(chapter=>chapter.items).length,21)
assert.ok(chapters.some(chapter=>chapter.items.some(item=>item.kind==='李明')))
assert.ok(project.turns.find(turn=>turn.task.id==='example-project-6')!.contributions.some(item=>item.id==='example-project-7'))
assert.ok(project.turns.filter(turn=>!turn.task.delegations?.length).every(turn=>!turn.contributions.length),'ordinary dependency consumers are not delegation result groups')
const failures=pendingTasks(data).filter(task=>task.status==='failed')
assert.deepEqual(failures.map(task=>task.id),['example-login-project-17'])
assert.equal(presentConversation(data,'example-login-project-17').turns.find(turn=>turn.task.id==='example-login-project-14')!.recovery?.id,'example-login-project-17')
const independent:Snapshot={...data,tasks:data.tasks.map(task=>task.id==='example-login-project-17'?{...task,recoveryOf:undefined}:task)}
assert.equal(pendingTasks(independent).filter(task=>task.status==='failed').length,2,'unlinked failures remain independent')
const old=structuredClone(data);old.showcaseCatalogVersion=4;delete old.tasks.find(task=>task.id==='example-login-project-17')!.recoveryOf
storage.setItem(STORAGE_KEY,JSON.stringify(old));const upgraded=new DemoModel(storage,()=>100001,false)
assert.equal(upgraded.getSnapshot().tasks.find(task=>task.id==='example-login-project-17')!.recoveryOf,'example-login-project-14')
assert.deepEqual(upgraded.getSnapshot().artifacts,data.artifacts,'migration preserves fixed revisions')
const editedOld=structuredClone(old);editedOld.tasks.find(task=>task.id==='example-login-project-17')!.prompt+='（用户修改）'
storage.setItem(STORAGE_KEY,JSON.stringify(editedOld));const retained=new DemoModel(storage,()=>100002,false)
assert.equal(retained.getSnapshot().tasks.find(task=>task.id==='example-login-project-17')!.recoveryOf,undefined)
retained.dispose()
const invalid=structuredClone(data);invalid.tasks.find(task=>task.id==='example-login-project-17')!.recoveryOf='example-project'
storage.setItem(STORAGE_KEY,JSON.stringify(invalid));assert.throws(()=>new DemoModel(storage,()=>100002,false),/格式/)
const history=project.turns.find(turn=>(turn.task.attachments??[]).length)!.task
const draft=continueFromHistory({...emptyComposer(),draft:'尚未发送的意见'},history)
assert.ok(draft.draft.startsWith('尚未发送的意见'))
assert.ok(draft.draft.includes(history.prompt))
assert.deepEqual(draft.attachments,history.attachments)
const sourced=project.turns.find(turn=>(turn.task.references??[]).length)!.task
const sourceScope=sourced.references![0].conversationId
assert.deepEqual(continueFromHistory(emptyComposer(),sourced,sourceScope).references,sourced.references!.map(reference=>({...reference,request:undefined})))
const currentReference={...sourced.references![0],request:'保留我尚未发送的逐处修改'}
assert.deepEqual(continueFromHistory({...emptyComposer(),references:[currentReference]},sourced,sourceScope).references?.find(reference=>reference.id===currentReference.id),currentReference,'history reuse preserves an existing reference request')
const imported=data.artifacts.find(artifact=>artifact.id===sourced.references![0].artifactId)!
const foreignDraft=addArtifactSource({...emptyComposer(),draft:'基于摘要给出建议'},imported,sourceScope,'new')
assert.equal(foreignDraft.references?.length??0,0)
assert.ok(foreignDraft.attachments[0].excerpt?.includes(imported.title)&&foreignDraft.attachments[0].name.includes('v'+imported.version))
assert.equal(addArtifactSource(foreignDraft,imported,sourceScope,'new').attachments.length,1,'repeated imports retain one frozen excerpt')
assert.equal(addArtifactSource(emptyComposer(),imported,sourceScope,sourceScope).references?.[0].artifactId,imported.id,'same-scope sources keep fixed references')
assert.equal(continueFromHistory(emptyComposer(),sourced,'new').references?.length??0,0)
assert.ok(continueFromHistory(emptyComposer(),sourced,'new').draft.includes(sourced.references![0].summary))
const forked=forkComposer([{task:sourced,response:'接着讨论这个来源'}])
assert.equal(forked.references?.length??0,0,'a new conversation never carries executable references from its origin')
assert.equal(forked.draft,'','inherited history does not consume the instruction budget')
assert.equal(forked.branch?.taskId,sourced.id)
assert.deepEqual(forked.branch?.turns,[{taskId:sourced.id,attempt:sourced.attempt}])
const importValues=new Map<string,string>(),importModel=new DemoModel({getItem:key=>importValues.get(key)??null,setItem:(key,value)=>{importValues.set(key,value)}},()=>100003,false)
await importModel.converse(undefined,foreignDraft.draft,'developer','workstation',foreignDraft.attachments,undefined,foreignDraft.references)
await importModel.converse('task-demo',foreignDraft.draft,'developer','workstation',foreignDraft.attachments,undefined,foreignDraft.references)
await importModel.converse(undefined,'基于继承来源继续分析','developer','workstation',forked.attachments,forked.connectorIds,forked.references)
importModel.dispose()
assert.throws(()=>continueFromHistory({...emptyComposer(),draft:'a'.repeat(1999)},history))
const before=Array.from({length:100},(_,i)=>'line '+i).join('\n'),after=before.replace('line 50','modified 50'),diff=contentDiff(before,after)
const rows=diffRows(diff.lines),changes=rows.filter(row=>row.kind==='line'&&row.line.kind!=='same')
assert.equal(changes.length,2)
assert.ok(rows.some(row=>row.kind==='gap'&&row.count>30))
assert.equal(diffRows(diff.lines,true).length,diff.lines.length)
assert.equal(changes.find(row=>row.kind==='line'&&row.line.kind==='remove')?.kind,'line')
assert.equal(diffRows(contentDiff('unchanged','unchanged').lines).length,1)
// Presentation folding must preserve chronology, human messages and stable target anchors.
const entries=conversationEntries(project.timeline),groups=entries.filter(item=>item.kind==='group')
assert.ok(groups.length>0)
assert.deepEqual(entries.flatMap(item=>item.kind==='group'?item.members.map(member=>member.id):[item.id]),project.timeline.map(item=>item.id))
assert.ok(groups.every(group=>group.members.every(member=>member.turn.task.initiator?.kind==='bot')))
const releaseEntries=conversationEntries(release.timeline)
assert.equal(releaseEntries.filter(item=>item.kind==='message').length,2,'human messages are never folded into a Bot group')
const owner=project.timeline.find(item=>item.id==='example-project-6')!,member=project.timeline.find(item=>item.id==='example-project-7')!
assert.equal(owner.kind,'turn');assert.equal(member.kind,'turn')
if(owner.kind==='turn'&&member.kind==='turn'){
 const unrelated={...member,turn:{...member.turn,task:{...member.turn.task,dependsOn:['unrelated']}}}
 assert.ok(!conversationEntries([owner,unrelated]).some(item=>item.kind==='group'),'a Bot identity alone does not establish a delegation')
 const unassigned={...member,turn:{...member.turn,task:{...member.turn.task,botId:'not-delegated'}}}
 assert.ok(!conversationEntries([owner,unassigned]).some(item=>item.kind==='group'),'dependencies do not assign an undelegated Bot')
 const actionable={...member,turn:{...member.turn,contents:[{...member.turn.contents.find(content=>content.kind==='artifact')!,kind:'artifact' as const,current:true,artifact:{...data.artifacts[0],development:{...data.artifacts.find(artifact=>artifact.development?.stage==='design')!.development!}}}]}}
 assert.ok(conversationEntries([owner,actionable,project.timeline.at(-1)!]).some(item=>item.kind==='group'&&item.expanded),'pending design choices remain visible')
 const waitingReview={...actionable,turn:{...actionable.turn,contents:actionable.turn.contents.map(content=>({...content,artifact:{...content.artifact,development:undefined,reviewRequired:true,approved:false}}))}}
 assert.ok(conversationEntries([owner,waitingReview,project.timeline.at(-1)!]).some(item=>item.kind==='group'&&item.expanded),'pending reviews remain visible')
 const failed={...member,turn:{...member.turn,busy:false,task:{...member.turn.task,status:'failed' as const}}}
 assert.ok(conversationEntries([owner,failed,project.timeline.at(-1)!]).some(item=>item.kind==='group'&&item.expanded),'failures stay expanded even in historical groups')
 assert.ok(conversationEntries([owner,member]).some(item=>item.kind==='group'&&!item.expanded),'settled contributions remain compact even at the end of a conversation')
}
const handoff=data.artifacts.find(item=>item.id==='artifact-example-project-29')!
const sources=artifactSources(data,handoff)
assert.equal(sources.length,5)
assert.equal(artifactSources({...data,tasks:data.tasks.map(task=>task.id===handoff.taskId?{...task,references:[]}:task)},handoff).length,5,'the fixed delivery snapshot owns its sources')
assert.equal(artifactSources(data,{...handoff,references:undefined}).length,5,'legacy deliveries can read generating-task sources')
resolveReferences(data,'example-project',sources)
assert.deepEqual(artifactSources(data,{...handoff,taskId:'missing'}),[],'never infer links from prose or titles')
assert.equal(artifactSources({...data,artifacts:data.artifacts.filter(item=>item.id!==sources[0].artifactId)},handoff).length,4,'unavailable sources do not create dead links')
const reusedFile=addStoredAttachment({...emptyComposer(),draft:'保留输入',references:[currentReference]},history.attachments![0])
assert.equal(reusedFile.draft,'保留输入');assert.deepEqual(reusedFile.references,[currentReference])
assert.equal(addStoredAttachment(reusedFile,history.attachments![0]).attachments.length,1)
assert.equal(conversationFileOrigin(data,'example-project-32',history.attachments![0].id),history.id)
assert.equal(conversationFileOrigin(data,'example-project-32','missing'),undefined)
const full={...emptyComposer(),attachments:Array.from({length:5},(_,i)=>({...history.attachments![0],id:'file-'+i}))}
assert.throws(()=>addStoredAttachment(full,history.attachments![0]),'reusing old files cannot bypass the upload limit')
model.dispose();upgraded.dispose()
console.log('PASS long conversation: meaningful activity, stable human rounds, classified contributions, actionable recovery, safe history reuse, bounded diffs and additive migration')
