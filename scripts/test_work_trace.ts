import {toolDetail} from '../packages/demo/conversation/tool-detail'
import assert from 'node:assert/strict'
import {DemoModel,STORAGE_KEY,type JobGroupTraceItem,type JobTraceItem,type StoragePort,type Task,type WorkTraceItem} from '../packages/demo/model'
import {ongoingWorkDuration,presentChatTurn,presentConversation} from '../packages/demo/conversation/presentation'
import {jobGroupCounts,jobGroupStatus,projectWorkTrace,summaryJobTarget,taskWorkGroups,toolIcon,workTraceBlocks,workTraceSummary} from '../packages/demo/conversation/work-trace'
import {contentWorkGroups,updateContentEvent,updateMediaGeneration} from '../packages/demo/conversation/content-stream'
import {mediaGenerationStatus,mediaGenerationTitle,validMediaGeneration,type MediaGenerationEvent} from '../packages/demo/conversation/media-generation'
import {applyImageGenerationCommand,imageGenerationCard,imageGenerationCounts,validImageGeneration,type ImageGenerationEvent} from '../packages/demo/conversation/image-generation'
import {createCanvasVideoSimulation,type CanvasVideoCommand} from '../packages/demo/conversation/canvas-video-generation'
import {toolDetailIcon,toolLabel,toolSkillPath} from '../packages/demo/conversation/tool-label'
import {connectorInspectionRows,connectorReviewChanges,validConnectorInspection,type ConnectorInspectionEvent} from '../packages/demo/conversation/connector-inspection'
import {validResourceAccess,type ResourceAccessEvent} from '../packages/demo/conversation/resource-access'
import {integrationResultId,validIntegrationRead,type IntegrationReadOutput} from '../packages/demo/conversation/integration-read'
import {jobTableCells,jobTableColumns,jobTableWindow} from '../packages/demo/conversation/job-group-table'
import {applyWideResearchCommand,validWideResearch,wideResearchCounts,type WideResearchEvent} from '../packages/demo/conversation/wide-research'
import {workspaceResource} from '../packages/demo/conversation/workspace-resources'
import {toolApprovalLabel,toolCanOpen,toolDisplayStatus,toolShowsActivity,validToolPresentation} from '../packages/demo/conversation/tool-presentation'
import {jobIsActive,jobIsWorking,jobStatusWord} from '../packages/demo/conversation/job-status'

assert.equal(ongoingWorkDuration([{status:'queued',at:0},{status:'running',at:1000},{status:'waitingAnswer',at:3000},{status:'running',at:7000}],10000),'已工作 6s','the live clock excludes the recorded wait')

let now=10000
const values=new Map<string,string>()
const storage:StoragePort={getItem:key=>values.get(key)??null,setItem:(key,value)=>{values.set(key,value)}}
const model=new DemoModel(storage,()=>now,false,false)
const id=await model.create('生成需求文档：整理输入与验收条件')
const task=()=>model.getSnapshot().tasks.find(item=>item.id===id)!
assert.equal(taskWorkGroups(task()).length,1)
assert.equal(presentChatTurn(model.getSnapshot(),task()).resultActions,false)
now+=2100;model.advance()
assert.equal(projectWorkTrace(task())[0].state,'running')
assert.equal(projectWorkTrace(task())[0].defaultVisibleIds.length,1,'the latest action remains visible while the earlier narrative stays in order')
await model.control('workstation','request')
const frozen=JSON.stringify(task().contentStream)
now+=10000;model.advance()
assert.equal(JSON.stringify(task().contentStream),frozen)
assert.equal(projectWorkTrace(task())[0].state,'waiting')
await model.control('workstation','release')
now+=2100;model.advance()
assert.deepEqual(projectWorkTrace(task()).map(group=>group.state),['running'])
assert.equal(projectWorkTrace(task())[0].defaultVisibleIds.length,1)
await model.stop(id)
assert.ok(!presentConversation(model.getSnapshot(),id).turns.at(-1)!.contents.some(item=>item.kind==='retry'),'stopped tasks continue through a new draft; only failures expose retry')
assert.deepEqual(projectWorkTrace(task()).map(group=>group.state),['stopped'])
assert.ok(projectWorkTrace(task())[0].items.length&&workTraceBlocks(projectWorkTrace(task())[0]).some(block=>block.type==='tools'&&block.canToggle),'interruption preserves the recorded activity through its disclosure')
const firstAttemptIds=task().contentStream!.items.map(item=>item.id)
const restored=new DemoModel(storage,()=>now,false,false)
await restored.retry(id)
const retry=()=>restored.getSnapshot().tasks.find(item=>item.id===id)!
assert.equal(retry().answer.text,'')
assert.equal(retry().answer.deliveryKind,'progress')
assert.ok(retry().contentStream!.items.every(item=>!firstAttemptIds.includes(item.id)))
now+=8100;restored.advance()
assert.equal(retry().status,'succeeded')
assert.equal(retry().answer.deliveryKind,'result')
assert.deepEqual(projectWorkTrace(retry()).map(group=>group.state),['completed'])
assert.ok(projectWorkTrace(retry()).every(group=>group.defaultVisibleIds.length===0&&workTraceBlocks(group).some(block=>block.type==='tools'&&block.canToggle)),'settled process collapses only after a final answer')
assert.ok(retry().answer.text?.length)
assert.equal(presentChatTurn(restored.getSnapshot(),retry()).resultActions,true)
restored.advance()
assert.equal(restored.getSnapshot().artifacts.filter(item=>item.taskId===id).length,1)

const failedId=await restored.create('生成失败恢复测试文档','developer','workstation',true)
now+=4100;restored.advance()
const failed=()=>restored.getSnapshot().tasks.find(item=>item.id===failedId)!
assert.equal(failed().status,'failed')
assert.ok(presentConversation(restored.getSnapshot(),failedId).turns.at(-1)!.contents.some(item=>item.kind==='retry'&&item.failed))
assert.deepEqual(projectWorkTrace(failed()).map(group=>group.state),['failed'])
assert.equal(failed().artifactId,undefined)
assert.ok(projectWorkTrace(failed())[0].items.some(item=>item.type==='tool'&&item.status==='failed'),'the failed action remains in the process history')
await restored.retry(failedId)
now+=8100;restored.advance()
assert.equal(failed().status,'succeeded')
assert.equal(restored.getSnapshot().artifacts.filter(item=>item.taskId===failedId).length,1)

const chatId=await restored.create('解释一下多个智能体如何分工协作？')
assert.deepEqual(taskWorkGroups(restored.getSnapshot().tasks.find(item=>item.id===chatId)!),[],'simple chat has no invented tool activity')
assert.equal(restored.getSnapshot().tasks.find(item=>item.id===chatId)!.delegations,undefined,'explaining collaboration does not request delegation')
now+=8100;restored.advance()
assert.equal(restored.getSnapshot().tasks.find(item=>item.id===chatId)!.artifactId,undefined)

const base:Task={...retry(),contentStream:structuredClone(retry().contentStream),answer:{...retry().answer,deliveryKind:'progress'}}
assert.ok(projectWorkTrace(base).at(-1)!.defaultVisibleIds.length,'ending without a final delivery must not hide the last activity')
assert.ok(workTraceBlocks(projectWorkTrace(base).at(-1)!).some(block=>block.type==='tools'&&block.visibleIds.length),'terminal progress snapshots retain the last completed tool as well as narration')
assert.ok(projectWorkTrace({...base,answer:{...base.answer,deliveryKind:'result',text:''}}).at(-1)!.defaultVisibleIds.length)
assert.deepEqual(projectWorkTrace({...base,contentStream:{schema:1,items:[]}}),[],'old snapshots need no trace field')
// Plan and process have one ordered live presentation; settled results stay readable.
const liveData=restored.getSnapshot(),liveTask=liveData.tasks.find(item=>item.id===id)!
const liveSnapshot={...liveData,tasks:liveData.tasks.map(item=>item.id===id?{...item,status:'running' as const}:item)}
const liveView=presentConversation(liveSnapshot,id)
assert.deepEqual(liveView.turns.at(-1)?.contents.map(item=>item.kind).slice(0,3),['activity','plan','text'])
assert.ok(presentConversation(liveData,id).work?.plan,'completed plan remains reachable through conversation resources')
assert.ok(!presentConversation(liveData,id).turns.at(-1)?.contents.some(item=>item.kind==='plan'))
assert.equal(taskWorkGroups(task())[0].items.find(item=>item.type==='tool')?.tool,'file')
const buildId=await restored.create('直接开发一个应用')
now+=8100;restored.advance()
const built=restored.getSnapshot().tasks.find(task=>task.id===buildId)!
const buildTools=taskWorkGroups(built).flatMap(group=>group.items).filter(item=>item.type==='tool')
const terminal=buildTools.find(item=>item.tool==='terminal')!
assert.equal(terminal.output?.kind,'terminal')
assert.equal(toolDetail(restored.getSnapshot(),buildId,{taskId:buildId,itemId:terminal.id})?.artifacts.length,0,'build logs do not claim preview resources')
const preview=buildTools.find(item=>item.tool==='browser')!
assert.equal(toolDetail(restored.getSnapshot(),buildId,{taskId:buildId,itemId:preview.id})?.artifacts[0].id,built.artifactId)
const savedTrace=storage.getItem(STORAGE_KEY)!,invalidTrace=JSON.parse(savedTrace)
invalidTrace.tasks.find((task:Task)=>task.id===buildId).contentStream.items.find((item:{tool:string})=>item.tool==='terminal').output={kind:'file',operation:'read',content:'wrong type'}
storage.setItem(STORAGE_KEY,JSON.stringify(invalidTrace))
assert.throws(()=>new DemoModel(storage,()=>now,false,false),'persisted tool payload must match its tool kind')
storage.setItem(STORAGE_KEY,savedTrace)
const pathTrace=JSON.parse(savedTrace)
const storedFile=pathTrace.tasks.find((task:Task)=>task.id===buildId).contentStream.items.find((item:{tool?:string})=>item.tool==='file')
assert.equal(storedFile.output.kind,'file')
storedFile.output.path='src/example.ts'
storage.setItem(STORAGE_KEY,JSON.stringify(pathTrace))
const restoredPath=new DemoModel(storage,()=>now,false,false)
assert.ok(restoredPath.getSnapshot().tasks.find(item=>item.id===buildId)?.contentStream?.items.some(item=>item.type==='tool'&&item.output?.kind==='file'&&item.output.path==='src/example.ts'),'a recorded file identity survives reload')
restoredPath.dispose()
storedFile.output.path=123
storage.setItem(STORAGE_KEY,JSON.stringify(pathTrace))
assert.throws(()=>new DemoModel(storage,()=>now,false,false),'a file identity must be a bounded string')
storage.setItem(STORAGE_KEY,savedTrace)
const raw=JSON.parse(storage.getItem(STORAGE_KEY)!)
raw.tasks.find((item:Task)=>item.id===id).answer.contents={schema:1,blocks:[{id:'old-content',type:'text',value:'旧轮次内容'}]}
raw.tasks.find((item:Task)=>item.id===id).suggestion={schema:1,id:'old-suggestion',commands:[{content:'旧轮次建议'}]}
storage.setItem(STORAGE_KEY,JSON.stringify(raw))
const retryStructured=new DemoModel(storage,()=>now,false,false)
await retryStructured.retry(id)
const fresh=retryStructured.getSnapshot().tasks.find(item=>item.id===id)!
assert.equal(fresh.answer.contents,undefined,'retry must not reveal a previous structured answer')
assert.equal(fresh.attemptHistory?.at(-1)?.answer.contents?.blocks[0].id,'old-content','the original attempt retains its own answer content')
assert.notEqual(fresh.answer,fresh.attemptHistory?.at(-1)?.answer,'retry owns a distinct answer entity')
assert.equal(fresh.suggestion,undefined)
model.dispose();restored.dispose();retryStructured.dispose()
console.log('PASS live public activity, pause/stop/failure, retry isolation, final delivery folding, legacy snapshots and chat-only boundaries')

const failureBeforeLatest:Task={...base,status:'running',contentStream:{schema:1,items:[{id:'narration',type:'chat',text:'Checking input'},
{id:'error',type:'tool',tool:'file',title:'Read input',status:'failed'},
{id:'test-boundary-1',type:'resource',file:{id:'test-file-1',name:'boundary.txt',type:'text/plain',size:0}},
{id:'next',type:'chat',text:'Waiting for recovery'}]}}
assert.deepEqual(projectWorkTrace(failureBeforeLatest)[0].defaultVisibleIds,[],'an earlier failed tool is no longer the live action')
assert.equal(projectWorkTrace(failureBeforeLatest)[0].state,'completed','a later process ends the earlier segment even when its final tool failed')
assert.ok(workTraceBlocks(projectWorkTrace(failureBeforeLatest)[0]).some(block=>block.type==='tools'&&block.canToggle&&block.items.some(item=>item.id==='error')),'the earlier failure remains reachable by expanding its batch')

const operations:Task={...base,contentStream:{schema:1,items:[{id:'search',type:'tool',tool:'browser',title:'Not inferred from this title',status:'succeeded',output:{kind:'browser',query:'reference',results:[]}},
{id:'page',type:'tool',tool:'browser',title:'Page',status:'succeeded',output:{kind:'browser',url:'https://example.com'}},
{id:'read',type:'tool',tool:'file',title:'Input',status:'succeeded',output:{kind:'file',path:'input.md',operation:'read',content:'input'}},
{id:'write',type:'tool',tool:'file',title:'Output',status:'succeeded',output:{kind:'file',path:'output.md',operation:'write',content:'output'}},
{id:'legacy',type:'tool',tool:'file',title:'Unknown operation',status:'succeeded'},
{id:'failed',type:'tool',tool:'terminal',title:'Failure',status:'failed'},
{id:'running',type:'tool',tool:'terminal',title:'Pending',status:'running'}]}}
assert.equal(workTraceSummary(operations),'已搜索 1 个查询 · 浏览了 1 个网页 · 读取了 1 个文件 · 编辑了 1 个文件 · 文件操作 1 次','only completed operations with saved semantics are counted')
assert.equal(workTraceSummary({...base,contentStream:{schema:1,items:[]}}),'','legacy tasks do not invent counts')
const operationItems=operations.contentStream!.items.filter(item=>item.type==='tool')
assert.deepEqual(operationItems.slice(0,5).map(toolIcon),['search','browser','tasks','edit','tasks'])
const mixedSummary:Task={...base,status:'succeeded',contentStream:{schema:1,items:[operationItems[0],
{id:'recorded',type:'tool',tool:'browser',title:'已搜索 3 个查询',status:'succeeded',summaryOnly:true},
operationItems[2]]}}
assert.equal(workTraceSummary(mixedSummary),'已搜索 1 个查询 · 已搜索 3 个查询 · 读取了 1 个文件','recorded aggregates retain their order between individual operations')
assert.deepEqual(workTraceBlocks(projectWorkTrace(mixedSummary)[0]).map(block=>block.type),['tools','recorded-summary','tools'],'a recorded aggregate separates individual tool batches')

// Narration separates tool batches and is never folded into their records.
const interleaved:Task={...operations,status:'running',contentStream:{schema:1,items:[{id:'intro',type:'chat',text:'先读取输入'},
operationItems[0],
operationItems[2],
{id:'next-narration',type:'chat',text:'继续验证'},
operationItems[5],
operationItems[6]]}}
const beforeProjection=JSON.stringify(interleaved)
assert.equal(projectWorkTrace(interleaved)[0].state,'running','a recovered tool failure must not mark a still-running group as failed')
const recovered:Task={...interleaved,status:'succeeded',answer:{text:'已完成',deliveryKind:'result'},contentStream:{schema:1,items:[operationItems[5],
{id:'after-error',type:'chat',text:'调整方式后继续'},
{...operationItems[2],id:'recovered-read'},{id:'recovered-answer',type:'answer'}]}}
assert.equal(projectWorkTrace(recovered)[0].state,'completed','a failed operation followed by a successful recovery must not make a successful turn look failed')
assert.ok(projectWorkTrace(recovered)[0].items.some(item=>item.type==='tool'&&item.status==='failed'),'recovery preserves the original failed tool')
const unfinishedTool:Task={...recovered,contentStream:{schema:1,items:[operationItems[6]]}}
assert.equal(projectWorkTrace(unfinishedTool)[0].state,'stopped','a successful turn must not turn an unfinished tool into a completed operation')
const unfinishedEarlier:Task={...recovered,contentStream:{schema:1,items:[operationItems[6],
{id:'test-boundary-1',type:'resource',file:{id:'test-file-1',name:'boundary.txt',type:'text/plain',size:0}},
operationItems[2]]}}
assert.equal(projectWorkTrace(unfinishedEarlier)[0].state,'stopped','a later group must not make an unfinished earlier tool look completed')
const unfinishedPeer:Task={...recovered,contentStream:{schema:1,items:[operationItems[6],
operationItems[2]]}}
assert.equal(projectWorkTrace(unfinishedPeer)[0].state,'stopped','a later successful peer must not mark an unfinished operation as completed')
const narrating:Task={...recovered,status:'running',answer:{...recovered.answer,deliveryKind:'progress'},contentStream:{schema:1,items:[...(recovered.contentStream!.items.slice(0,2))]}}
assert.equal(projectWorkTrace(narrating)[0].state,'running','narration following a failed operation remains active while the turn runs')
const liveFailure:Task={...interleaved,contentStream:{schema:1,items:[operationItems[5]]}}
assert.equal(projectWorkTrace(liveFailure)[0].state,'running','a failed current tool does not end a still-running turn')
assert.deepEqual(projectWorkTrace(liveFailure)[0].defaultVisibleIds,['failed'],'the failed tool remains visible while execution continues')
const liveCompletedTool:Task={...liveFailure,contentStream:{schema:1,items:[operationItems[2]]}}
assert.equal(projectWorkTrace(liveCompletedTool)[0].state,'running','the process does not finish merely because its latest tool finished')
assert.deepEqual(workTraceBlocks(projectWorkTrace(liveCompletedTool)[0]).filter(block=>block.type==='tools').flatMap(block=>block.type==='tools'?block.visibleIds:[]),['read'],'a completed latest tool remains visible until later activity arrives')
assert.deepEqual(projectWorkTrace(recovered)[0].defaultVisibleIds,[],'after final delivery failed tools remain in the collapsed history')
const endedSegment:Task={...liveCompletedTool,contentStream:{schema:1,items:[operationItems[2],{id:'following-resource',type:'resource',file:{id:'resource',name:'result.md',size:0,type:'text/markdown'}}]}}
assert.equal(projectWorkTrace(endedSegment)[0].state,'completed','a later resource separates the earlier completed process from the live frontier')
const endedNarration:Task={...endedSegment,contentStream:{schema:1,items:[{id:'prior-note',type:'chat',text:'已完成'}, {id:'later-resource',type:'resource',file:{id:'later',name:'result.md',size:0,type:'text/markdown'}}]}}
assert.equal(projectWorkTrace(endedNarration)[0].state,'completed','narration before a resource is no longer the active frontier')
const summaryOrder:Task={...base,status:'succeeded',contentStream:{schema:1,items:[{id:'cmd',type:'tool',tool:'terminal',title:'命令',status:'succeeded',output:{kind:'terminal',command:'pwd',output:'/tmp'}},
{id:'page-1',type:'tool',tool:'browser',title:'页面一',status:'succeeded',output:{kind:'browser',title:'页面',summary:'',url:'https://example.org/a'}},
{id:'page-2',type:'tool',tool:'browser',title:'同一页面',status:'succeeded',output:{kind:'browser',title:'页面',summary:'',url:'https://example.org/a'}},
{id:'read-1',type:'tool',tool:'file',title:'文件一',status:'succeeded',output:{kind:'file',operation:'read',path:'a.md',content:''}},
{id:'read-2',type:'tool',tool:'file',title:'同一文件',status:'succeeded',output:{kind:'file',operation:'read',path:'a.md',content:''}},
{id:'read-3',type:'tool',tool:'file',title:'文件二',status:'succeeded',output:{kind:'file',operation:'read',path:'b.md',content:''}},
{id:'query',type:'tool',tool:'browser',title:'搜索',status:'succeeded',output:{kind:'browser',title:'搜索',summary:'',query:'example'}}]}}
const summaryBlock=workTraceBlocks(projectWorkTrace(summaryOrder)[0]).find(block=>block.type==='tools')
assert.ok(summaryBlock?.type==='tools')
assert.equal(summaryBlock.summary,'已运行 1 个命令 · 浏览了 1 个网页 · 读取了 2 个文件','tool summaries use first-seen order, distinct resources and at most three categories')
const unknownFile:Task={...summaryOrder,contentStream:{schema:1,items:[...summaryOrder.contentStream!.items.filter(item=>item.type==='tool'&&item.tool==='file'),
{id:'missing-path',type:'tool',tool:'file',title:'旧读取',status:'succeeded',output:{kind:'file',operation:'read',content:''}}]}}
assert.equal(workTraceSummary(unknownFile),'读取 4 次','missing file identities retain operation counts without inventing unique files')
const attempted:Task={...base,status:'running',contentStream:{schema:1,items:[{id:'failed-command',type:'tool',tool:'terminal',title:'运行失败',status:'failed',output:{kind:'terminal',command:'false',output:'exit 1'}}]}}
assert.equal(workTraceSummary(attempted),'已运行 1 个命令','a recorded failed command still counts as an attempted action')
assert.equal(projectWorkTrace(attempted)[0].items[0].type==='tool'&&projectWorkTrace(attempted)[0].items[0].status,'failed','the attempted action retains its failure status')
const blocks=workTraceBlocks(projectWorkTrace(interleaved)[0])
assert.deepEqual(blocks.map(block=>block.type),['chat','tools','chat','tools'])
assert.deepEqual(blocks.map(block=>block.id),['intro','content-work:intro','next-narration','content-work:intro:failed'])
assert.deepEqual(blocks.filter(block=>block.type==='tools').map(block=>[block.summary,block.visibleIds,block.canToggle]),[
 ['已搜索 1 个查询 · 读取了 1 个文件',[],true],['',['running'],true],
],'older operations including failures remain accessible, while only the live action is visible')
assert.equal(JSON.stringify(interleaved),beforeProjection,'reading projections must never rewrite saved execution records')
const chatWithTools:Task={...interleaved,chatOnly:true,output:undefined,artifactId:undefined,development:undefined}
assert.equal(presentChatTurn(liveData,chatWithTools).activity.visible,true,'a chat turn with actual tool records retains its visible work process')
const waitingWithTools:Task={...chatWithTools,contentStream:{schema:1,items:[...chatWithTools.contentStream.items,{id:'question',type:'question',question:{schema:1,id:'question',prompt:'需要确认',options:[{id:'yes',label:'继续'}],multiple:false}}]}}
assert.equal(presentChatTurn(liveData,waitingWithTools).activity.visible,true,'waiting for an answer does not hide prior recorded work')
assert.deepEqual(workTraceBlocks(projectWorkTrace({...base,contentStream:{schema:1,items:[{id:'only',type:'chat',text:'正在整理'}]}})[0]),[{id:'only',type:'chat',text:'正在整理'}],'narration alone does not invent a tool disclosure')

const cardFlow:Task={...base,status:'running',contentStream:{schema:1,items:[{id:'before-card',type:'chat',text:'准备项目'},
{id:'first-tool',type:'tool',tool:'terminal',title:'初始化',status:'succeeded'},
{id:'project',type:'card',kind:'project',title:'项目',summary:'测试项目'},
{id:'blueprint',type:'card',kind:'blueprint',title:'蓝图',summary:'静态演示',items:['实现要求']},
{id:'after-card',type:'chat',text:'继续实现'},
{id:'second-tool',type:'tool',tool:'terminal',title:'执行',status:'running'}]}}
assert.deepEqual(workTraceBlocks(projectWorkTrace(cardFlow)[0]).map(block=>block.type),['chat','tools','card','card','chat','tools'],'cards split consecutive tools without changing event order')
assert.equal(projectWorkTrace(cardFlow)[0].items.find(item=>item.id==='blueprint')?.type,'card','project and blueprint retain stable event identities')
const activeCard:Task={...cardFlow,contentStream:{schema:1,items:[...(cardFlow.contentStream!.items.slice(0,3))]}}
assert.equal(projectWorkTrace(activeCard)[0].state,'running','a running task remains active after its latest item becomes a card')
const thoughtTask:Task={...base,status:'running',contentStream:{schema:1,items:[{id:'thinking',type:'thought',text:'**检查资料**\n\n读取已记录的内容。',streaming:true},{id:'then',type:'chat',text:'继续执行'}]}}
const thoughts=(task:Task)=>presentConversation({...liveData,tasks:liveData.tasks.map(item=>item.id===task.id?task:item)},task.id).turns.flatMap(turn=>turn.contents.filter(content=>content.kind==='thought'))
assert.equal(thoughts(thoughtTask)[0]?.active,true,'a recorded streaming thought is active while its turn runs')
assert.equal(thoughts({...thoughtTask,status:'succeeded'})[0]?.active,false,'a terminal turn cannot leave a stale thought animating')
for(const status of ['failed','cancelled'] as const)assert.equal(thoughts({...thoughtTask,status})[0]?.active,false,'a failed or stopped turn cannot leave a stale thought animating')
const updatedThought=structuredClone(thoughtTask.contentStream!)
updateContentEvent(updatedThought,{id:'thinking',type:'thought',text:'**检查资料**\n\n读取完成。',streaming:false})
assert.deepEqual(updatedThought.items.map(item=>item.id),['thinking','then'],'thought updates retain the event identity and order')
assert.equal(thoughts({...thoughtTask,contentStream:updatedThought})[0]?.active,false,'a completed thought stops its streaming presentation')
assert.equal(thoughts({...thoughtTask,contentStream:{schema:1,items:[{id:'legacy',type:'thought',text:'历史思考'}]}})[0]?.active,false,'older thoughts without an explicit streaming flag are not guessed to be active')
assert.equal(thoughts({...thoughtTask,contentStream:{schema:1,items:[{id:'empty',type:'thought',text:''}]}}).length,0,'an empty recorded thought produces no disclosure')
const summaryFlow:Task={...activeCard,contentStream:{schema:1,items:[
 {id:'before',type:'job-summary',jobId:'child',agent:'示例',content:'尚无对应记录'},
 {id:'job-event',type:'job',jobId:'child',kind:'agent',title:'整理资料',agent:'示例',status:'succeeded',detail:'本地任务'},
 {id:'break',type:'thought',text:'分隔过程'},
 {id:'__proto__',type:'job-summary',jobId:'child',agent:'示例',content:'已整理'},
 {id:'missing',type:'job-summary',jobId:'absent',agent:'示例',content:'未采集任务'},
]}}
const summaryGroups=projectWorkTrace(summaryFlow)
assert.equal(summaryJobTarget(summaryGroups[0],'before'),undefined,'a later child must not retroactively make an earlier summary clickable')
assert.equal(summaryJobTarget(summaryGroups[1],'__proto__'),'job-event','a summary resolves a unique earlier child across process segments')
assert.equal(summaryJobTarget(summaryGroups[1],'missing'),undefined,'a missing child remains noninteractive')
const ambiguousSummary=structuredClone(summaryFlow)
ambiguousSummary.contentStream!.items.push({id:'second-job',type:'job',jobId:'child',kind:'agent',title:'另一任务',agent:'示例',status:'succeeded',detail:'不同记录'})
assert.equal(summaryJobTarget(projectWorkTrace(ambiguousSummary)[1],'__proto__'),undefined,'ambiguous child identities never resolve to another event')
const jobGroup:JobGroupTraceItem={id:'parallel',type:'job-group',title:'并行整理资料',pageSize:1,jobs:[{id:'job-a',type:'job',jobId:'a',kind:'agent',title:'整理要求',agent:'甲',status:'succeeded',detail:'完成要求',activity:[{id:'child-note',type:'chat',text:'先检查输入'},{id:'child-read',type:'tool',tool:'file',title:'读取材料',status:'running'}]},{id:'job-b',type:'job',jobId:'b',kind:'exec',title:'检查资料',agent:'乙',status:'failed',detail:'检查失败'},{id:'job-c',type:'job',jobId:'c',kind:'agent',title:'复核资料',agent:'丙',status:'running',detail:'正在复核',stopAllowed:true}]}
const childStream={schema:1 as const,items:[structuredClone(jobGroup)]}
const updatedGroup=structuredClone(jobGroup),childTool=updatedGroup.jobs[0].activity![1]
if(childTool.type!=='tool')throw new Error('expected child tool')
childTool.status='succeeded';updatedGroup.jobs[0].activity!.push({id:'child-end',type:'chat',text:'材料已核对'})
updateContentEvent(childStream,updatedGroup)
assert.deepEqual(childStream.items[0].jobs[0].activity?.map(event=>event.id),['child-note','child-read','child-end'],'child status updates retain event order and append later records')
const reorderedGroup=structuredClone(updatedGroup);reorderedGroup.jobs[0].activity!.reverse()
assert.throws(()=>updateContentEvent(childStream,reorderedGroup),'child events cannot be reordered or replaced by another identity')
const identifiedGroup={...structuredClone(jobGroup),identity:{parentJobId:'parent',groupKey:'group'}}
const identifiedStream={schema:1 as const,items:[identifiedGroup]}
assert.throws(()=>updateContentEvent(identifiedStream,{...identifiedGroup,identity:{...identifiedGroup.identity,groupKey:'other'}}),'a group update cannot switch to another parent/group identity')
const grouped:Task={...base,contentStream:{schema:1,items:[{id:'narration',type:'chat',text:'准备'},jobGroup,{id:'group-summary',type:'job-summary',jobId:'b',agent:'乙',content:'失败信息'}]}}
const groupProjection=projectWorkTrace(grouped)[0]
assert.equal(groupProjection.state,'running','a running child keeps the group active')
assert.deepEqual(workTraceBlocks(groupProjection).map(item=>item.type),['chat','job-group','job-summary'],'parallel jobs keep their position in the ordered stream')
assert.deepEqual(jobGroupCounts(jobGroup),{total:3,done:2,failed:1})
assert.equal(jobGroupStatus(jobGroup),'running','a running child makes its group run')
assert.equal(jobGroupStatus({...jobGroup,parentStatus:'paused'}),'paused','an explicit paused parent has priority over its children')
assert.equal(jobGroupStatus({...jobGroup,jobs:jobGroup.jobs.slice(0,2)}),'succeeded','a finished group may contain individual failures')
assert.equal(jobGroupStatus({...jobGroup,jobs:[{...jobGroup.jobs[0],status:'stopped'}]}),'stopped','a stopped child makes a finished group stopped')
assert.equal(jobGroupStatus({...jobGroup,jobs:jobGroup.jobs.slice(0,2),loadState:'loading'}),'pending','partially loaded rows cannot prove a group has finished')
const waitingJobs=(['pending','queued','paused'] as const).map(status=>({...jobGroup.jobs[2],id:'job-'+status,jobId:status,status,stopAllowed:false}))
assert.deepEqual(jobGroupCounts({...jobGroup,jobs:[...jobGroup.jobs,...waitingJobs]}),{total:6,done:2,failed:1},'waiting and paused jobs are not counted as finished')
for(const job of waitingJobs){
 const waitingTask:Task={...base,status:'running',contentStream:{schema:1,items:[job]}}
 assert.equal(projectWorkTrace(waitingTask)[0].state,'waiting',job.status+' remains waiting')
 assert.equal(projectWorkTrace(waitingTask)[0].statusLabel,{pending:'待处理',queued:'排队中',paused:'已暂停'}[job.status],'the waiting reason is not mislabeled as human intervention')
 assert.equal(jobIsActive(job.status),true)
 assert.equal(jobIsWorking(job.status),job.status!=='paused')
}
assert.deepEqual(waitingJobs.map(job=>jobStatusWord(job.status)),['jobPending','jobQueued','jobPaused'])
const statusStream:{schema:1;items:JobTraceItem[]}={schema:1,items:[structuredClone(waitingJobs[0])]}
for(const status of ['queued','running','paused','succeeded'] as const)updateContentEvent(statusStream,{...statusStream.items[0],status})
assert.equal(statusStream.items[0].id,'job-pending','status updates retain the child event identity')
assert.equal(statusStream.items[0].status,'succeeded')
assert.equal(summaryJobTarget(groupProjection,'group-summary'),'job-b','a summary can locate its unique child inside the group')
const schema=JSON.stringify({properties:{name:{type:'string'},count:{type:'number'}}})
const results=jobGroup.jobs.map((job,index)=>({...job,resultSchema:schema,resultPreview:index===0?' {"name":"报告","count":3} ':index===1?'not-json':'{"name":"待办"}',resultPreviewTruncated:index===1}))
assert.deepEqual(jobTableColumns(results),['name','count'],'matching recorded schema determines columns')
assert.deepEqual(jobTableCells(results[0],['name','count']).map(cell=>cell.text),['报告','3'])
assert.equal(jobTableCells({...results[1],status:'succeeded'},['name'])[0].hint,'too-large','an invalid truncated result is not presented as complete')
assert.equal(jobTableColumns([{...results[0],resultSchema:'other'},results[1]]),undefined,'unlike schemas do not invent a uniform output')
assert.deepEqual(jobTableWindow(60,1000),{start:0,end:60,top:0,bottom:0},'60 rows remain fully rendered')
assert.ok(jobTableWindow(100,3500).end===100&&jobTableWindow(100,3500).start>60,'virtualized rows remain reachable at the end')
const single=structuredClone(jobGroup);single.jobs=single.jobs.slice(0,1)
assert.equal(workTraceBlocks({...groupProjection,items:[single]})[0].id,'job-a','a one-child group renders as its child without changing its identity')
assert.equal(workTraceBlocks({...groupProjection,items:[{...single,loadState:'loading'}]})[0].type,'job-group','one loaded child is not proof that a partially loaded group has only one child')
const updates=structuredClone(grouped.contentStream!)
updateContentEvent(updates,{...jobGroup,jobs:jobGroup.jobs.map(job=>job.id==='job-c'?{...job,status:'succeeded'}:job)})
assert.equal(updates.items[1].id,'parallel','status updates retain event order and identity')
assert.throws(()=>updateContentEvent(updates,{...jobGroup,jobs:[jobGroup.jobs[1],jobGroup.jobs[0]]}),'updates cannot exchange or remove recorded child identities')
const scholar={id:'scholar',type:'tool' as const,tool:'browser' as const,title:'检索公开论文',status:'running' as const,presentation:{source:'search_scholar' as const,detailAvailable:false,approval:{state:'denied' as const,reason:'本地拒绝'}}}
assert.equal(validToolPresentation(scholar.presentation),true)
assert.equal(toolIcon(scholar),'bookOpen');assert.equal(toolDetailIcon(scholar),'bookOpen')
assert.equal(toolCanOpen(scholar),false,'explicitly unavailable details are not clickable')
assert.equal(toolShowsActivity(scholar,'running'),false,'a denied operation cannot continue to look active')
assert.equal(toolDisplayStatus(scholar,'running'),'denied');assert.equal(toolApprovalLabel(scholar),'toolDenied')
assert.equal(toolCanOpen({...scholar,status:'failed'}),true,'a failed operation can expose its recorded error detail')
assert.equal(toolCanOpen({...scholar,presentation:undefined}),true,'older records retain their prior affordance')
assert.equal(toolIcon({...scholar,presentation:{source:'search_image'}}),'image')
assert.equal(toolIcon({...scholar,presentation:{source:'browser',operation:'browser_console_exec'}}),'terminal')
assert.equal(toolIcon({...scholar,presentation:{source:'mcp',operation:'visualization'}}),'artifacts')
assert.equal(validToolPresentation({source:'search',operation:'browser_console_exec'}),false,'browser-only operations cannot be assigned to another source')
const toolStream={schema:1 as const,items:[scholar]}
assert.throws(()=>updateContentEvent(toolStream,{...scholar,presentation:{...scholar.presentation,source:'search_image'}}),'a tool update cannot silently change recorded source identity')
updateContentEvent(toolStream,{...scholar,presentation:{...scholar.presentation,detailAvailable:true}})
assert.equal(toolStream.items[0].id,'scholar','a detail update keeps its original event identity')
const toolSnapshot=JSON.parse(savedTrace),toolTask=toolSnapshot.tasks.find((item:Task)=>item.id===id)
toolTask.contentStream={schema:1,items:[scholar]}
const toolValues=new Map([[STORAGE_KEY,JSON.stringify(toolSnapshot)]]),toolModel=new DemoModel({getItem:key=>toolValues.get(key)??null,setItem:(key,value)=>{toolValues.set(key,value)}},()=>now,false,false)
assert.equal(toolDetail(toolModel.getSnapshot(),id,{taskId:id,attempt:toolTask.attempt,itemId:'scholar'}),undefined,'unavailable tool details do not enter workspace navigation')
toolModel.dispose()
const research:WideResearchEvent={id:'research',type:'wide-research',actionId:'research-action',title:'并行查阅资料',status:'need_accept',estimatedCost:{min:12,max:20},tasks:[{id:'a',index:0,title:'资料一',sessionId:'session-a',status:'running',steps:['开始']},{id:'b',index:1,title:'资料二',sessionId:'session-b',status:'error',error:'本地模拟失败'}]}
assert.equal(validWideResearch(research),true)
assert.equal(validWideResearch({...research,limit:{current:3,max:5,upgrade:true}}),true,'a recorded concurrent limit may offer a local upgrade hint')
assert.equal(validWideResearch({...research,limit:{current:6,max:5}}),false,'the current concurrency cannot exceed its limit')
assert.equal(validWideResearch({...research,limit:{current:3,max:5,upgrade:'yes'}}),false,'upgrade hint must be boolean')
assert.equal(validWideResearch({...research,tasks:[research.tasks[0],{...research.tasks[1],index:0}]}),false,'duplicate subtask indices are rejected')
assert.equal(validWideResearch({...research,tasks:[{...research.tasks[0],cover:'https://example.invalid/image.png'}]}),false,'a research cover must be bounded local image data')
assert.deepEqual(wideResearchCounts(research),{finished:1,total:2})
const researchStream={schema:1 as const,items:[research]}
assert.throws(()=>updateContentEvent(researchStream,{...research,tasks:[research.tasks[1],research.tasks[0]]}),'subtask order and identity cannot be replaced by an update')
assert.throws(()=>applyWideResearchCommand({...research,readOnly:true},{type:'start'}),'read-only research cannot start')
assert.throws(()=>applyWideResearchCommand({...research,owner:false},{type:'start',autoStart:true}),'another owner cannot record an automatic-start choice')
const autoResearch=structuredClone(research);applyWideResearchCommand(autoResearch,{type:'start',autoStart:true})
assert.equal(autoResearch.status,'running');assert.equal(autoResearch.autoStart,true);assert.deepEqual(autoResearch.tasks,research.tasks,'the local automatic-start choice does not execute subtasks')
assert.equal(validWideResearch(autoResearch),true);assert.equal(validWideResearch({...research,autoStart:true}),false,'an unaccepted event cannot already contain an automatic-start decision')
assert.throws(()=>applyWideResearchCommand(structuredClone(research),{type:'start',autoStart:false} as unknown as Parameters<typeof applyWideResearchCommand>[1]),'invalid automatic-start payloads are rejected')
const skippedResearch=structuredClone(research);applyWideResearchCommand(skippedResearch,{type:'skip'})
assert.equal(skippedResearch.status,'interrupted');assert.equal(skippedResearch.skipped,true);assert.deepEqual(skippedResearch.tasks,research.tasks,'skip does not fabricate subtask results')
assert.throws(()=>applyWideResearchCommand(skippedResearch,{type:'start'}),'skipped research cannot start from a stale confirmation')
assert.equal(validWideResearch({...research,skipped:true}),false,'skip marker belongs only to the interrupted event')

const researchSnapshot=JSON.parse(savedTrace),researchTask=researchSnapshot.tasks.find((item:Task)=>item.id===id)
researchTask.contentStream={schema:1,items:[research]};researchTask.status='succeeded'
const researchValues=new Map([[STORAGE_KEY,JSON.stringify(researchSnapshot)]]),researchStorage={getItem:(key:string)=>researchValues.get(key)??null,setItem:(key:string,value:string)=>{researchValues.set(key,value)}}
const researchModel=new DemoModel(researchStorage,()=>now,false,false),researchSelection={taskId:id,attempt:researchTask.attempt,itemId:'research'}
assert.equal(toolDetail(researchModel.getSnapshot(),id,researchSelection)?.wideResearch?.title,'并行查阅资料','workspace reader resolves its own recorded research event')
assert.equal(workspaceResource(researchModel.getSnapshot(),id,{kind:'tool',selection:researchSelection})?.label,'广度研究')
await researchModel.updateWorkCard(id,researchTask.attempt,'research',{kind:'wide-research',childId:'research',command:{type:'start'}})
await researchModel.updateWorkCard(id,researchTask.attempt,'research',{kind:'wide-research',childId:'research',command:{type:'pause'}})
await researchModel.updateWorkCard(id,researchTask.attempt,'research',{kind:'wide-research',childId:'research',command:{type:'retry',taskId:'b'}})
await researchModel.updateWorkCard(id,researchTask.attempt,'research',{kind:'wide-research',childId:'research',command:{type:'resume'}})
const savedResearch=toolDetail(researchModel.getSnapshot(),id,researchSelection)?.wideResearch
assert.equal(savedResearch?.status,'running');assert.equal(savedResearch?.tasks[1].status,'running')
await assert.rejects(()=>researchModel.updateWorkCard(id,researchTask.attempt,'research',{kind:'wide-research',childId:'research',command:{type:'retry',taskId:'b'}}),'retry cannot operate on an already running subtask')
await assert.rejects(()=>researchModel.updateWorkCard(id,researchTask.attempt+1,'research',{kind:'wide-research',childId:'research',command:{type:'pause'}}),'another attempt cannot change the recorded research')
researchModel.dispose()
const skill={id:'skill-read',type:'tool' as const,tool:'file' as const,title:'读取文件',status:'running' as const,skill:{name:'ui-iteration',owner:'team' as const,duplicateName:true}}
assert.equal(toolLabel(skill),'加载技能“ui-iteration”（团队版本）')
assert.equal(toolIcon(skill),'bookOpen')
assert.equal(toolDetailIcon(skill),'bookOpen')
assert.equal(toolLabel({...skill,skill:undefined}),'读取文件','a normal file name never invents a skill event')
assert.equal(toolDetailIcon({...skill,skill:undefined}),'tasks','ordinary file details retain their existing icon')
const skillStream={schema:1 as const,items:[skill]}
updateContentEvent(skillStream,{...skill,status:'succeeded',output:{kind:'file',operation:'read',path:'/skills/ui-iteration/SKILL.md',content:'# 本地技能'}})
assert.equal(skillStream.items[0].id,'skill-read','loading and completed skill states share one event identity')
assert.equal(toolSkillPath(skillStream.items[0]),'/skills/ui-iteration/SKILL.md')
assert.throws(()=>updateContentEvent(skillStream,{...skill,skill:{...skill.skill,name:'other'}}),'a recorded event cannot change skill identity')
const persistedGroup=JSON.parse(savedTrace),groupTask=persistedGroup.tasks.find((item:Task)=>item.id===id)
groupTask.contentStream={schema:1,items:[{...jobGroup,loadState:'error'}]}
storage.setItem(STORAGE_KEY,JSON.stringify(persistedGroup))
const restoredGroup=new DemoModel(storage,()=>now,false,false)
assert.equal(restoredGroup.getSnapshot().tasks.find(item=>item.id===id)?.contentStream?.items[0].type,'job-group','a grouped event survives reload')
const savedGroup=restoredGroup.getSnapshot().tasks.find(item=>item.id===id)?.contentStream?.items[0]
assert.deepEqual(savedGroup?.type==='job-group'&&savedGroup.jobs[0].activity?.map(event=>event.type),['chat','tool'],'typed child events survive reload')
const malformedChild=structuredClone(persistedGroup)
malformedChild.tasks.find((item:Task)=>item.id===id).contentStream.items[0].jobs[0].activity[0].type='job'
assert.throws(()=>new DemoModel({getItem:()=>JSON.stringify(malformedChild),setItem:()=>{}},()=>now,false,false),'nested child jobs are rejected')
const malformedStop=structuredClone(persistedGroup)
malformedStop.tasks.find((item:Task)=>item.id===id).contentStream.items[0].jobs[2].stopAllowed='true'
assert.throws(()=>new DemoModel({getItem:()=>JSON.stringify(malformedStop),setItem:()=>{}},()=>now,false,false),'stop permission must be a boolean')
const oversizedResult=structuredClone(persistedGroup)
oversizedResult.tasks.find((item:Task)=>item.id===id).contentStream.items[0].jobs[0].completionMarkdown='x'.repeat(20001)
assert.throws(()=>new DemoModel({getItem:()=>JSON.stringify(oversizedResult),setItem:()=>{}},()=>now,false,false),'a saved child completion is bounded')
await restoredGroup.updateWorkCard(id,groupTask.attempt,'parallel',{kind:'job-group',childId:'parallel',command:'retry'})
const retried=restoredGroup.getSnapshot().tasks.find(item=>item.id===id)?.contentStream?.items[0]
assert.equal(retried?.type==='job-group'&&retried.loadState,undefined,'the local retry reveals the already-recorded children')
await assert.rejects(()=>restoredGroup.updateWorkCard(id,groupTask.attempt,'parallel',{kind:'job-group',childId:'parallel',command:'retry'}),'a resolved retry cannot be replayed')
await assert.rejects(()=>restoredGroup.updateWorkCard(id,groupTask.attempt+1,'parallel',{kind:'job-group',childId:'parallel',command:'retry'}),'another attempt cannot modify the group')
await assert.rejects(()=>restoredGroup.updateWorkCard(id,groupTask.attempt,'job-c',{kind:'job-stop',childId:'job-c',jobId:'other'}),'the stop action must identify the recorded job')
await assert.rejects(()=>restoredGroup.updateWorkCard(id,groupTask.attempt,'job-a',{kind:'job-stop',childId:'job-a',jobId:'a'}),'a finished job without explicit permission cannot be stopped')
await assert.rejects(()=>restoredGroup.updateWorkCard(id,groupTask.attempt+1,'job-c',{kind:'job-stop',childId:'job-c',jobId:'c'}),'another attempt cannot stop the job')
await restoredGroup.updateWorkCard(id,groupTask.attempt,'job-c',{kind:'job-stop',childId:'job-c',jobId:'c'})
const childStopped=restoredGroup.getSnapshot().tasks.find(item=>item.id===id)?.contentStream?.items[0]
assert.equal(childStopped?.type==='job-group'&&childStopped.jobs[2].status,'stopped','stopping a grouped child updates its original event')
assert.equal(childStopped?.type==='job-group'&&childStopped.jobs[0].status,'succeeded','stopping a child leaves its siblings unchanged')
await assert.rejects(()=>restoredGroup.updateWorkCard(id,groupTask.attempt,'job-c',{kind:'job-stop',childId:'job-c',jobId:'c'}),'a terminal child cannot be stopped twice')
const stoppedReload=new DemoModel(storage,()=>now,false,false),stoppedReloadEvent=stoppedReload.getSnapshot().tasks.find(item=>item.id===id)?.contentStream?.items[0]
assert.equal(stoppedReloadEvent?.type==='job-group'&&stoppedReloadEvent.jobs[2].status,'stopped','the stopped child remains stopped after reload')
stoppedReload.dispose()
restoredGroup.dispose()
const stopGroupSnapshot=JSON.parse(savedTrace),stopGroupTask=stopGroupSnapshot.tasks.find((item:Task)=>item.id===id)
stopGroupTask.contentStream={schema:1,items:[{...jobGroup,identity:{parentJobId:'parent',groupKey:'group'},stopAllowed:true,jobs:[...jobGroup.jobs,...waitingJobs]},{id:'another-group',type:'job-group',title:'其他任务',jobs:[{...jobGroup.jobs[2],id:'other-child',jobId:'other'}]}]}
const groupValues=new Map([[STORAGE_KEY,JSON.stringify(stopGroupSnapshot)]]),groupStorage={getItem:(key:string)=>groupValues.get(key)??null,setItem:(key:string,value:string)=>{groupValues.set(key,value)}}
const groupModel=new DemoModel(groupStorage,()=>now,false,false),groupAction={kind:'job-group-stop' as const,childId:'parallel',parentJobId:'parent',groupKey:'group'}
await assert.rejects(()=>groupModel.updateWorkCard(id,stopGroupTask.attempt,'parallel',{...groupAction,groupKey:'other'}),'a group stop must use the recorded group key')
await assert.rejects(()=>groupModel.updateWorkCard(id,stopGroupTask.attempt+1,'parallel',groupAction),'another attempt cannot stop the group')
await assert.rejects(()=>groupModel.updateWorkCard(id,stopGroupTask.attempt,'another-group',{...groupAction,childId:'another-group'}),'groups without explicit permission cannot be stopped')
await groupModel.updateWorkCard(id,stopGroupTask.attempt,'parallel',groupAction)
const groupAfter=groupModel.getSnapshot().tasks.find(item=>item.id===id)?.contentStream?.items
assert.deepEqual(groupAfter?.[0].type==='job-group'&&groupAfter[0].jobs.map(job=>job.status),['succeeded','failed','stopped','stopped','stopped','stopped'],'a group stop leaves completed and failed children intact')
assert.equal(groupAfter?.[1].type==='job-group'&&groupAfter[1].jobs[0].status,'running','the other group is unaffected')
await assert.rejects(()=>groupModel.updateWorkCard(id,stopGroupTask.attempt,'parallel',groupAction),'a stopped group cannot be stopped twice')
const reloadedGroupModel=new DemoModel(groupStorage,()=>now,false,false)
assert.equal(reloadedGroupModel.getSnapshot().tasks.find(item=>item.id===id)?.contentStream?.items[0].type==='job-group'&&jobGroupStatus(reloadedGroupModel.getSnapshot().tasks.find(item=>item.id===id)!.contentStream!.items[0] as JobGroupTraceItem),'stopped','group stop survives refresh')
reloadedGroupModel.dispose();groupModel.dispose()
stopGroupTask.contentStream.items[0].loadState='loading';groupStorage.setItem(STORAGE_KEY,JSON.stringify(stopGroupSnapshot))
const partialGroupModel=new DemoModel(groupStorage,()=>now,false,false)
await assert.rejects(()=>partialGroupModel.updateWorkCard(id,stopGroupTask.attempt,'parallel',groupAction),'partially loaded groups cannot assert the state of unseen children')
partialGroupModel.dispose()
groupTask.status='running';groupTask.answer.text='';groupTask.answer.deliveryKind='progress';groupTask.contentStream={schema:1,items:[{...jobGroup,parentStatus:'pending',jobs:[...jobGroup.jobs,...waitingJobs]},{id:'stoppable-video',type:'media-generation',generationId:'stop-video',mediaType:'video',status:'running',canvas:{imageEventId:'stoppable-images',shape:{x:0,y:0,width:180,height:120},phase:'generating'}},{id:'stoppable-images',type:'image-generation',images:[{id:'running-image',status:'running',canvasPhase:'generating',canvasShape:{x:0,y:0,width:180,height:120}},{id:'failed-image',status:'failed'}]}]}
storage.setItem(STORAGE_KEY,JSON.stringify(persistedGroup))
const stoppableGroup=new DemoModel(storage,()=>now,false,false)
await assert.rejects(()=>stoppableGroup.updateWorkCard(id,groupTask.attempt,'job-pending',{kind:'job-stop',childId:'job-pending',jobId:'pending'}),'an active child without explicit permission cannot be stopped individually')
await stoppableGroup.stop(id)
const stoppedGroup=stoppableGroup.getSnapshot().tasks.find(item=>item.id===id)?.contentStream?.items[0]
assert.equal(stoppedGroup?.type==='job-group'&&stoppedGroup.jobs[2].status,'stopped','stopping a turn stops each running local child without changing completed or failed children')
assert.deepEqual(stoppedGroup?.type==='job-group'&&stoppedGroup.jobs.slice(3).map(job=>job.status),['stopped','stopped','stopped'],'stopping includes pending, queued and paused local children')
assert.equal(stoppedGroup?.type==='job-group'&&stoppedGroup.parentStatus,'stopped','stopping also ends the recorded active parent status')
assert.equal(stoppedGroup?.type==='job-group'&&stoppedGroup.jobs[0].status,'succeeded')
assert.equal(stoppedGroup?.type==='job-group'&&stoppedGroup.jobs[1].status,'failed')
const stoppedMedia=stoppableGroup.getSnapshot().tasks.find(item=>item.id===id)?.contentStream?.items[1]
assert.equal(stoppedMedia?.type==='media-generation'&&stoppedMedia.status,'stopped','stopping the local turn ends its running simulated media item')
assert.equal(stoppedMedia?.type==='media-generation'&&stoppedMedia.canvas?.phase,undefined,'stopping removes the video generating phase')
const stoppedImages=stoppableGroup.getSnapshot().tasks.find(item=>item.id===id)?.contentStream?.items[2]
assert.equal(stoppedImages?.type==='image-generation'&&stoppedImages.images[0].status,'stopped')
assert.equal(stoppedImages?.type==='image-generation'&&stoppedImages.images[0].canvasPhase,undefined,'stopping removes the generation-only canvas phase')
assert.equal(stoppedImages?.type==='image-generation'&&stoppedImages.images[1].status,'failed','stopping does not rewrite a previously failed image')
stoppableGroup.dispose()
groupTask.contentStream={schema:1,items:[jobGroup]}
groupTask.contentStream.items.push({...jobGroup.jobs[0]})
storage.setItem(STORAGE_KEY,JSON.stringify(persistedGroup))
assert.throws(()=>new DemoModel(storage,()=>now,false,false),'a child event id cannot collide with another event')
groupTask.contentStream={schema:1,items:[{...skill,status:'succeeded',output:{kind:'file',operation:'read',path:'/skills/ui-iteration/SKILL.md',content:'# 本地技能'}}]}
storage.setItem(STORAGE_KEY,JSON.stringify(persistedGroup))
const restoredSkill=new DemoModel(storage,()=>now,false,false)
assert.equal(restoredSkill.getSnapshot().tasks.find(item=>item.id===id)?.contentStream?.items[0].type,'tool','skill metadata survives reload')
restoredSkill.dispose()
groupTask.contentStream.items[0].output.operation='write'
storage.setItem(STORAGE_KEY,JSON.stringify(persistedGroup))
assert.throws(()=>new DemoModel(storage,()=>now,false,false),'a skill read cannot masquerade as a file write')
const inspected:ConnectorInspectionEvent={id:'connector-read',type:'connector-inspection',connectors:[{id:'example-mcp',name:'示例连接器',kind:'mcp',enabled:true,endpoint:'https://example.invalid/mcp',tools:{status:'available',items:[{name:'lookup',description:'查询示例'}]},secrets:{status:'available',items:[{name:'示例变量',kind:'环境变量'}]}}]}
assert.equal(validConnectorInspection(inspected),true)
const connectorStream={schema:1 as const,items:[inspected]}
assert.throws(()=>updateContentEvent(connectorStream,{...inspected,connectors:[{...inspected.connectors[0],id:'another'}]}),'a connector inspection update cannot replace recorded identities')
assert.equal(connectorInspectionRows(inspected.connectors[0]).find(row=>row.id==='status')?.value,'已启用')
const reviewed:ConnectorInspectionEvent={id:'connector-review',type:'connector-inspection',connectors:[{id:'example-mcp',name:'示例连接器',kind:'mcp',enabled:true,endpoint:'https://example.invalid/mcp',review:{operation:'update',resultChip:'已应用',resultChipTone:'positive',changes:[{label:'服务地址',operation:'update',oldValue:'https://example.invalid/old',newValue:'https://example.invalid/mcp'},{label:'描述',operation:'create',newValue:'新增示例'},{label:'旧令牌',operation:'delete',oldValue:'legacy'}],notice:'仅本地记录，未查询连接器'}}]}
assert.equal(validConnectorInspection(reviewed),true)
assert.deepEqual(connectorReviewChanges(reviewed.connectors[0]).map(row=>({label:row.label,operation:row.operation,oldValue:row.oldValue,newValue:row.newValue})),[{label:'服务地址',operation:'update',oldValue:'https://example.invalid/old',newValue:'https://example.invalid/mcp'},{label:'描述',operation:'create',oldValue:undefined,newValue:'新增示例'},{label:'旧令牌',operation:'delete',oldValue:'legacy',newValue:undefined}],'review changes project old→new per operation and hide absent values')
assert.equal(validConnectorInspection({...reviewed,connectors:[{...reviewed.connectors[0],review:{...reviewed.connectors[0].review!,operation:'replace'}}]}),false,'a review operation must be create, update or delete')
assert.equal(validConnectorInspection({...reviewed,connectors:[{...reviewed.connectors[0],review:{changes:[{label:'空变更'}]}}]}),false,'a change without old or new value is not a recorded diff')
assert.equal(validConnectorInspection({...reviewed,connectors:[{...reviewed.connectors[0],review:{changes:[{label:'空值变更',operation:'update',oldValue:'',newValue:''}]}}]}),true,'an empty string value records as None rather than rejecting')
const inspectionFlow:Task={...base,contentStream:{schema:1,items:[{id:'before-inspection',type:'chat',text:'开始检查'},inspected,{id:'after-inspection',type:'chat',text:'检查完成'}]}}
assert.deepEqual(workTraceBlocks(projectWorkTrace(inspectionFlow)[0]).map(block=>block.type),['chat','connector-inspection','chat'],'the connector snapshot keeps its recorded event position')
groupTask.contentStream={schema:1,items:[inspected]}
storage.setItem(STORAGE_KEY,JSON.stringify(persistedGroup))
const restoredInspection=new DemoModel(storage,()=>now,false,false)
assert.equal(restoredInspection.getSnapshot().tasks.find(item=>item.id===id)?.contentStream?.items[0].type,'connector-inspection','the inspection snapshot survives reload independently of current connections')
restoredInspection.dispose()
groupTask.contentStream.items[0].connectors[0].endpoint='https://example.invalid/?key=not-a-real-key'
storage.setItem(STORAGE_KEY,JSON.stringify(persistedGroup))
assert.throws(()=>new DemoModel(storage,()=>now,false,false),'inspection URLs cannot contain credentials or query parameters')
groupTask.contentStream.items[0].connectors[0].endpoint='https://example.invalid/mcp'
groupTask.contentStream.items[0].connectors[0].secrets.items[0].value='not-a-real-secret'
storage.setItem(STORAGE_KEY,JSON.stringify(persistedGroup))
assert.throws(()=>new DemoModel(storage,()=>now,false,false),'the inspection snapshot contains secret names and kinds, never values')
const knowledge:ResourceAccessEvent={id:'knowledge-read',type:'resource-access',resourceType:'knowledge',brief:'查阅知识资料',resources:[{id:'source-1',title:'本地记录一'},{id:'source-2',title:'本地记录二'}]}
const dataApi:ResourceAccessEvent={id:'data-api-read',type:'resource-access',resourceType:'data_api',brief:'查询数据',quota:'exhausted',resources:[{id:'data-1',title:'虚构数据',provider:'本地模拟'}]}
assert.equal(validResourceAccess(knowledge),true)
assert.equal(validResourceAccess(dataApi),true)
const resourceStream={schema:1 as const,items:[knowledge]}
assert.throws(()=>updateContentEvent(resourceStream,{...knowledge,resourceType:'data_api'}),'resource event identity cannot change its type')
assert.throws(()=>updateContentEvent(resourceStream,{...knowledge,resources:[knowledge.resources[1]]}),'resource updates cannot silently replace or reorder prior identities')
assert.equal(validResourceAccess({...knowledge,quota:'exhausted'}),false,'a data API quota is not attributed to a knowledge list')
assert.equal(validResourceAccess({...knowledge,resources:[knowledge.resources[0],knowledge.resources[0]]}),false,'each recorded resource has a unique identity')
const resourcesFlow:Task={...base,contentStream:{schema:1,items:[{id:'before-resources',type:'chat',text:'开始'},knowledge,dataApi,{id:'after-resources',type:'chat',text:'完成'}]}}
assert.deepEqual(workTraceBlocks(projectWorkTrace(resourcesFlow)[0]).map(block=>block.type),['chat','resource-access','resource-access','chat'],'resource variants remain in recorded order')
const statusFlow:Task={...base,status:'succeeded',contentStream:{schema:1,items:[{id:'failed-tool',type:'tool',tool:'file',title:'读取失败',status:'failed'},{id:'status-notice',type:'status-update',severity:'error',description:'本地示例工具遇到错误，继续处理。'},{id:'recovered-tool',type:'tool',tool:'file',title:'恢复读取',status:'succeeded'},{id:'continued-text',type:'chat',text:'已继续。'},{id:'delivered',type:'answer'}]}}
const statusProjection=projectWorkTrace(statusFlow)[0]
assert.equal(statusProjection.state,'completed','a single status error cannot turn a subsequently successful task into a failure')
assert.deepEqual(workTraceBlocks(statusProjection).map(block=>block.type),['tools','status-update','tools','chat'],'a status update remains in event order between tool batches')
const generating:MediaGenerationEvent={id:'first-generation-event',type:'media-generation',generationId:'video-1',mediaType:'video',status:'running',model:'示例模型'}
const generationStream={schema:1 as const,items:[{id:'before-generation',type:'chat' as const,text:'开始'},generating,{id:'after-generation',type:'chat' as const,text:'继续'}]}
assert.equal(validMediaGeneration(generating),true)
assert.equal(mediaGenerationTitle(generating),'生成视频 · 示例模型')
updateMediaGeneration(generationStream,{...generating,id:'later-provider-event',status:'succeeded',file:{id:'video-file',name:'示例.mp4',type:'video/mp4',size:20}})
assert.equal(generationStream.items.length,3)
assert.equal(generationStream.items[1].id,'first-generation-event','generation updates retain the first visible event and its position')
assert.equal(generationStream.items[1].type==='media-generation'&&mediaGenerationStatus(generationStream.items[1]),'本地模拟 · 已完成')
assert.throws(()=>updateContentEvent(generationStream,{...generating,id:'first-generation-event',generationId:'other'}),'a generation event cannot change identity')
assert.equal(validMediaGeneration({...generating,status:'succeeded',file:{id:'bad-file',name:'wrong.wav',type:'audio/wav',size:20}}),false,'video cannot claim an audio file')
assert.equal(validMediaGeneration({...generating,status:'running',file:{id:'early-file',name:'early.mp4',type:'video/mp4',size:20}}),false,'a running generation cannot claim a completed file')
const canvasVideo:MediaGenerationEvent={...generating,id:'canvas-video',canvas:{imageEventId:'image-group',shape:{x:10,y:20,width:160,height:90},phase:'generating'}}
assert.equal(validMediaGeneration(canvasVideo),true,'a video canvas object requires explicitly recorded placement')
assert.equal(validMediaGeneration({...canvasVideo,mediaType:'music'}),false,'only video media can belong to the video canvas')
assert.equal(validMediaGeneration({...canvasVideo,status:'failed'}),false,'a stopped generation cannot retain its generating phase')
const canvasVideoStream={schema:1 as const,items:[canvasVideo]};assert.throws(()=>updateContentEvent(canvasVideoStream,{...canvasVideo,canvas:{...canvasVideo.canvas!,imageEventId:'another-canvas'}}),'a video cannot be silently moved to another recorded canvas')
updateMediaGeneration(canvasVideoStream,{...generating,id:'later-video-update',status:'failed'});assert.equal(canvasVideoStream.items[0].id,'canvas-video');assert.equal(canvasVideoStream.items[0].canvas?.imageEventId,'image-group');assert.equal(canvasVideoStream.items[0].canvas?.phase,undefined,'a terminal update retains the canvas placement but clears its generating phase')
const generationFlow:Task={...base,status:'running',contentStream:{schema:1,items:[generating]}}
assert.equal(projectWorkTrace(generationFlow)[0].state,'running','a running generation keeps the process active')
assert.equal(workTraceBlocks(projectWorkTrace(generationFlow)[0])[0].type,'media-generation')
const imageGroup:ImageGenerationEvent={id:'image-group',type:'image-generation',images:[{id:'image-a',status:'succeeded',file:{id:'generated-image',name:'示例.png',type:'image/png',size:20}},{id:'image-b',status:'running'},{id:'image-c',status:'failed'}]}
assert.equal(validImageGeneration(imageGroup),true)
assert.equal(validImageGeneration({...imageGroup,images:[{id:'recorded-shape',status:'running',canvasShape:{x:0,y:0,width:200,height:120}}]}),true,'recorded canvas geometry is optional and bounded')
assert.equal(validImageGeneration({...imageGroup,images:[{id:'placeholder',status:'running',canvasPhase:'generating',canvasShape:{x:0,y:0,width:200,height:120}}]}),true,'the blue placeholder requires an explicit generation phase')
assert.equal(validImageGeneration({...imageGroup,images:[{id:'invalid-placeholder',status:'failed',canvasPhase:'generating',canvasShape:{x:0,y:0,width:200,height:120}}]}),false,'a terminal image cannot retain a generating placeholder')
const mockText={simulated:true as const,width:8,height:8,annotations:[{description:'示例',vertices:[{x:0,y:0},{x:4,y:0},{x:4,y:4},{x:0,y:4}]}]}
assert.equal(validImageGeneration({...imageGroup,images:[{...imageGroup.images[0],ocr:mockText}]}),true,'only recorded mock recognition belongs to a completed original')
assert.equal(validImageGeneration({...imageGroup,images:[{id:'missing-ocr-source',status:'succeeded',ocr:mockText}]}),false,'recognition without an image record is not accepted')
assert.equal(validImageGeneration({...imageGroup,images:[{id:'invalid-shape',status:'running',canvasShape:{x:0,y:0,width:0,height:120}}]}),false,'invalid geometry is not projected into the canvas')
assert.equal(validImageGeneration({...imageGroup,images:[{id:'invalid-shape',status:'running',canvasShape:{x:NaN,y:0,width:200,height:120}}]}),false,'non-finite canvas coordinates are rejected')
const simulatedImages=structuredClone(imageGroup),imageCommand={id:'simulated-result',prompt:'制作一张抽象插图',model:'本地模拟模型',referenceIds:['image-a'],canvasShape:{x:20,y:30,width:180,height:180}}
applyImageGenerationCommand(simulatedImages,imageCommand);imageCommand.referenceIds.length=0;imageCommand.canvasShape.x=999
assert.equal(simulatedImages.images.at(-1)?.request?.simulated,true);assert.deepEqual(simulatedImages.images.at(-1)?.request?.referenceIds,['image-a']);assert.equal(simulatedImages.images.at(-1)?.canvasShape?.x,20);assert.equal(simulatedImages.images.at(-1)?.file,undefined,'a local simulated result never claims an image file')
const imageBeforeInvalid=structuredClone(simulatedImages);assert.throws(()=>applyImageGenerationCommand(simulatedImages,{...imageCommand,id:'invalid-ref',referenceIds:['image-b']}));assert.deepEqual(simulatedImages,imageBeforeInvalid,'unavailable references cannot mutate the event');assert.throws(()=>applyImageGenerationCommand(simulatedImages,{...imageCommand,id:'simulated-result'}),'a simulated image id cannot be reused')
const uploadReference={id:'canvas-reference-upload:one',file:{id:'local-reference',name:'参考.png',type:'image/png',size:20}},withUpload=structuredClone(imageGroup)
applyImageGenerationCommand(withUpload,{...imageCommand,id:'uploaded-reference-result',referenceIds:['image-a',uploadReference.id],referenceUploads:[uploadReference]})
uploadReference.file.name='changed.png'
assert.equal(withUpload.images.at(-1)?.request?.referenceUploads?.[0].file.name,'参考.png','uploaded reference metadata is copied into the local simulation')
assert.equal(validImageGeneration(withUpload),true)
assert.throws(()=>applyImageGenerationCommand(withUpload,{...imageCommand,id:'invalid-upload',referenceIds:[],referenceUploads:[uploadReference]}),'unselected upload metadata cannot be injected')
assert.throws(()=>applyImageGenerationCommand(withUpload,{...imageCommand,id:'invalid-upload',referenceIds:['image-a'],referenceUploads:[{id:'image-a',file:uploadReference.file}]}),'upload references cannot alias existing event identities')
const canvasCopies=structuredClone(imageGroup),sharedFile={id:'canvas-original',name:'同一原图.png',type:'image/png',size:20}
applyImageGenerationCommand(canvasCopies,{...imageCommand,id:'canvas-copy-result',referenceIds:['canvas-copy-one','canvas-copy-two'],referenceUploads:[{id:'canvas-copy-one',file:sharedFile},{id:'canvas-copy-two',file:sharedFile}]})
assert.deepEqual(canvasCopies.images.at(-1)?.request?.referenceIds,['canvas-copy-one','canvas-copy-two'],'separate canvas shapes retain their ordered identities even when they share an original')
assert.equal(validImageGeneration(canvasCopies),true,'local canvas references remain valid after reloading')
assert.deepEqual(imageGenerationCounts(imageGroup),{total:3,completed:1,running:1,failed:1,stopped:0})
assert.deepEqual(imageGenerationCard(imageGroup).visible.map(image=>image.id),['image-a','image-b'],'the card shows the current generation and recent completed results')
const finalImages={...imageGroup,images:Array.from({length:5},(_,index)=>({id:'image-'+index,status:'succeeded' as const}))}
assert.deepEqual(imageGenerationCard(finalImages).visible.map(image=>image.id),['image-2','image-3','image-4'])
assert.equal(imageGenerationCard(finalImages).hidden,2,'older completed images are represented by the overflow count')
const imageSnapshot=JSON.parse(savedTrace),imageTask=imageSnapshot.tasks.find((item:Task)=>item.id===id)
imageTask.contentStream={schema:1,items:[imageGroup]};imageTask.status='succeeded'
const imageSelection={taskId:id,attempt:imageTask.attempt,itemId:imageGroup.id}
const videoCommand:CanvasVideoCommand={id:'local-video-request',prompt:'让画面缓慢移动',model:'seedance-2-5',resolution:'720p',aspectRatio:'9:16',durationSeconds:4,referenceIds:['image-a'],canvasShape:{x:10,y:20,width:90,height:160}}
const simulatedVideo=createCanvasVideoSimulation(imageGroup,videoCommand)
assert.equal(validMediaGeneration(simulatedVideo),true);assert.equal(simulatedVideo.request?.simulated,true);assert.equal(simulatedVideo.file,undefined);assert.equal(simulatedVideo.canvas?.imageEventId,imageGroup.id)
videoCommand.referenceIds.push('not-recorded');videoCommand.canvasShape.x=999
assert.deepEqual(simulatedVideo.request?.referenceIds,['image-a']);assert.equal(simulatedVideo.canvas?.shape.x,10,'the simulation owns its request and shape snapshots')
assert.throws(()=>createCanvasVideoSimulation(imageGroup,videoCommand),'a reference must belong to this canvas or have explicit local upload metadata')
const validVideoCommand={...videoCommand,referenceIds:['image-a'],canvasShape:{x:10,y:20,width:90,height:160}}
assert.throws(()=>createCanvasVideoSimulation(imageGroup,{...validVideoCommand,resolution:'1080p'}),'the selected model controls available resolutions')
assert.throws(()=>createCanvasVideoSimulation(imageGroup,{...validVideoCommand,model:'veo-3.1-generate-preview',resolution:'1080p',durationSeconds:4}),'the resolution controls valid durations')
const imageValues=new Map<string,string>([[STORAGE_KEY,JSON.stringify(imageSnapshot)]]),imageStorage:StoragePort={getItem:key=>imageValues.get(key)??null,setItem:(key,value)=>{imageValues.set(key,value)}}
const videoModel=new DemoModel(imageStorage,()=>now,false,false)
await videoModel.updateWorkCard(id,imageTask.attempt,imageGroup.id,{kind:'canvas-video-generation',childId:imageGroup.id,command:validVideoCommand})
const savedVideoTask=videoModel.getSnapshot().tasks.find(item=>item.id===id)!,savedVideo=savedVideoTask.contentStream?.items.find(item=>item.id===validVideoCommand.id)
assert.equal(savedVideo?.type==='media-generation'&&savedVideo.request?.simulated,true,'the model appends a labelled simulation to the same task stream')
assert.deepEqual(toolDetail(videoModel.getSnapshot(),id,imageSelection)?.canvasVideos.map(item=>item.id),[validVideoCommand.id],'the generated simulation is projected only to its source canvas')
await assert.rejects(videoModel.updateWorkCard(id,imageTask.attempt,imageGroup.id,{kind:'canvas-video-generation',childId:imageGroup.id,command:validVideoCommand}),'duplicate local event identities are rejected')
await assert.rejects(videoModel.updateWorkCard(id,imageTask.attempt+1,imageGroup.id,{kind:'canvas-video-generation',childId:imageGroup.id,command:{...validVideoCommand,id:'wrong-attempt'}}),'a stale attempt cannot create a new simulation')
assert.equal(toolDetail(imageSnapshot,id,imageSelection)?.imageGeneration?.images[0].id,'image-a','the gallery resolves the exact recorded event and attempt')
imageTask.contentStream!.items.push(canvasVideo,{...canvasVideo,id:'other-canvas-video',generationId:'video-other',canvas:{...canvasVideo.canvas!,imageEventId:'another-canvas'}})
assert.deepEqual(toolDetail(imageSnapshot,id,imageSelection)?.canvasVideos.map(video=>video.id),['canvas-video'],'only videos explicitly linked to this canvas and attempt are projected')
assert.equal(workspaceResource(imageSnapshot,id,{kind:'tool',selection:imageSelection})?.label,'图片生成工作区')
assert.equal(toolDetail(imageSnapshot,'missing-conversation',imageSelection),undefined,'the gallery cannot cross conversation boundaries')
assert.equal(toolDetail(imageSnapshot,id,{...imageSelection,attempt:imageTask.attempt+1}),undefined,'a different attempt cannot open the gallery')
const stoppedImageSnapshot=structuredClone(imageSnapshot),stoppedImageTask=stoppedImageSnapshot.tasks.find((item:Task)=>item.id===id)!
stoppedImageTask.contentStream={schema:1,items:[{...imageGroup,images:[{id:'stopped-only',status:'stopped'}]}]}
assert.equal(toolDetail(stoppedImageSnapshot,id,imageSelection)?.state,'stopped','a stopped-only image group is not reported as completed')
stoppedImageTask.contentStream.items[0].images[0].status='failed'
assert.equal(toolDetail(stoppedImageSnapshot,id,imageSelection)?.state,'failed','a failed-only image group remains failed')
const imageStream={schema:1 as const,items:[imageGroup]}
updateContentEvent(imageStream,{...imageGroup,images:[...imageGroup.images.slice(0,1),{id:'image-b',status:'succeeded'},imageGroup.images[2],{id:'image-d',status:'running'}]})
assert.equal(imageStream.items[0].id,'image-group','updating images preserves the group event')
assert.throws(()=>updateContentEvent(imageStream,{...imageGroup,images:[imageGroup.images[1],imageGroup.images[0]]}),'image updates cannot replace or reorder prior image identities')
assert.equal(validImageGeneration({...imageGroup,images:[{id:'bad',status:'succeeded',file:{id:'bad-file',name:'bad.wav',type:'audio/wav',size:20}}]}),false)
const emptyImageFlow:Task={...base,status:'running',contentStream:{schema:1,items:[{id:'before-empty-image',type:'chat',text:'开始'}, {id:'empty-image',type:'image-generation',images:[]}, {id:'after-empty-image',type:'tool',tool:'file',title:'继续',status:'running'}]}}
assert.equal(projectWorkTrace(emptyImageFlow).length,1,'an empty image group cannot split consecutive work')
assert.deepEqual(projectWorkTrace(emptyImageFlow)[0].items.map(item=>item.id),['before-empty-image','after-empty-image'])
assert.equal(projectWorkTrace({...emptyImageFlow,contentStream:{schema:1,items:[{id:'before-empty-image',type:'tool',tool:'file',title:'继续',status:'running'},{id:'empty-image',type:'image-generation',images:[]}]}})[0].defaultVisibleIds[0],'before-empty-image','an empty final group cannot hide the current action')
const queueCancelled:Task={...base,status:'cancelled',answer:{text:'',deliveryKind:'progress'},contentStream:{schema:1,items:[{id:'queue-before',type:'chat',text:'开始排队'}, {id:'queue-cancel',type:'queue-cancelled'}, {id:'queue-after',type:'chat',text:'后续过程'}]}}
const queueSnapshot={...liveData,tasks:liveData.tasks.map(item=>item.id===id?queueCancelled:item)}
assert.deepEqual(presentConversation(queueSnapshot,id).turns.at(-1)?.contents.map(item=>item.kind),['activity','queue-cancelled','activity'],'a cancellation message is an independent ordered segment')
assert.equal(projectWorkTrace(queueCancelled).length,2,'a visible queue cancellation separates work groups')
const queueDelivered:Task={...queueCancelled,status:'succeeded',answer:{text:'完成',deliveryKind:'result'},contentStream:{schema:1,items:[...queueCancelled.contentStream!.items,{id:'queue-answer',type:'answer'}]}}
const queueDeliveredSnapshot={...liveData,tasks:liveData.tasks.map(item=>item.id===id?queueDelivered:item)}
assert.deepEqual(presentConversation(queueDeliveredSnapshot,id).turns.at(-1)?.contents.map(item=>item.kind),['activity','text'],'a delivered result hides the history-invisible cancellation without breaking the work group')
assert.equal(projectWorkTrace(queueDelivered).length,1)
const failedDelivered={...queueDelivered,status:'failed' as const}
assert.equal(projectWorkTrace(failedDelivered).length,1,'a failed ended run with an actual final reply also hides the old queue card')
const suggested:Task={...base,status:'running',answer:{text:'',deliveryKind:'progress'},contentStream:{schema:1,items:[{id:'suggest-before',type:'chat',text:'开始'},{id:'suggest-event',type:'new-task-suggestion',title:'新任务',prompt:'整理示例计划',reason:'范围不同'}, {id:'suggest-after',type:'chat',text:'继续'}]}}
const suggestedSnapshot={...liveData,tasks:liveData.tasks.map(item=>item.id===id?suggested:item)}
assert.deepEqual(presentConversation(suggestedSnapshot,id).turns.at(-1)?.contents.map(item=>item.kind),['activity','new-task-suggestion','activity','plan'],'a live suggestion separates work while retaining the existing live plan')
const deliveredSuggestion:Task={...suggested,status:'succeeded',answer:{text:'完成',deliveryKind:'result'},contentStream:{schema:1,items:[...suggested.contentStream!.items,{id:'suggest-answer',type:'answer'}]}}
const deliveredSuggestionSnapshot={...liveData,tasks:liveData.tasks.map(item=>item.id===id?deliveredSuggestion:item)}
assert.deepEqual(presentConversation(deliveredSuggestionSnapshot,id).turns.at(-1)?.contents.map(item=>item.kind),['activity','new-task-suggestion','text'],'settled metadata stays outside the folded work while preserving its place relative to the answer')
const suggestionStream=structuredClone(suggested.contentStream!)
assert.throws(()=>updateContentEvent(suggestionStream,{id:'suggest-event',type:'new-task-suggestion',title:'新任务',prompt:'替换提示词',reason:'范围不同'}),'a suggestion event cannot silently change its original prompt')
const suggestionSaved=JSON.parse(savedTrace),suggestionTask=suggestionSaved.tasks.find((item:Task)=>item.id===id)
suggestionTask.contentStream=deliveredSuggestion.contentStream;suggestionTask.status='succeeded';suggestionTask.answer.text='完成';suggestionTask.answer.deliveryKind='result'
storage.setItem(STORAGE_KEY,JSON.stringify(suggestionSaved))
const suggestionModel=new DemoModel(storage,()=>now,false,false)
await suggestionModel.resolveNewTaskSuggestion(id,'suggest-event','accepted')
assert.equal(suggestionModel.getSnapshot().tasks.find(item=>item.id===id)?.contentStream?.items.find(item=>item.id==='suggest-event')?.type,'new-task-suggestion')
await suggestionModel.resolveNewTaskSuggestion(id,'suggest-event','dismissed')
assert.ok(!presentConversation(suggestionModel.getSnapshot(),id).turns.at(-1)?.contents.some(item=>item.kind==='new-task-suggestion'),'dismissed suggestions stay hidden after a saved decision')
await assert.rejects(suggestionModel.resolveNewTaskSuggestion(id,'suggest-event','accepted'),'a dismissed suggestion cannot be accepted by a stale control')
suggestionModel.dispose()
groupTask.contentStream={schema:1,items:[knowledge,
dataApi]}
storage.setItem(STORAGE_KEY,JSON.stringify(persistedGroup))
const restoredResources=new DemoModel(storage,()=>now,false,false)
assert.equal(restoredResources.getSnapshot().tasks.find(item=>item.id===id)?.contentStream?.items[0].type,'resource-access','resource event identity survives reload')
restoredResources.dispose()
const persistedCard=JSON.parse(savedTrace)
persistedCard.tasks.find((item:Task)=>item.id===id).contentStream=cardFlow.contentStream
storage.setItem(STORAGE_KEY,JSON.stringify(persistedCard))
const restoredCards=new DemoModel(storage,()=>now,false,false)
assert.equal(restoredCards.getSnapshot().tasks.find(item=>item.id===id)?.contentStream?.items[2].type,'card','a saved card survives reloading')
restoredCards.dispose()
persistedCard.tasks.find((item:Task)=>item.id===id).contentStream.items[2].kind='unknown'
storage.setItem(STORAGE_KEY,JSON.stringify(persistedCard))
assert.throws(()=>new DemoModel(storage,()=>now,false,false),'unknown persisted card variants must be rejected')

// Local integration results retain their event, attempt and conversation identities.
const mailOutput:IntegrationReadOutput={kind:'integration',provider:'gmail',operation:'search',results:[{kind:'mail',id:'mail-1',subject:'本地示例邮件',from:'测试成员',body:'这是本地示例正文。'},{kind:'mail',id:'mail-2',subject:'另一封示例'}]}
const calendarOutput:IntegrationReadOutput={kind:'integration',provider:'outlook-calendar',operation:'read',results:[{kind:'calendar',id:'event-1',title:'本地示例会议',start:'2026-10-30 09:00',end:'2026-10-30 10:00',location:'虚构会议室'}]}
assert.equal(validIntegrationRead(mailOutput),true)
assert.equal(validIntegrationRead(calendarOutput),true)
assert.equal(validIntegrationRead({...mailOutput,provider:'google-calendar'}),false,'mail cannot be relabelled as calendar data')
assert.equal(validIntegrationRead({...mailOutput,results:[mailOutput.results[0],mailOutput.results[0]]}),false,'result IDs must be unique')
assert.equal(validIntegrationRead({...mailOutput,results:[{...mailOutput.results[0],url:'https://example.invalid'}]}),false,'read-only snapshots do not retain external links')
const mailEvent:Extract<WorkTraceItem,{type:'tool'}>={id:'mail-event',type:'tool',tool:'integration',title:'搜索 Gmail',status:'succeeded',output:mailOutput}
const calendarEvent:Extract<WorkTraceItem,{type:'tool'}>={id:'calendar-event',type:'tool',tool:'integration',title:'读取日历',status:'succeeded',output:calendarOutput}
const integrationTask:Task={...base,status:'succeeded',contentStream:{schema:1,items:[{id:'integration-before',type:'chat',text:'开始'},mailEvent,calendarEvent,{id:'integration-after',type:'chat',text:'完成'}]}}
const integrationSnapshot={...liveData,tasks:liveData.tasks.map(item=>item.id===id?integrationTask:item)}
assert.deepEqual(workTraceBlocks(projectWorkTrace(integrationTask)[0]).map(block=>block.type),['chat','integration-card','integration-card','chat'])
assert.equal(toolDetail(integrationSnapshot,id,{taskId:id,attempt:integrationTask.attempt,itemId:integrationResultId(mailEvent.id,'mail-1')})?.integrationResult?.id,'mail-1')
assert.equal(toolDetail(integrationSnapshot,id,{taskId:id,attempt:integrationTask.attempt,itemId:integrationResultId(calendarEvent.id,'event-1')})?.integrationResult?.id,'event-1')
assert.equal(toolDetail(integrationSnapshot,id,{taskId:id,attempt:integrationTask.attempt,itemId:integrationResultId(mailEvent.id,'missing')}),undefined,'a missing result cannot open another record')
assert.equal(toolDetail(integrationSnapshot,'not-the-conversation',{taskId:id,attempt:integrationTask.attempt,itemId:integrationResultId(mailEvent.id,'mail-1')}),undefined,'results cannot be opened through another conversation')
const integrationStream={schema:1 as const,items:[mailEvent]}
assert.throws(()=>updateContentEvent(integrationStream,{...mailEvent,output:{...mailOutput,results:[mailOutput.results[1],mailOutput.results[0]]}}),'updates cannot reorder already visible result identities')
const failedIntegration={...mailEvent,status:'failed' as const}
const failedIntegrationTask:Task={...integrationTask,contentStream:{schema:1,items:[failedIntegration]}}
const failedIntegrationSnapshot={...integrationSnapshot,tasks:integrationSnapshot.tasks.map(item=>item.id===id?failedIntegrationTask:item)}
assert.equal(toolDetail(failedIntegrationSnapshot,id,{taskId:id,attempt:integrationTask.attempt,itemId:integrationResultId(mailEvent.id,'mail-1')}),undefined,'failed results cannot be opened as a successful lookup')
const persistedIntegration=JSON.parse(savedTrace),persistedIntegrationTask=persistedIntegration.tasks.find((item:Task)=>item.id===id)
persistedIntegrationTask.contentStream=integrationTask.contentStream;persistedIntegrationTask.status='succeeded'
storage.setItem(STORAGE_KEY,JSON.stringify(persistedIntegration))
const reloadedIntegration=new DemoModel(storage,()=>now,false,false)
assert.equal(toolDetail(reloadedIntegration.getSnapshot(),id,{taskId:id,attempt:integrationTask.attempt,itemId:integrationResultId(mailEvent.id,'mail-1')})?.integrationResult?.id,'mail-1','the saved example can be reopened after refresh')
reloadedIntegration.dispose()
persistedIntegrationTask.contentStream.items[1].output.results[0].url='https://example.invalid'
storage.setItem(STORAGE_KEY,JSON.stringify(persistedIntegration))
assert.throws(()=>new DemoModel(storage,()=>now,false,false),'unexpected external links in saved integration snapshots are rejected')
