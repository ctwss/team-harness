import assert from 'node:assert/strict'
import {DemoModel,STORAGE_KEY,recordedActionId,type StoragePort} from '../packages/demo/model'
import {manusScenarioAnswer,manusScenarioContents,manusScenarioForPrompt,manusScenarioSuggestion,manusScenarioTrace,manusScenarios,type ManusScenarioId} from '../packages/demo/mock/manus-scenarios'
import {manusReferenceTasks} from '../packages/demo/mock/manus-reference-tasks'
import {conversationInfo} from '../packages/demo/collaboration'
import {conversationList} from '../packages/demo/workspace-navigation'
import {plainSummary} from '../packages/demo/turn-navigation'
import {activityForContent,ongoingWorkDuration,presentChatTurn,presentConversation,projectCardArtifact} from '../packages/demo/conversation/presentation'
import {validProjectCard} from '../packages/demo/conversation/project-card'
import {conversationResources,toolDetail,toolRecords} from '../packages/demo/conversation/tool-detail'
import {archiveAttempt,attemptViews} from '../packages/demo/conversation/attempts'
import {projectWorkTrace,taskWorkGroups,workTraceBlocks} from '../packages/demo/conversation/work-trace'
import {activeQuestion,waitingForAnswer} from '../packages/demo/conversation/question'
import {toolNavigation} from '../packages/demo/conversation/tool-detail'
import {updateContentEvent} from '../packages/demo/conversation/content-stream'
import {attachmentCsv,attachmentReaderKind,validateAttachments} from '../packages/demo/attachments'
import {changeFocusList,emptyFocusList,focusFilterLabel,focusSeconds,loadFocusList,saveFocusList} from '../packages/demo/artifacts/focus-list'
import {isDevelopmentTurn} from '../packages/demo/development'
import {attachmentHref,resolveMarkdownResource} from '../packages/demo/conversation/markdown-resources'

let now=10000
let tick=1000,advanceClock=false
const tickValues=new Map<string,string>()
const tickStorage:StoragePort={getItem:key=>tickValues.get(key)??null,setItem:(key,value)=>{tickValues.set(key,value)}}
const tickModel=new DemoModel(tickStorage,()=>advanceClock?tick++:tick,false,false)
const olderTickTask=await tickModel.create(manusScenarios.question.prompt)
tick+=100
const newerTickTask=await tickModel.create(manusScenarios.code.prompt)
tick+=8100;advanceClock=true;tickModel.advance()
const tickTasks=tickModel.getSnapshot().tasks.filter(task=>task.id===olderTickTask||task.id===newerTickTask)
assert.equal(tickTasks[0].events?.at(-1)?.at,tickTasks[1].events?.at(-1)?.at,'one atomic advance records the same completion time for simultaneous tasks')
assert.deepEqual(conversationList(tickModel.getSnapshot()).filter(item=>item.id===olderTickTask||item.id===newerTickTask).map(item=>item.id),[newerTickTask,olderTickTask],'simultaneous completion preserves newest-started order')
tickModel.dispose()
const values=new Map<string,string>()
const storage:StoragePort={getItem:key=>values.get(key)??null,setItem:(key,value)=>{values.set(key,value)}}
const model=new DemoModel(storage,()=>now,false,false)
assert.equal(ongoingWorkDuration([{status:'queued',at:0},{status:'running',at:1000},{status:'waitingAnswer',at:3000},{status:'running',at:7000}],10000),'已工作 6s','the live clock excludes the recorded wait and matches the completion clock')
assert.deepEqual(attachmentCsv('name,value\r\n"one, two","line 1\nline 2"\r\n'),[['name','value'],['one, two','line 1\nline 2']],'CSV preview respects quoted delimiters and line endings')
assert.equal(attachmentReaderKind({id:'p',name:'example.py',type:'text/plain',size:1}),'code')
assert.equal(focusFilterLabel('open',1,2,1,false),'未完成','the original fixture keeps its uncounted first version')
assert.equal(focusFilterLabel('open',1,2,1,true),'未完成 1','the recorded first version already shows a live count')
assert.equal(focusFilterLabel('open',1,2,2,true),'未完成（1）','the recorded revision only changes the count format')
assert.equal(focusFilterLabel('all',1,2,1,true),'全部 2')
assert.equal(isDevelopmentTurn({name:'示例',stage:'build',direction:'clear',changes:{},focusRecordedCounts:true}),false,'recorded count formatting requires a focus-list version')
let focusState=changeFocusList(emptyFocusList(),{type:'add',title:'第一项'})
focusState=changeFocusList(focusState,{type:'add',title:'第二项'})
focusState=changeFocusList(focusState,{type:'toggle',id:1})
assert.equal(focusState.items.filter(item=>!item.done).length,1)
focusState=changeFocusList(focusState,{type:'timer-link',id:2})
focusState=changeFocusList(focusState,{type:'timer-start',now:10000})
assert.equal(focusSeconds(focusState,15000),1495,'the running timer uses the saved deadline')
saveFocusList(storage,'focus-scope',focusState)
assert.deepEqual(loadFocusList(storage,'focus-scope'),focusState,'the preview data survives reload and is shared by artifact versions')
focusState=changeFocusList(focusState,{type:'timer-pause',now:15000})
assert.equal(focusSeconds(focusState,45000),1495,'the paused timer does not consume time')
focusState=changeFocusList(focusState,{type:'remove',id:2})
assert.equal(focusState.items.filter(item=>!item.done).length,0)
assert.equal(focusState.timer.itemId,undefined,'deleting the linked task releases the timer association')
focusState=changeFocusList(focusState,{type:'timer-reset',now:45000})
assert.equal(focusSeconds(focusState,45000),1500)
assert.deepEqual(loadFocusList(storage,'another-scope'),emptyFocusList(),'other conversations do not see the list')
for(const id of (Object.keys(manusScenarios) as ManusScenarioId[]).filter(id=>!['decision','website','websiteRevision'].includes(id))){
 const taskId=await model.create(manusScenarios[id].prompt)
 const task=()=>model.getSnapshot().tasks.find(item=>item.id===taskId)!
 if(id==='question')assert.ok(manusScenarioAnswer({...task(),contentStream:undefined})?.includes('"theme"'),'a pre-stream question keeps its recorded example on refresh')
 assert.equal(task().manusScenario,id,'the exact sample opts into its own local fixture')
 const reference=manusReferenceTasks.find(item=>item.id===id)!
 assert.equal(task().title,reference.title,'a newly created recorded example uses its observed task-list title')
 assert.equal(conversationList(model.getSnapshot()).find(item=>item.id===taskId)?.icon,reference.icon,'the task-list icon follows the recorded example')
 const legacy=structuredClone(model.getSnapshot()),oldTask=legacy.tasks.find(item=>item.id===taskId)!
 oldTask.title=plainSummary(oldTask.prompt).slice(0,60)
 assert.equal(conversationInfo(legacy,taskId)?.title,reference.title,'an old automatic title is projected without rewriting its task')
 assert.equal(oldTask.title,plainSummary(oldTask.prompt).slice(0,60))
 assert.equal(conversationList(legacy).find(item=>item.id===taskId)?.title,reference.title)
 legacy.conversations.push({id:taskId,title:'我的自定义任务',coordinatorId:oldTask.botId})
 assert.equal(conversationInfo(legacy,taskId)?.title,'我的自定义任务','a saved custom title remains authoritative')
 assert.equal(conversationList(legacy).find(item=>item.id===taskId)?.title,'我的自定义任务')
 assert.equal(task().status,'queued')
 now+=2100;model.advance()
 assert.equal(task().status,'running')
 assert.ok(task().contentStream,'new examples use an ordered content stream')
 assert.equal(taskWorkGroups(task()).length>0,id!=='question','simple question stays light while the other examples show a simulated process')
 if(id!=='question')assert.equal(taskWorkGroups(task())[0].items.at(-1)?.type,'tool','a running example exposes its simulated current action')
 now+=6100;model.advance()
 assert.equal(task().status,'succeeded')
 assert.equal(task().answer,manusScenarios[id].answer,'the recorded answer stays tied to the exact prompt')
 assert.equal(task().suggestion?.commands.length,3,'completed examples expose their recorded follow-up suggestions')
 const attachments=task().answerContents?.blocks.filter(block=>block.type==='attachment')??[]
 assert.equal(attachments.length,id==='document'||id==='research'||id==='spreadsheet'?1:id==='code'?2:0)
 const replies=conversationResources(model.getSnapshot(),taskId).replies
 assert.equal(replies.length,attachments.length,'only this conversation exposes its recorded reply attachments')
 assert.ok(replies.every(item=>item.taskId===taskId&&item.attempt===task().attempt))
 if(attachments.length){
  const snapshot=structuredClone(model.getSnapshot()),entry=snapshot.tasks.find(item=>item.id===taskId)!
  entry.attemptHistory=[{...archiveAttempt(entry),status:'failed'}];entry.attempt=2
  const attempts=conversationResources(snapshot,taskId).replies
  assert.equal(attempts.length,attachments.length*2,'the same attachment identity in a retry remains tied to each attempt')
  assert.equal(new Set(attempts.map(item=>item.key)).size,attempts.length)
 }
 if(id==='spreadsheet'){
  const sheet=attachments[0]
  assert.ok(sheet.type==='attachment'&&sheet.attachment.name==='任务记录与状态统计.xlsx'&&sheet.attachment.excerpt?.includes('| 已延期 | 2 |')&&!sheet.attachment.reconstructedText,'only the observed statistics are shown without claiming the missing workbook')
 }
 if(id==='document')assert.ok(attachments[0].type==='attachment'&&attachments[0].presentation==='document'&&attachments[0].attachment.excerpt?.includes('面向新成员的快速入门材料')&&!attachments[0].attachment.reconstructedText,'the report is an explicitly incomplete visible-text preview')
 if(id==='code'){
  const [script,input]=attachments
  assert.ok(script.type==='attachment'&&script.attachment.reconstructedText&&script.attachment.excerpt?.includes('def main('),'the full visible script is available as reconstructed local text')
  assert.ok(input.type==='attachment'&&input.attachment.reconstructedText&&input.attachment.name==='example.txt'&&input.attachment.size===75,'the transcribed example agrees with the recorded byte count')
  const lead=task().answerContents?.blocks.find(block=>block.type==='text')
  assert.ok(lead?.type==='text')
  for(const block of [script,input])if(block.type==='attachment'){
   const href=attachmentHref(block.attachment)
   assert.ok(lead.value.includes(']('+href+')'),'the inline file name points to its actual reply attachment')
   assert.equal(resolveMarkdownResource(href,{attachments:attachments.flatMap(item=>item.type==='attachment'?[item.attachment]:[] )})?.kind,'attachment')
  }
  if(script.type==='attachment'){
   assert.throws(()=>validateAttachments([{...script.attachment,size:script.attachment.size+1}]),'a truncated reconstructed attachment is rejected')
   assert.throws(()=>validateAttachments([{...script.attachment,type:'application/octet-stream'}]),'binary files cannot be passed off as reconstructed text')
  }
  const records=toolRecords(model.getSnapshot(),taskId),parent=task().contentStream!.items.find(item=>item.id.endsWith(':example:run'))!
  assert.deepEqual(records.map(item=>item.itemId),[0,1,2].map(index=>recordedActionId(parent.id,index)),'only the three captured code operations enter the record reader')
  const first=toolDetail(model.getSnapshot(),taskId,records[0]),second=toolDetail(model.getSnapshot(),taskId,records[1]),last=toolDetail(model.getSnapshot(),taskId,records[2])
  assert.ok(first?.recorded?.kind==='file'&&first.recorded.path==='text_stats_task/text_stats.py'&&first.recorded.content.includes('def main('),'the first observed editor record opens its matching captured script')
  assert.ok(second?.recorded?.kind==='file'&&second.recorded.content.includes('Text analysis can be useful and simple.'),'the next editor record resolves its own example file')
  assert.ok(last?.recorded?.kind==='terminal'&&last.recorded.command.includes('python3 text_stats.py example.txt')&&last.recorded.output.includes('字符数：75'),'the terminal record reproduces the observed command and result')
  assert.deepEqual(toolNavigation(model.getSnapshot(),taskId,records[1]).previous,records[0],'history navigates captured records in their observed order')
  assert.equal(toolDetail(model.getSnapshot(),'missing',records[0]),undefined,'captured details cannot cross conversation scope')
  const invalidDetail=JSON.parse(storage.getItem(STORAGE_KEY)!),invalidTask=invalidDetail.tasks.find((item:{id:string})=>item.id===taskId)
  invalidTask.contentStream.items.find((item:{id:string})=>item.id===parent.id).observedActions[0].detail.content=42
  assert.throws(()=>new DemoModel({getItem:()=>JSON.stringify(invalidDetail),setItem:()=>{}},()=>now,false,false),'invalid saved captured output is rejected')
 }
 if(id==='research'){
  const report=attachments[0]
  assert.ok(report.type==='attachment'&&report.presentation==='document'&&report.attachment.excerpt?.includes('先给结论')&&report.attachment.excerpt.includes('References'),'the observed report is a document preview of captured visible content')
  const summaries=workTraceBlocks(projectWorkTrace(task())[0]).filter(block=>block.type==='recorded-summary')
  assert.deepEqual(summaries.map(block=>block.type==='recorded-summary'?block.item.title:''),['已搜索 3 个查询','浏览了 6 个网页 · 已搜索 3 个查询','编辑了 1 个文件 · 读取了 1 个文件'],'recorded aggregate labels retain their observed order and counts')
  assert.ok(summaries.every(block=>block.type==='recorded-summary'&&block.item.summaryOnly&&!block.item.output),'summary-only records do not invent individual tool output')
  assert.ok(summaries[1]?.type==='recorded-summary'&&summaries[1].item.observedActions?.some(action=>action.title==='读取 MDN 对存储配额、持久化与淘汰规则的说明'),'expanded rows preserve the observed operation names')
  const savedAttempt=attemptViews({...task(),attempt:2,attemptHistory:[archiveAttempt(task())]})[0]
  assert.ok(savedAttempt.trace.some(item=>item.output.includes('读取 MDN 对存储配额、持久化与淘汰规则的说明')),'attempt history retains captured operation names without presenting them as tool output')
  const searchRecords=toolRecords(model.getSnapshot(),taskId)
  assert.equal(searchRecords.length,1,'only the observed research action with captured details enters tool history')
  const searchDetail=toolDetail(model.getSnapshot(),taskId,searchRecords[0])
  assert.ok(searchDetail?.recorded?.kind==='search'&&searchDetail.recorded.query.includes('MDN Cookies Web Storage')&&searchDetail.recorded.results.length===15&&searchDetail.recorded.results[0].title.includes('Client-side storage'),'the research action retains its observed query and results')
  const invalidSearch=JSON.parse(storage.getItem(STORAGE_KEY)!),searchTask=invalidSearch.tasks.find((item:{id:string})=>item.id===taskId)
  searchTask.contentStream.items.find((item:{id:string})=>item.id.endsWith(':example:search')).observedActions[0].detail.results[0].url='javascript:alert(1)'
  assert.throws(()=>new DemoModel({getItem:()=>JSON.stringify(invalidSearch),setItem:()=>{}},()=>now,false,false),'captured results reject unsafe persisted links')
  const failedSearch=structuredClone(task());failedSearch.status='failed';failedSearch.step=1
  const failedSearchEvent=manusScenarioTrace(failedSearch)?.groups[0].items.find(item=>item.id.endsWith(':example:search'))
  assert.ok(failedSearchEvent?.type==='tool'&&failedSearchEvent.status==='failed'&&!failedSearchEvent.observedActions?.[0]?.detail,'a failed replay does not expose completed search results')
  const legacy=structuredClone(task());legacy.status='running';legacy.step=1
  legacy.contentStream={schema:1,items:[{id:taskId+':'+legacy.attempt+':example:search',type:'tool',tool:'browser',title:'已搜索 3 个查询',status:'running',output:{kind:'browser',title:'本地演示',summary:'示例资料；本次未访问网页。',query:'浏览器存储方式'}}]}
  const oldTool=manusScenarioTrace(legacy)?.groups[0].items.find(item=>item.type==='tool')
  assert.ok(oldTool?.type==='tool'&&!oldTool.summaryOnly&&oldTool.output?.kind==='browser'&&oldTool.output.query==='浏览器存储方式','an in-flight legacy recording retains its existing tool details')
  const invalid=JSON.parse(storage.getItem(STORAGE_KEY)!)
  invalid.tasks.find((item:{id:string})=>item.id===taskId).contentStream.items.find((item:{summaryOnly?:boolean})=>item.summaryOnly).output={kind:'browser',title:'伪造明细',summary:'不应被接受'}
  assert.throws(()=>new DemoModel({getItem:()=>JSON.stringify(invalid),setItem:()=>{}},()=>now,false,false),'a recorded aggregate cannot also claim an individual tool output')
  const turn=presentConversation(model.getSnapshot(),taskId).turns.at(-1)!,process=turn.contents.find(item=>item.kind==='activity')
  assert.ok(process?.kind==='activity'&&process.wholeTurn,'the single uninterrupted process represents the whole recorded turn')
  assert.equal(activityForContent(turn.activity,process).durationSeconds,turn.activity.durationSeconds,'a whole-turn process retains recorded duration')
  assert.equal(activityForContent(turn.activity,process).title,turn.activity.title,'a whole-turn process uses its recorded completion title')
 }
 if(id==='document'||id==='spreadsheet'||id==='code'){
  const marker=id==='document'?'search':id==='spreadsheet'?'rows':'script'
  const legacy=structuredClone(task());legacy.status='running';legacy.step=1
  const oldItem= id==='document'?{id:taskId+':'+legacy.attempt+':example:'+marker,type:'tool' as const,tool:'browser' as const,title:'检索示例资料',status:'running' as const}:id==='spreadsheet'?{id:taskId+':'+legacy.attempt+':example:'+marker,type:'tool' as const,tool:'terminal' as const,title:'整理虚构任务',status:'running' as const}:{id:taskId+':'+legacy.attempt+':example:'+marker,type:'tool' as const,tool:'file' as const,title:'准备文本统计脚本',status:'running' as const}
  legacy.contentStream={schema:1,items:[oldItem]}
  assert.ok(manusScenarioAnswer(legacy)?.includes('本地演示'),'an old in-flight run retains its own answer')
  assert.equal(manusScenarioSuggestion(legacy)?.commands.length,2,'an old in-flight run retains its own suggestions')
  assert.ok(manusScenarioTrace(legacy)?.groups[0].items.some(item=>item.type==='tool'&&!item.summaryOnly),'an old in-flight run keeps its individual tool event')
  assert.equal(manusScenarioContents(legacy)?.blocks.filter(block=>block.type==='attachment').length,id==='document'?1:2,'an old in-flight run keeps its original file set')
 }
 if(id!=='question')assert.deepEqual(taskWorkGroups(task())[0].items.map(item=>item.type),({research:['chat','tool','chat','tool','chat','tool'],document:['chat','tool','chat','tool','chat','tool'],spreadsheet:['chat','chat','tool','chat','tool','chat','tool'],code:['chat','tool','chat','tool']} as Record<string,string[]>)[id],'each sample retains its own ordered narration and actions')
 assert.equal(task().contentStream?.items.at(-1)?.type,'answer','the final answer follows the recorded process')
 assert.ok(!task().artifactId,'example summaries are not presented as generated binary files')
 assert.ok(presentConversation(model.getSnapshot(),taskId).turns.at(-1)?.response)
 const restored=new DemoModel(storage,()=>now,false,false)
 assert.deepEqual(restored.getSnapshot().tasks.find(item=>item.id===taskId)?.contentStream,task().contentStream,'ordered events survive reload')
 restored.dispose()
}
const decision=await model.create(manusScenarios.decision.prompt)
const decisionTask=()=>model.getSnapshot().tasks.find(item=>item.id===decision)!
now+=4100;model.advance()
assert.ok(waitingForAnswer(decisionTask()),'the first question pauses the example')
const firstQuestion=activeQuestion(decisionTask())!
now+=5000;await model.control('workstation','request')
now+=5000;await model.control('workstation','release')
assert.equal(decisionTask().events?.at(-1)?.status,'waitingAnswer','releasing a machine does not finish an outstanding question')
now+=10000
await model.answerQuestion(decision,firstQuestion.id,['1'],'')
now+=2100;model.advance()
const runningJob=decisionTask().contentStream?.items.find(item=>item.type==='job')
assert.equal(runningJob?.type==='job'?runningJob.status:undefined,'running','the local child task begins independently')
const runningJobId=runningJob?.id
now+=2000;model.advance()
assert.ok(waitingForAnswer(decisionTask()),'the second question independently pauses after further work')
const completedJob=decisionTask().contentStream?.items.find(item=>item.type==='job')
const jobSummary=decisionTask().contentStream?.items.find(item=>item.type==='job-summary')
assert.equal(completedJob?.id,runningJobId,'a child status update preserves event identity')
assert.equal(completedJob?.type==='job'?completedJob.status:undefined,'succeeded')
assert.equal(jobSummary?.type==='job-summary'&&completedJob?.type==='job'?jobSummary.jobId===completedJob.jobId:false,true,'the completion summary belongs to the recorded child task')
const secondQuestion=activeQuestion(decisionTask())!
assert.notEqual(firstQuestion.id,secondQuestion.id)
const pausedTurn=presentConversation(model.getSnapshot(),decision).turns.at(-1)!
const pausedProcesses=pausedTurn.contents.filter(item=>item.kind==='activity')
assert.deepEqual(pausedProcesses.map(item=>activityForContent(pausedTurn.activity,item).state),['completed','completed'],'a later question does not change completed process segments to waiting')
assert.equal(decisionTask().events?.filter(event=>event.status==='waitingAnswer').length,3,'both questions and restoration after takeover record the active wait')
const pausedReload=new DemoModel(storage,()=>now,false,false)
assert.equal(activeQuestion(pausedReload.getSnapshot().tasks.find(item=>item.id===decision)!)?.id,secondQuestion.id,'the active second question survives refresh')
pausedReload.dispose()
now+=30000
await model.answerQuestion(decision,secondQuestion.id,['2'],'')
now+=8100;model.advance()
const completedDecision=decisionTask()
assert.equal(completedDecision.status,'succeeded')
assert.equal(presentConversation(model.getSnapshot(),decision).turns.at(-1)?.activity.durationSeconds,16,'working time includes all three execution segments but excludes both user waits')
assert.deepEqual(completedDecision.contentStream?.items.map(item=>item.type),['chat','tool','question','chat','job','tool','job-summary','question','thought','chat','tool','resource','chat','tool','resource','answer'],'questions, child task, summary, tools, resources and answer retain their recorded order')
assert.deepEqual(presentConversation(model.getSnapshot(),decision).turns.at(-1)?.contents.map(item=>item.kind).slice(0,10),['activity','question','activity','question','thought','activity','resource','activity','resource','text'])
const protectedProcess=presentConversation(model.getSnapshot(),decision).turns.at(-1)?.contents.find(item=>item.kind==='activity'&&item.preventAutoCollapse)
assert.ok(protectedProcess,'a recorded resource can keep its preceding process expanded')
if(protectedProcess?.kind==='activity')assert.equal(activityForContent(presentConversation(model.getSnapshot(),decision).turns.at(-1)!.activity,protectedProcess).defaultExpanded,true)
assert.equal(conversationResources(model.getSnapshot(),decision).replies.length,2,'both inline resources are available in this conversation file workspace')
assert.equal(attemptViews({...completedDecision,attempt:2,attemptHistory:[archiveAttempt(completedDecision)]})[0].files[0].name,'入门报告摘要.md','retry history retains inline resources')
const previousTrace=attemptViews({...completedDecision,attempt:2,attemptHistory:[archiveAttempt(completedDecision)]})[0].trace
assert.equal(previousTrace.find(item=>item.id===runningJobId)?.status,'doneTask','attempt history retains the completed child status')
assert.ok(previousTrace.find(item=>item.id===jobSummary?.id)?.output.includes('没有调用真实 Agent'),'attempt history retains the child summary')
assert.equal(toolNavigation(model.getSnapshot(),decision,undefined).total,4,'tool history resolves all process segments without duplicated records')
assert.deepEqual(taskWorkGroups(completedDecision).map(group=>group.items.map(item=>item.type)),[['chat','tool'],['chat','job','tool','job-summary'],['chat','tool'],['chat','tool']])
const multipleArtifacts=structuredClone(model.getSnapshot()),multipleTask=multipleArtifacts.tasks.find(item=>item.id===decision)!
multipleArtifacts.artifacts.push(...['one','two'].map(id=>({id:'result-'+id,taskId:decision,title:'结果 '+id,version:1,approved:false,kind:'document' as const,content:'本地演示',created:now})))
multipleTask.contentStream!.items.splice(2,0,{id:'result-event-one',type:'artifact',artifactId:'result-one'})
multipleTask.contentStream!.items.splice(6,0,{id:'result-event-two',type:'artifact',artifactId:'result-two'})
multipleTask.contentStream!.items.splice(7,0,{id:'result-event-one-again',type:'artifact',artifactId:'result-one'})
const projectedArtifacts=presentConversation(multipleArtifacts,decision).turns.at(-1)!.contents.filter(item=>item.kind==='artifact')
assert.deepEqual(projectedArtifacts.map(item=>item.kind==='artifact'?item.artifact.id:''),['result-one','result-two','result-one'],'multiple deliveries and repeated references follow event order')
assert.equal(new Set(projectedArtifacts.map(item=>item.id)).size,3,'repeated deliveries retain distinct event identities')
const reloadedMultiple=new DemoModel({getItem:()=>JSON.stringify(multipleArtifacts),setItem:()=>{}},()=>now,false,false)
assert.equal(presentConversation(reloadedMultiple.getSnapshot(),decision).turns.at(-1)!.contents.filter(item=>item.kind==='artifact').length,3)
reloadedMultiple.dispose()
const badArtifact=structuredClone(multipleArtifacts),badEvent=badArtifact.tasks.find(item=>item.id===decision)!.contentStream!.items.find(item=>item.type==='artifact')!
if(badEvent.type==='artifact')badEvent.artifactId='not-owned'
assert.throws(()=>new DemoModel({getItem:()=>JSON.stringify(badArtifact),setItem:()=>{}},()=>now,false,false),'an artifact event cannot resolve outside its recorded turn')
const updated=structuredClone(completedDecision.contentStream!)
const originalOrder=updated.items.map(item=>item.id),firstTool=updated.items.find(item=>item.type==='tool')!
if(firstTool.type==='tool')updateContentEvent(updated,{...firstTool,status:'failed'})
assert.deepEqual(updated.items.map(item=>item.id),originalOrder,'updating an event never moves its identity')
assert.throws(()=>updateContentEvent(updated,{id:firstTool.id,type:'answer'}),'an event identity cannot change type')
const stableChild=updated.items.find(item=>item.type==='job')!
if(stableChild.type==='job')assert.throws(()=>updateContentEvent(updated,{...stableChild,jobId:'another-child'}),'a child event cannot be reassigned to another job')
const continued=structuredClone(completedDecision)
continued.contentStream={schema:1,items:[{id:'failed-child',type:'job',jobId:'child',kind:'agent',title:'示例子任务',agent:'示例协作者',status:'failed',detail:'本地演示'},{id:'failed-tool',type:'tool',tool:'terminal',title:'示例失败动作',status:'failed'},{id:'recovery-note',type:'chat',text:'本地演示：继续处理。'},{id:'successful-tool',type:'tool',tool:'file',title:'后续成功动作',status:'succeeded'},{id:'final-answer',type:'answer'}]}
assert.equal(projectWorkTrace(continued)[0].state,'completed','one failed tool followed by successful work does not make the turn fail')
assert.equal(projectWorkTrace(continued)[0].items[0].id,'failed-child','the failed child remains inspectable even after the parent completes')
assert.equal(projectWorkTrace(continued)[0].items[1].id,'failed-tool','the failed tool remains inspectable')
const runningAfterParent=structuredClone(completedDecision)
runningAfterParent.contentStream={schema:1,items:[{id:'active-child',type:'job',jobId:'active',kind:'agent',title:'示例子任务',agent:'示例协作者',status:'running',detail:'本地演示'},{id:'final-answer',type:'answer'}]}
const activeGroup=projectWorkTrace(runningAfterParent)[0]
assert.equal(activeGroup.state,'running','a running child does not become completed merely because the parent ended')
const activeChildView=activityForContent(presentConversation({...model.getSnapshot(),tasks:model.getSnapshot().tasks.map(item=>item.id===decision?runningAfterParent:item)},decision).turns.at(-1)!.activity,{kind:'activity',segment:'stream:active-child',groups:[activeGroup]})
assert.equal(activeChildView.defaultExpanded,true,'an active child stays visible after the parent answer')
assert.equal(activeChildView.title,'工作进展','an active child does not inherit the parent completed title')
const stoppedChild=await model.create(manusScenarios.decision.prompt)
const stoppedJobTask=()=>model.getSnapshot().tasks.find(item=>item.id===stoppedChild)!
now+=4100;model.advance();await model.answerQuestion(stoppedChild,activeQuestion(stoppedJobTask())!.id,['1'],'')
now+=2100;model.advance()
const childBeforeStop=stoppedJobTask().contentStream?.items.find(item=>item.type==='job')
assert.equal(childBeforeStop?.type==='job'?childBeforeStop.status:undefined,'running')
await model.stop(stoppedChild)
const stoppedJob=stoppedJobTask().contentStream?.items.find(item=>item.type==='job')
assert.equal(stoppedJob?.type==='job'?stoppedJob.status:undefined,'stopped','stopping the local run records its child stop')
await model.retry(stoppedChild)
assert.equal(stoppedJobTask().attemptHistory?.[0].contentStream?.items.find(item=>item.type==='job')?.id,childBeforeStop?.id,'retry archives the old child identity')
now+=4100;model.advance();await model.answerQuestion(stoppedChild,activeQuestion(stoppedJobTask())!.id,['1'],'')
now+=2100;model.advance()
assert.notEqual(stoppedJobTask().contentStream?.items.find(item=>item.type==='job')?.id,childBeforeStop?.id,'a retry gets a distinct child event identity')
const invalidStream=JSON.parse(storage.getItem(STORAGE_KEY)!)
const invalidTask=invalidStream.tasks.find((item:{id:string})=>item.id===decision)
invalidTask.contentStream.items.push(invalidTask.contentStream.items[0])
assert.throws(()=>new DemoModel({getItem:()=>JSON.stringify(invalidStream),setItem:()=>{}},()=>now,false,false),'duplicated event identities fail snapshot validation')
const invalidJob=structuredClone(model.getSnapshot()),invalidJobTask=invalidJob.tasks.find(item=>item.id===decision)!
const invalidChild=invalidJobTask.contentStream!.items.find(item=>item.type==='job')!
if(invalidChild.type==='job')(invalidChild as {status:string}).status='unknown'
assert.throws(()=>new DemoModel({getItem:()=>JSON.stringify(invalidJob),setItem:()=>{}},()=>now,false,false),'invalid child status fails snapshot validation')
const near=await model.create(manusScenarios.research.prompt+' 请另外说明。')
assert.equal(model.getSnapshot().tasks.find(item=>item.id===near)?.manusScenario,undefined,'similar ordinary prompts do not become a fixed example')
const withMaterial=await model.create(manusScenarios.research.prompt,'developer','workstation',false,undefined,[{id:'local',name:'local.txt',size:4,type:'text/plain',excerpt:'用户资料'}])
assert.equal(model.getSnapshot().tasks.find(item=>item.id===withMaterial)?.manusScenario,undefined,'a task with user material does not discard its context for a fixture')
const explicit=await model.create(manusScenarios.code.prompt,'developer','workstation',false,{mode:'chat'})
assert.equal(model.getSnapshot().tasks.find(item=>item.id===explicit)?.manusScenario,undefined,'an explicit mode is not replaced by a fixture')
const website=await model.create('制作一个简单的网站，显示任务清单')
now+=8100;model.advance()
const websiteTask=model.getSnapshot().tasks.find(item=>item.id===website)!
assert.equal(websiteTask.status,'succeeded')
assert.equal(websiteTask.output,'website')
assert.deepEqual(websiteTask.workTrace?.groups.flatMap(group=>group.items.filter(item=>item.type==='card').map(item=>item.kind)),['project','blueprint'],'the existing website demo covers project and blueprint cards')
const focus=await model.create(manusScenarios.website.prompt)
const focusCurrent=()=>model.getSnapshot().tasks.find(item=>item.id===focus)!
now+=2200;model.advance()
const earlyFocus=focusCurrent(),earlyIds=earlyFocus.contentStream!.items.map(item=>item.id)
assert.ok(presentConversation(model.getSnapshot(),focus).turns.at(-1)?.contents.some(item=>item.kind==='activity'&&item.wholeTurn),'the live website process keeps its whole-turn status before delivery')
assert.ok(earlyIds.some(id=>id.endsWith(':project'))&&earlyIds.some(id=>id.endsWith(':build')),'project, blueprint and the first build action appear during execution')
assert.ok(!earlyIds.some(id=>id.endsWith(':preview-note')||id.endsWith(':restart-failed')||id.endsWith(':answer')),'future actions and delivery do not appear with the first build')
assert.equal(earlyFocus.contentStream!.items.filter(item=>item.type==='tool'&&item.status==='running').length,1,'only the current observed operation is active')
now+=2400;model.advance()
const middleFocus=focusCurrent(),middleIds=middleFocus.contentStream!.items.map(item=>item.id)
assert.ok(presentConversation(model.getSnapshot(),focus).turns.at(-1)?.contents.some(item=>item.kind==='activity'&&item.wholeTurn),'a newly active website operation keeps the live clock')
assert.ok(middleIds.some(id=>id.endsWith(':preview'))&&middleIds.some(id=>id.endsWith(':verify'))&&!middleIds.some(id=>id.endsWith(':restart-failed')),'preview and verification appear before the observed later failure')
assert.deepEqual(middleIds.slice(0,earlyIds.length),earlyIds,'advancing preserves earlier event identities and ordering')
assert.ok(!middleFocus.answer&&!middleFocus.contentStream!.items.some(item=>item.type==='answer'),'the answer does not precede the work')
now+=3000;model.advance()
assert.ok(!focusCurrent().answer&&!focusCurrent().contentStream!.items.some(item=>item.type==='answer'),'answer stays absent until the recorded work is complete')
now+=500;model.advance()
const focusTask=model.getSnapshot().tasks.find(item=>item.id===focus)!
assert.equal(focusTask.development?.focusRelease,1)
assert.equal(focusTask.development?.focusRecordedCounts,true)
assert.equal(focusTask.answer,manusScenarios.website.answer,'the first website reply is tied to the captured prompt')
assert.equal(focusTask.suggestion,undefined,'the recorded website reply does not invent a suggested follow-up')
const focusEvents=focusTask.contentStream!.items
assert.equal(focusEvents.find(item=>item.type==='card'&&item.kind==='project')?.action,'初始化专注清单网页项目','the project initialization is retained with its own card identity')
assert.ok(focusEvents.some(item=>item.type==='tool'&&item.id.endsWith(':restart-failed')&&item.status==='failed'),'the observed failed tool remains visible')
assert.equal(focusTask.status,'succeeded','one failed tool followed by recovery does not fail the whole website turn')
assert.equal(projectWorkTrace(focusTask)[0].state,'completed','the recovered website process remains completed')
assert.equal(toolRecords(model.getSnapshot(),focus).filter(item=>item.itemId.endsWith(':restart-failed')).length,1,'the individually observed failure remains inspectable in tool history')
assert.ok(focusEvents.some(item=>item.type==='tool'&&item.summaryOnly&&item.title==='编辑了 3 个文件 · 已运行 1 个命令'),'the final recorded aggregate follows the failed tool')
assert.ok(focusEvents.findIndex(item=>item.id.endsWith(':restart-failed'))<focusEvents.findIndex(item=>item.id.endsWith(':finish')),'the recorded recovery follows the failed tool')
assert.equal(focusTask.contentStream?.items.at(-1)?.type,'artifact','website delivery has an explicit ordered artifact event')
assert.ok(model.getSnapshot().artifacts.some(item=>item.id===focusTask.artifactId&&item.development?.focusRelease===1))
const focusTurn=presentConversation(model.getSnapshot(),focus).turns.at(-1)!,focusProcess=focusTurn.contents.find(item=>item.kind==='activity')
assert.ok(focusProcess?.kind==='activity'&&focusProcess.wholeTurn,'a delivered artifact after the only process does not erase its work duration')
assert.equal(activityForContent(focusTurn.activity,focusProcess).durationSeconds,focusTurn.activity.durationSeconds)
assert.equal(projectCardArtifact(focusTurn)?.id,focusTask.artifactId,'the unique project card opens this turn’s own website result')
assert.equal(projectCardArtifact({...focusTurn,artifact:undefined}),undefined,'a project without a delivered artifact is not made interactive')
assert.equal(projectCardArtifact({...focusTurn,artifact:{...focusTurn.artifact!,kind:'document',development:undefined,presentation:undefined}}),undefined,'a document is not presented as the website project')
const extraProject=focusTurn.workTrace[0].items.find(item=>item.type==='card'&&item.kind==='project')!
assert.equal(projectCardArtifact({...focusTurn,workTrace:[...focusTurn.workTrace,{...focusTurn.workTrace[0],items:[extraProject]}]}),undefined,'multiple project cards do not guess which one owns the result')
const projectSnapshot=structuredClone(model.getSnapshot()),projectTask=projectSnapshot.tasks.find(task=>task.id===focus)!
const projectEvent=projectTask.contentStream!.items.find(item=>item.type==='card'&&item.kind==='project')!
assert.ok(projectEvent.type==='card');projectEvent.project={id:'demo-project',platform:'mobile',status:'succeeded',targetArtifactId:focusTask.artifactId}
assert.ok(validProjectCard(projectEvent.project));assert.equal(projectCardArtifact(presentChatTurn(projectSnapshot,projectTask))?.id,focusTask.artifactId,'the explicitly identified project opens its own recorded artifact')
const projectStream={schema:1 as const,items:[structuredClone(projectEvent)]};assert.throws(()=>updateContentEvent(projectStream,{...projectEvent,project:{...projectEvent.project!,id:'other'}}),'a project event cannot change its project identity')
projectEvent.project.status='failed';assert.equal(projectCardArtifact(presentChatTurn(projectSnapshot,projectTask)),undefined,'a failed project cannot open the workspace')
projectEvent.project.status='succeeded';projectEvent.project.readOnly=true;assert.equal(projectCardArtifact(presentChatTurn(projectSnapshot,projectTask)),undefined,'a read-only project has no action')
projectEvent.project.readOnly=false;projectEvent.project.targetArtifactId='missing-project';assert.equal(projectCardArtifact(presentChatTurn(projectSnapshot,projectTask)),undefined,'a missing explicit artifact does not fall back to the current turn')
const foreignArtifact=projectSnapshot.artifacts.find(item=>item.id!==focusTask.artifactId&&item.taskId!==focusTask.id)
if(foreignArtifact){projectEvent.project.targetArtifactId=foreignArtifact.id;assert.equal(projectCardArtifact(presentChatTurn(projectSnapshot,projectTask)),undefined,'a project cannot open another conversation’s artifact')}
const earlyArtifactSnapshot=structuredClone(model.getSnapshot()),earlyArtifactTask=earlyArtifactSnapshot.tasks.find(item=>item.id===focus)!
const earlyArtifact=earlyArtifactTask.contentStream!.items.pop()!
earlyArtifactTask.contentStream!.items.unshift(earlyArtifact)
const earlyArtifactProcess=presentConversation(earlyArtifactSnapshot,focus).turns.at(-1)!.contents.find(item=>item.kind==='activity')
assert.ok(earlyArtifactProcess?.kind==='activity'&&!earlyArtifactProcess.wholeTurn,'a preceding artifact must not attribute the entire turn to a later process')
const focusRevision=await model.followup(focus,manusScenarios.websiteRevision.prompt)
now+=8100;model.advance()
const revisionTask=model.getSnapshot().tasks.find(item=>item.id===focusRevision)!
assert.equal(revisionTask.development?.focusRelease,2)
assert.equal(revisionTask.development?.focusRecordedCounts,true)
assert.equal(revisionTask.manusScenario,'websiteRevision')
assert.equal(revisionTask.answer,manusScenarios.websiteRevision.answer,'the continuation retains the recorded reply')
assert.deepEqual(taskWorkGroups(revisionTask)[0].items.map(item=>item.type),['chat','tool','chat','tool'],'the continuation preserves its own observed sequence')
assert.deepEqual(taskWorkGroups(revisionTask)[0].items.filter(item=>item.type==='tool').map(item=>item.title),['编辑了 1 个文件 · 已运行 1 个命令','已运行 1 个命令'])
assert.ok(model.getSnapshot().artifacts.some(item=>item.id===revisionTask.artifactId&&item.previousArtifactId===focusTask.artifactId&&item.version===2),'the revision belongs to the same artifact family')
const legacyWebsitePrompt='制作一个本地专注清单网页，可以添加、完成、删除和筛选任务，不发布。',legacyRevisionPrompt='给未完成筛选增加实时数量'
assert.equal(manusScenarioForPrompt(legacyWebsitePrompt),'website')
assert.equal(manusScenarioForPrompt(legacyRevisionPrompt),'websiteRevision')
const legacyWebsite=await model.create(legacyWebsitePrompt)
now+=8100;model.advance()
const legacyWebsiteTask=model.getSnapshot().tasks.find(item=>item.id===legacyWebsite)!
assert.equal(legacyWebsiteTask.development?.focusRecordedCounts,undefined,'old snapshots keep their original count semantics')
assert.ok(legacyWebsiteTask.answer?.startsWith('本地演示：'))
const legacyRevision=await model.followup(legacyWebsite,legacyRevisionPrompt)
now+=8100;model.advance()
const legacyRevisionTask=model.getSnapshot().tasks.find(item=>item.id===legacyRevision)!
assert.equal(legacyRevisionTask.development?.focusRelease,2)
assert.equal(legacyRevisionTask.development?.focusRecordedCounts,undefined)
assert.ok(legacyRevisionTask.answer?.startsWith('本地演示：'))
const recordedReload=new DemoModel(storage,()=>now,false,false)
assert.equal(recordedReload.getSnapshot().tasks.find(item=>item.id===legacyWebsite)?.prompt,legacyWebsitePrompt,'the previous fixture remains readable after refresh')
assert.equal(recordedReload.getSnapshot().tasks.find(item=>item.id===focus)?.development?.focusRecordedCounts,true,'the recorded count behavior survives refresh')
recordedReload.dispose()
const stoppedResearch=await model.create(manusScenarios.research.prompt)
now+=2100;model.advance();await model.stop(stoppedResearch)
const stoppedResearchTask=model.getSnapshot().tasks.find(item=>item.id===stoppedResearch)!
const stoppedSummary=workTraceBlocks(projectWorkTrace(stoppedResearchTask)[0]).find(block=>block.type==='recorded-summary')
assert.ok(stoppedSummary?.type==='recorded-summary'&&stoppedSummary.title.includes('已停止'),'a stopped summary replay does not look active')
assert.equal(toolRecords(model.getSnapshot(),stoppedResearch).length,0)
await model.retry(stoppedResearch)
assert.ok(model.getSnapshot().tasks.find(item=>item.id===stoppedResearch)?.attemptHistory?.[0].contentStream?.items.some(item=>item.type==='tool'&&item.summaryOnly),'retry preserves the recorded aggregate in the previous attempt')
const stopped=await model.create(manusScenarios.code.prompt)
now+=2100;model.advance();await model.stop(stopped)
const stoppedTask=model.getSnapshot().tasks.find(item=>item.id===stopped)!
assert.equal(projectWorkTrace(stoppedTask)[0].state,'stopped')
const stoppedIds=stoppedTask.contentStream!.items.map(item=>item.id)
await model.retry(stopped)
const retriedTask=model.getSnapshot().tasks.find(item=>item.id===stopped)!
assert.deepEqual(retriedTask.attemptHistory?.[0].contentStream?.items.map(item=>item.id),stoppedIds,'retry archives the stopped stream unchanged')
assert.ok(retriedTask.contentStream!.items.every(item=>!stoppedIds.includes(item.id)),'the new attempt has independent event identities')
now+=8100;model.advance()
const failure=await model.create(manusScenarios.code.prompt,'developer','workstation',true)
now+=4100;model.advance()
assert.equal(model.getSnapshot().tasks.find(item=>item.id===failure)?.status,'failed')
await model.retry(failure)
now+=8100;model.advance()
assert.equal(model.getSnapshot().tasks.find(item=>item.id===failure)?.status,'succeeded','retry replays the selected sample without losing its previous attempt')
assert.equal(model.getSnapshot().tasks.find(item=>item.id===failure)?.attemptHistory?.length,1)
const raw=JSON.parse(storage.getItem(STORAGE_KEY)!)
raw.tasks.find((item:{id:string})=>item.id===near).manusScenario='unknown'
assert.throws(()=>new DemoModel({getItem:()=>JSON.stringify(raw),setItem:()=>{}},()=>now,false,false),'invalid persisted scenario IDs fail validation')
raw.tasks.find((item:{id:string})=>item.id===near).manusScenario='question'
assert.throws(()=>new DemoModel({getItem:()=>JSON.stringify(raw),setItem:()=>{}},()=>now,false,false),'a valid fixture ID cannot replace the saved ordinary prompt')
await model.reset()
assert.deepEqual(loadFocusList(storage,'focus-scope'),emptyFocusList(),'resetting demo data also clears local preview data')
model.dispose()
console.log('PASS explicit local task examples, staged mock activity, file summaries, reload and ordinary-input boundary')
