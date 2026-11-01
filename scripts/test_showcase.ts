import assert from 'node:assert/strict'
import {DemoModel,STORAGE_KEY,seed,pendingTasks,artifactVersions,type Snapshot,type StoragePort} from '../packages/demo/model'
import {conversationList,recentConversations} from '../packages/demo/workspace-navigation'
import {presentConversation} from '../packages/demo/conversation/presentation'
import {conversationScope} from '../packages/demo/collaboration'
import {resolveReferences} from '../packages/demo/conversation/context'
import {text} from '../packages/demo/i18n'
import {appendShowcaseHistory} from '../packages/demo/showcase'
import {appendLegacyShowcases} from '../packages/demo/showcase-legacy'
import {visibleArtifacts,hiddenDefaultConversations} from '../packages/demo/showcase-visibility'
import {retainedComposerScopes,desktopComposerKey,mobileComposerKey} from '../packages/demo/browser/showcase-drafts'
import {conversationData,dataRows} from '../packages/demo/conversation/data-view'
import {channelCsv,septemberCsv,funnelCsv,surveyCsv,budgetCsv} from '../packages/demo/showcases/business'
import {showcaseCatalog,showcaseCapabilities,showcaseRoot,filterConversations,SHOWCASE_CATALOG_VERSION} from '../packages/demo/showcase-catalog'

const values=new Map<string,string>(),now=1800000000000
const storage:StoragePort={getItem:key=>values.get(key)??null,setItem:(key,value)=>{values.set(key,value)}}
const model=new DemoModel(storage,()=>now,false),data=model.getSnapshot(),list=conversationList(data)
assert.equal(list.length,5,'only five default conversations, including recent history')
assert.equal(showcaseCatalog.length,5)
const currentRoots=showcaseCatalog.map(entry=>showcaseRoot(entry.key)).sort()
assert.deepEqual(recentConversations(list).map(item=>item.id).sort(),currentRoots)
assert.equal(list.every(item=>item.example),true)
for(const capability of showcaseCapabilities)assert.ok(filterConversations(list,{capability:capability.id}).length>0,capability.id)
assert.deepEqual(filterConversations(list,{category:'data',query:'经营',capability:'document'}).map(item=>item.id),['example-business-review'])
assert.equal(filterConversations(list,{query:' OAUTH '})[0]?.id,'example-login-project')
assert.equal(filterConversations(list,{query:'不存在的任务'}).length,0)
assert.equal(filterConversations(list,{category:'learning'}).length,0,'do not pad a category with short disconnected topics')
assert.deepEqual(showcaseCatalog.map(entry=>presentConversation(data,list.find(item=>item.id===showcaseRoot(entry.key))!.latestId).turns.length),[16,18,19,17,32])
assert.equal(data.tasks.filter(task=>task.id.startsWith('example-')).length,102)
for(const entry of showcaseCatalog){
 const root=showcaseRoot(entry.key),turns=data.tasks.filter(task=>conversationScope(data,task.id)===root)
 assert.equal(new Set(turns.map(turn=>turn.prompt)).size,turns.length,'distinct steps rather than repeated scroll padding')
 assert.ok(turns.filter(turn=>turn.milestone).length>=4)
 for(const task of turns){
  assert.ok(task.started<=now)
  assert.ok(!['queued','running'].includes(task.status),'loading demos cannot start execution')
  assert.ok(data.bots.some(bot=>bot.id===task.botId))
  assert.ok(data.runtimes.some(runtime=>runtime.id===task.runtimeId&&runtime.machineId===task.machineId))
  for(const file of task.attachments??[])assert.equal(file.size,new TextEncoder().encode(file.excerpt??'').length)
  resolveReferences(data,root,task.references??[])
  for(const id of task.dependsOn??[]){const source=turns.find(turn=>turn.id===id)!;assert.ok(source);assert.ok(source.events!.at(-1)!.at<=task.started)}
 }
}
assert.deepEqual(pendingTasks(data).filter(task=>task.status==='succeeded').map(task=>task.id),['example-release-project-19'],'only explicitly requested current review')
assert.equal(data.tasks.find(task=>task.id==='example-login-project-17')?.status,'failed')
assert.equal(data.tasks.find(task=>task.id==='example-login-project-15')?.status,'cancelled')
assert.equal(data.artifacts.some(artifact=>artifact.taskId.startsWith('example-login-project')&&artifact.kind==='website'),false,'debugging suggestions are documents, not fictitious applications')
assert.equal(data.artifacts.some(artifact=>artifact.taskId.startsWith('example-business-review')&&artifact.kind==='website'),false,'dashboard handoff is an actual document')
const article=data.artifacts.find(artifact=>artifact.taskId==='example-release-project-8')!
assert.equal(artifactVersions(data,article).length,3)
assert.equal(data.shares.find(share=>share.id==='example-release-project-share')?.artifact.version,1)
assert.equal(data.shares.find(share=>share.id==='example-business-review-share')?.artifact.taskId,'example-business-review-14')
assert.equal(data.shares.find(share=>share.id==='example-knowledge-project-share')?.artifact.taskId,'example-knowledge-project-14')
assert.equal(data.artifacts.find(artifact=>artifact.taskId==='example-release-project-14')?.approved,true)
const release=presentConversation(data,'example-release-project-19')
assert.equal(release.timeline.filter(item=>item.kind==='message').length,2)
assert.equal(new Set(release.turns.map(turn=>turn.task.botId)).size,3)
for(const artifact of data.artifacts){if(artifact.previousArtifactId){const previous=data.artifacts.find(item=>item.id===artifact.previousArtifactId)!;assert.equal(previous.title,artifact.title);assert.equal(previous.version+1,artifact.version)}}
// All report figures are independently recalculated from the exact excerpts rendered in the UI.
const parse=(excerpt:string)=>{const result=conversationData([{id:'csv',name:'test.csv',type:'text/csv',excerpt,size:new TextEncoder().encode(excerpt).length}])!;assert.ok(result.numeric);return result}
const channels=parse(channelCsv),sep=parse(septemberCsv),funnel=parse(funnelCsv),survey=parse(surveyCsv),budget=parse(budgetCsv)
const sum=(rows:string[][],column:number)=>rows.reduce((total,row)=>total+Number(row[column]),0)
assert.deepEqual([sum(channels.rows,1),sum(channels.rows,2),sum(channels.rows,3),sum(channels.rows,4)],[38000,35000,4100,340])
assert.deepEqual([sum(sep.rows,1),sum(sep.rows,2)],[3500,300])
assert.equal((340/4100*100).toFixed(2),'8.29');assert.equal((300/3500*100).toFixed(2),'8.57')
assert.deepEqual(funnel.rows.map(row=>Number(row[1])),[4100,340,68]);assert.equal(68/340,.2)
const report=data.artifacts.find(artifact=>artifact.taskId==='example-business-review-16')!.content
for(const [label,oldValue,newValue] of [['收入',35000,38000],['访问',3500,4100],['注册',300,340]] as const){
 const change=((newValue-oldValue)/oldValue*100).toFixed(2)
 assert.ok(report.includes(`| ${label} | ${oldValue} | ${newValue} | +${change}% |`),'report totals and rates agree with CSV')
}
assert.ok(report.includes(`注册到付费${68/340*100}%`));assert.ok(report.includes(`访问到付费${(68/4100*100).toFixed(2)}%`))
assert.equal(sum(survey.rows,1),100);assert.deepEqual([sum(budget.rows,1),sum(budget.rows,2)],[32000,30000])
assert.equal(dataRows(channels,true)[0][0],'广告');assert.equal(channels.rows[0][0],'自然','sorting does not mutate original data')
assert.equal(appendShowcaseHistory(structuredClone(data),now),0)
const reload=new DemoModel(storage,()=>now,false);assert.deepEqual(reload.getSnapshot(),data);reload.advance();assert.deepEqual(reload.getSnapshot(),data)
await reload.reset(true)
const emptyReload=new DemoModel(storage,()=>now,false);assert.equal(emptyReload.getSnapshot().tasks.length,0);emptyReload.dispose()
await reload.reset();assert.equal(conversationList(reload.getSnapshot()).length,5)
// Legacy data is neither reparented nor rewritten. Only exact untouched fixture groups leave discovery.
const legacy=seed();appendLegacyShowcases(legacy,now-5000000);legacy.showcaseInitialized=true;legacy.showcaseCatalogVersion=3
storage.setItem(STORAGE_KEY,JSON.stringify(legacy))
const cleanUpgrade=new DemoModel(storage,()=>now,false)
assert.equal(conversationList(cleanUpgrade.getSnapshot()).length,5,'a clean 25-history installation upgrades to exactly five visible long histories')
for(const key of ['tasks','artifacts','shares','feedback','conversations','conversationWork','messages'] as const)for(const record of legacy[key])assert.ok(cleanUpgrade.getSnapshot()[key].some(current=>JSON.stringify(current)===JSON.stringify(record)))
cleanUpgrade.dispose()
legacy.tasks.find(task=>task.id==='example-oauth')!.answer='用户编辑过的解释'
legacy.tasks.push({...legacy.tasks.find(task=>task.id==='example-knowledge-2')!,id:'user-followup',parentTaskId:'example-knowledge-2',artifactId:undefined,prompt:'我自己的选型追问',answer:'保留用户回答'})
legacy.feedback.push({id:'my-annotation',artifactId:'artifact-example-family-4',target:'hero',content:'我的批注',created:now,status:'open'})
legacy.shares.find(share=>share.id==='example-article-share')!.revoked=true
legacy.messages.push({id:'my-message',conversationId:'example-handover',author:'李明',content:'我的交接意见',created:now})
storage.setItem(STORAGE_KEY,JSON.stringify(legacy))
const drafts={ 'example-sales':{draft:'桌面草稿',attachments:[]}, 'example-site':{draft:'',attachments:[],references:[data.tasks.find(task=>task.references?.length)!.references![0]]} }
storage.setItem(desktopComposerKey,JSON.stringify(drafts));storage.setItem(mobileComposerKey,JSON.stringify({'example-budget':{draft:'手机草稿',attachments:[]}}))
const upgrade=new DemoModel(storage,()=>now,false),upgraded=upgrade.getSnapshot()
for(const key of ['tasks','artifacts','shares','feedback','conversations','conversationWork','messages'] as const)for(const record of legacy[key])assert.ok(upgraded[key].some(current=>JSON.stringify(current)===JSON.stringify(record)),key+' unchanged')
assert.equal(upgraded.showcaseCatalogVersion,SHOWCASE_CATALOG_VERSION)
const retained=retainedComposerScopes(storage),upgradedList=conversationList(upgraded,retained)
for(const root of ['example-oauth','example-knowledge','example-family','example-article','example-handover','example-sales','example-site','example-budget'])assert.ok(upgradedList.some(item=>item.id===root),root+' user content stays discoverable')
assert.deepEqual(recentConversations(upgradedList).map(item=>item.id).sort(),currentRoots,'edited, continued and drafted retired demos stay out of recent history, including the old long site demo')
assert.equal(upgradedList.some(item=>item.id==='example-travel'),false)
assert.ok(hiddenDefaultConversations(upgraded).has('example-sql'))
assert.ok(!hiddenDefaultConversations(upgraded).has('example-project'),'existing complete project stays active')
assert.ok(visibleArtifacts(upgraded).some(artifact=>artifact.id==='artifact-example-family-4'))
assert.ok(!visibleArtifacts(upgraded).some(artifact=>artifact.taskId==='example-supplier-2'))
assert.equal(presentConversation(upgraded,'example-site-50').turns.length,50,'retired old turn routes remain readable')
assert.equal(upgraded.shares.find(share=>share.id==='example-family-share')?.artifact.version,4)
assert.deepEqual(JSON.parse(storage.getItem(desktopComposerKey)!),drafts,'drafts never rewritten by migration')
const upgradeReload=new DemoModel(storage,()=>now,false);assert.deepEqual(upgradeReload.getSnapshot(),upgraded);upgradeReload.dispose()
// A continuation on a retired direct URL immediately restores discovery, without archive state.
const continuation=await upgrade.followup('example-sql-3','继续解释聚合查询？')
assert.ok(conversationList(upgrade.getSnapshot()).some(item=>item.latestId===continuation&&item.id==='example-sql'))
assert.ok(!recentConversations(conversationList(upgrade.getSnapshot())).some(item=>item.id==='example-sql'),'continuing an old demo preserves full discovery without reviving its sidebar entry')
assert.deepEqual(recentConversations(conversationList(upgraded,['task-demo'])).map(item=>item.id).sort(),currentRoots,'early seed demo with a draft stays out of recent history')
assert.deepEqual(recentConversations([{...list[0],id:'showcase-hello',example:true}]),[],'recognized early demos are also retired')
storage.setItem(desktopComposerKey,'malformed')
assert.ok(retainedComposerScopes(storage).includes('example-travel'),'unreadable draft storage cannot prove an untouched preset')
assert.ok(retainedComposerScopes(storage,{}).includes('example-travel'),'a client fallback cannot conceal unreadable persisted drafts')
// Unknown earlier fixtures are kept conservatively rather than guessed from a title or prefix.
const unknown=seed();unknown.showcaseInitialized=true;unknown.tasks[0].id='showcase-unknown';unknown.tasks[0].artifactId=undefined;unknown.artifacts=[]
storage.setItem(STORAGE_KEY,JSON.stringify(unknown));const imported=new DemoModel(storage,()=>now,false);assert.ok(conversationList(imported.getSnapshot()).some(item=>item.id==='showcase-unknown'));assert.ok(recentConversations(conversationList(imported.getSnapshot())).some(item=>item.id==='showcase-unknown'),'unknown histories are not filtered by prefix');imported.dispose()
const unavailable=seed();unavailable.bots.forEach(bot=>bot.enabled=false);unavailable.machines.forEach(machine=>machine.connected=false);unavailable.runtimes.forEach(runtime=>runtime.state='login-required')
storage.setItem(STORAGE_KEY,JSON.stringify(unavailable));const offline=new DemoModel(storage,()=>now,false);assert.equal(conversationList(offline.getSnapshot()).length,5);offline.dispose()
for(const version of [-1,1.5,99,'2']){storage.setItem(STORAGE_KEY,JSON.stringify({...legacy,showcaseCatalogVersion:version}));assert.throws(()=>new DemoModel(storage,()=>now,false),{message:text('schemaError')})}
const incomplete=seed();incomplete.runtimes=incomplete.runtimes.filter(runtime=>runtime.provider==='Codex')
const encoded=JSON.stringify(incomplete);storage.setItem(STORAGE_KEY,encoded)
assert.throws(()=>new DemoModel(storage,()=>now,false),{message:text('runtimeMissing')})
assert.equal(storage.getItem(STORAGE_KEY),encoded,'failed migration cannot persist a partial import')
const userValues=new Map<string,string>([[STORAGE_KEY,JSON.stringify(data)]])
const userModel=new DemoModel({getItem:key=>userValues.get(key)??null,setItem:(key,value)=>{userValues.set(key,value)}},()=>now,false)
const userTask=await userModel.create('我自己的问题？')
assert.equal(conversationList(userModel.getSnapshot()).length,6,'five defaults never cap user histories')
assert.ok(conversationList(userModel.getSnapshot()).some(item=>item.id===userTask&&!item.example))
assert.ok(recentConversations(conversationList(userModel.getSnapshot())).some(item=>item.id===userTask),'genuine new conversations remain in recent history')
const beforeReference=userModel.getSnapshot().tasks.map(task=>JSON.stringify(task))
const referenceId=await userModel.openRecordedLongHistory('manus-long-knowledge')
assert.equal(referenceId,'example-manus-long-knowledge-4')
assert.equal(presentConversation(userModel.getSnapshot(),referenceId).turns.length,4)
assert.ok(userModel.getSnapshot().tasks.find(task=>task.id==='example-manus-long-knowledge')?.answer?.includes('先不急着比较产品'))
assert.ok(beforeReference.every(task=>userModel.getSnapshot().tasks.some(current=>JSON.stringify(current)===task)),'captured history never rewrites existing tasks')
assert.equal(await userModel.openRecordedLongHistory('manus-long-knowledge'),referenceId)
assert.equal(userModel.getSnapshot().tasks.filter(task=>task.id.startsWith('example-manus-long-knowledge')).length,4)
for(const [key,count] of [['family',4],['login',4],['release',3],['business',3]] as const){
 const id=await userModel.openRecordedLongHistory('manus-long-'+key)
 assert.equal(presentConversation(userModel.getSnapshot(),id).turns.length,count)
}
assert.equal(userModel.getSnapshot().tasks.find(task=>task.id==='example-manus-long-family-3')?.status,'failed')
assert.equal(userModel.getSnapshot().tasks.find(task=>task.id==='example-manus-long-family-4')?.recoveryOf,'example-manus-long-family-3')
const expenseId=await userModel.openRecordedLongHistory('manus-long-expense')
const expense=presentConversation(userModel.getSnapshot(),expenseId)
assert.ok(expense.turns.length>=3,'the recording preserves the actual confirmation and separate build and revision turns')
assert.equal(expense.turns[0].messageFeature,'mobile-app')
assert.equal(expense.turns[0].activity.defaultExpanded,false,'the completed process folds after the answer becomes the next user turn')
const question=expense.turns[0].task.contentStream?.items.find(item=>item.type==='question')
assert.ok(question?.type==='question'&&question.question.selectSends&&question.question.replyInNextTurn&&question.question.response?.selected.includes('continue'))
assert.equal(expense.turns[1].task.prompt,'按方案继续，先预留会计系统接入')
assert.deepEqual(expense.turns[1].task.workTrace?.groups[0].items.filter(item=>item.type==='job').map(item=>item.durationSeconds),[24,77,138,129,71])
assert.equal(expense.turns[4].task.prompt,'请继续。')
assert.equal(expense.turns[4].task.recoveryOf,expense.turns[3].task.id,'the real continued delivery resolves the preceding failed round')
assert.ok(expense.turns[4].task.answer?.includes('原生相机和相册仍需真机验证'))
assert.equal(await userModel.openRecordedLongHistory('manus-long-expense'),expenseId,'opening the recording twice does not overwrite a conversation')
assert.ok(beforeReference.every(task=>userModel.getSnapshot().tasks.some(current=>JSON.stringify(current)===task)),'opening the expense recording preserves existing user data')
await assert.rejects(userModel.openRecordedLongHistory('unknown'),{message:text('missing')})
const referenceReload=new DemoModel({getItem:key=>userValues.get(key)??null,setItem:(key,value)=>{userValues.set(key,value)}},()=>now,false)
assert.equal(presentConversation(referenceReload.getSnapshot(),referenceId).turns.length,4)
assert.equal(presentConversation(referenceReload.getSnapshot(),expenseId).turns.length,expense.turns.length,'the ordered recording survives validation and reload')
referenceReload.dispose()
userModel.dispose()
model.dispose();reload.dispose();upgrade.dispose()
console.log('PASS five coherent histories/102 turns, chapters, consistent CSV arithmetic, fixed families, explicit review/retry, exact legacy preservation and cross-client drafts')
