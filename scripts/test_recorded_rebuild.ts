import assert from 'node:assert/strict'
import {DemoModel,STORAGE_KEY,type StoragePort} from '../packages/demo/model'
import {conversationScope} from '../packages/demo/collaboration'
import {retainedComposerScopes,desktopComposerKey,mobileComposerKey} from '../packages/demo/browser/showcase-drafts'
import {recordedLongCatalog,showcaseCatalog,showcaseRoot} from '../packages/demo/showcase-catalog'
import {manusReferenceTasks} from '../packages/demo/mock/manus-reference-tasks'
import {conversationTasks} from '../packages/demo/conversation/queries'
import {forkComposer} from '../packages/demo/browser/composers'
import {presentConversation} from '../packages/demo/conversation/presentation'
import {timelineTimeDividers} from '../packages/demo/conversation/timeline-time'
import {recordedPromptTime} from '../packages/demo/mock/recorded-long-metadata'
import {conversationList,recentConversations} from '../packages/demo/workspace-navigation'

function memory():StoragePort {const values=new Map<string,string>();return {getItem:key=>values.get(key)??null,setItem:(key,value)=>{values.set(key,value)}}}
const now=1800000000000,storage=memory(),model=new DemoModel(storage,()=>now,false)
const user=await model.create('111')
const sample=await model.create(manusReferenceTasks[0].prompt)
await model.openRecordedLongHistory('manus-long-family')
const beforeUser=structuredClone(model.getSnapshot().tasks.find(task=>task.id===user))
const result=await model.rebuildRecordedHistories(retainedComposerScopes(storage,undefined,model.getSnapshot().tasks.map(task=>task.id)))
const after=model.getSnapshot()
for(const entry of showcaseCatalog)assert.ok(result.removed.includes(showcaseRoot(entry.key)))
assert.ok(result.removed.includes(sample));assert.ok(result.removed.includes('example-manus-long-family'))
assert.ok(!after.fileShares?.some(record=>record.taskId.startsWith('example-knowledge-project')),'removed fixture file policies do not leave orphan records')
assert.ok(!after.fileFavorites?.some(record=>record.taskId.startsWith('example-knowledge-project')),'removed fixture favorites do not leave orphan records')
assert.ok(!after.fileHistories?.some(record=>record.taskId.startsWith('example-knowledge-project')),'removed fixture file histories do not leave orphan records')
assert.equal(result.created,5);assert.deepEqual(result.retained,[])
assert.deepEqual(after.tasks.find(task=>task.id===user),beforeUser,'ordinary user tasks survive')
for(const [entry,count] of recordedLongCatalog.map((entry,index)=>[entry,[4,4,3,3,4][index]] as const)){
 const root=showcaseRoot(entry.key)
 assert.equal(after.conversations.find(conversation=>conversation.id===root)?.title,entry.title)
 assert.equal(after.tasks.filter(task=>conversationScope(after,task.id)===root).length,count)
 const first=after.tasks.find(task=>task.id===root)!
 assert.equal(first.recordedPromptAt,recordedPromptTime(first),'the source time is attached only to the matching recorded prompt')
 assert.ok(first.recordedPromptAt)
}
assert.equal(after.tasks.find(task=>task.id==='example-manus-long-family-3')?.status,'failed')
assert.equal(after.tasks.find(task=>task.id==='example-manus-long-family-4')?.recoveryOf,'example-manus-long-family-3')
assert.ok(after.tasks.find(task=>task.id==='example-manus-long-knowledge')?.answer?.includes('先不急着比较产品'))
assert.deepEqual(recentConversations(conversationList(after)).filter(item=>item.id.startsWith('example-manus-long-')).map(item=>item.id),['example-manus-long-family','example-manus-long-business','example-manus-long-login','example-manus-long-release','example-manus-long-knowledge'],'unmodified recorded tasks follow the observed Manus task order')
const knowledge=presentConversation(after,'example-manus-long-knowledge')
assert.equal(timelineTimeDividers(knowledge.timeline,Date.UTC(2026,9,30,7))['example-manus-long-knowledge'],Date.UTC(2026,9,30,4,42),'historical divider uses the observed source time, not the simulated import clock')
const reloaded=new DemoModel(storage,()=>now,false)
assert.deepEqual(reloaded.getSnapshot(),after,'reload does not reintroduce old examples')
const older=structuredClone(after)
for(const task of older.tasks)delete task.recordedPromptAt
storage.setItem(STORAGE_KEY,JSON.stringify(older))
const upgraded=new DemoModel(storage,()=>now,false)
assert.equal(upgraded.getSnapshot().tasks.find(task=>task.id==='example-manus-long-knowledge')?.recordedPromptAt,Date.UTC(2026,9,30,4,42),'existing replays acquire source time without changing their simulated execution timestamps')
assert.equal(upgraded.getSnapshot().tasks.find(task=>task.id==='example-manus-long-knowledge')?.started,older.tasks.find(task=>task.id==='example-manus-long-knowledge')?.started)
upgraded.dispose()
await reloaded.rebuildRecordedHistories();assert.equal(reloaded.getSnapshot().tasks.filter(task=>task.id.startsWith('example-manus-long-')).length,18,'repeated activation is idempotent')
const newTurn=await reloaded.followup('example-manus-long-knowledge-4','继续核对我的选择')
assert.equal(conversationList(reloaded.getSnapshot()).find(item=>item.id==='example-manus-long-knowledge')?.latestId,newTurn,'a user continuation owns the latest activity rather than the captured order')
assert.equal(conversationList(reloaded.getSnapshot()).find(item=>item.id==='example-manus-long-knowledge')?.recordedOrder,undefined)
await reloaded.reset();assert.equal(reloaded.getSnapshot().tasks.filter(task=>task.id.startsWith('example-manus-long-')).length,18,'reset retains the chosen reference catalog')
assert.equal(reloaded.getSnapshot().tasks.some(task=>task.id==='example-project'),false)
await reloaded.reset(true);assert.equal(reloaded.getSnapshot().tasks.length,0)
assert.equal(new DemoModel(storage,()=>now,false).getSnapshot().tasks.length,0,'empty reset stays empty')

const guardedStorage=memory(),guarded=new DemoModel(guardedStorage,()=>now,false)
const continuation=await guarded.followup('example-project-32','我自己的续聊')
const branch=forkComposer(conversationTasks(guarded.getSnapshot(),'example-knowledge-project-16').map(task=>({task,response:task.answer??''}))).branch!
const branched=await guarded.create('我自己的知识库分支','developer','workstation',false,{branch})
guardedStorage.setItem(desktopComposerKey,JSON.stringify({'example-login-project':{draft:'本机草稿',attachments:[]}}))
guardedStorage.setItem(mobileComposerKey,JSON.stringify({'example-business-review':{draft:'手机草稿',attachments:[]}}))
const protectedResult=await guarded.rebuildRecordedHistories(retainedComposerScopes(guardedStorage,undefined,guarded.getSnapshot().tasks.map(task=>task.id)))
for(const root of ['example-project','example-login-project','example-business-review','example-knowledge-project'])assert.ok(protectedResult.retained.includes(root))
assert.ok(guarded.getSnapshot().tasks.some(task=>task.id===continuation),'continued conversation stays intact')
assert.equal(guarded.getSnapshot().tasks.find(task=>task.id===branched)?.branch?.conversationId,'example-knowledge-project','branches retain their source')
assert.equal(protectedResult.created,5)
assert.equal(JSON.parse(guardedStorage.getItem(desktopComposerKey)!)['example-login-project'].draft,'本机草稿')
assert.equal(JSON.parse(guardedStorage.getItem(mobileComposerKey)!)['example-business-review'].draft,'手机草稿')
assert.ok(retainedComposerScopes(guardedStorage,{}).includes('example-login-project'),'an empty current view cannot conceal persisted desktop drafts')

const favoriteStorage=memory(),favoriteModel=new DemoModel(favoriteStorage,()=>now,false)
const favoriteSelection={taskId:'example-knowledge-project-5',attempt:1,fileId:'knowledge-vendors',origin:'upload' as const}
await favoriteModel.updateFileFavorite('example-knowledge-project-16',favoriteSelection,false)
const favoriteRebuild=await favoriteModel.rebuildRecordedHistories()
assert.ok(favoriteRebuild.retained.includes('example-knowledge-project'),'a user-modified simulated favorite protects its example conversation')
assert.equal(favoriteModel.getSnapshot().fileFavorites?.find(record=>record.taskId===favoriteSelection.taskId)?.favorite,true)
favoriteModel.dispose()
const fileHistoryStorage=memory(),fileHistoryModel=new DemoModel(fileHistoryStorage,()=>now,false)
await fileHistoryModel.updateFileHistory('example-knowledge-project-16',favoriteSelection,{type:'restore',versionId:'knowledge-v1',expectedHead:'knowledge-v2'})
const fileHistoryRebuild=await fileHistoryModel.rebuildRecordedHistories()
assert.ok(fileHistoryRebuild.retained.includes('example-knowledge-project'),'a restored simulated file version protects its example conversation')
assert.equal(fileHistoryModel.getSnapshot().fileHistories?.find(record=>record.taskId===favoriteSelection.taskId)?.changed,true)
fileHistoryModel.dispose()

const lateStorage=memory(),late=new DemoModel(lateStorage,()=>now,false)
const pending=late.rebuildRecordedHistories(state=>retainedComposerScopes(lateStorage,{},state.tasks.map(task=>task.id)))
lateStorage.setItem(mobileComposerKey,JSON.stringify({'example-release-project':{draft:'异步加载期间新增的草稿',attachments:[]}}))
const lateResult=await pending
assert.ok(lateResult.retained.includes('example-release-project'),'draft protection is checked after the lazy transcript has loaded')

const invalidStorage=memory(),invalid=new DemoModel(invalidStorage,()=>now,false)
invalidStorage.setItem(desktopComposerKey,'invalid')
const protectedIds=retainedComposerScopes(invalidStorage,{},invalid.getSnapshot().tasks.map(task=>task.id))
const invalidResult=await invalid.rebuildRecordedHistories(protectedIds)
assert.ok(invalidResult.retained.includes('example-project'),'unreadable drafts prevent destructive guessing')

let fail=false
const backing=memory(),quota:StoragePort={getItem:key=>backing.getItem(key),setItem:(key,value)=>{if(fail&&key===STORAGE_KEY)throw new Error('quota');backing.setItem(key,value)}}
const atomic=new DemoModel(quota,()=>now,false),encoded=quota.getItem(STORAGE_KEY),snapshot=atomic.getSnapshot()
fail=true
await assert.rejects(atomic.rebuildRecordedHistories(),/quota/)
assert.equal(quota.getItem(STORAGE_KEY),encoded);assert.equal(atomic.getSnapshot(),snapshot,'failed persistence cannot expose partial replacement')
model.dispose();reloaded.dispose();guarded.dispose();late.dispose();invalid.dispose();atomic.dispose()
console.log('PASS selective replacement of examples, recorded long transcripts, user data, drafts, reload and atomic failure')
