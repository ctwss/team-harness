import {activeQuestion,waitingForAnswer} from './question'
import type {Task,WorkTraceGroup,WorkTraceItem} from '../model'
import {text,type Word} from '../i18n'
import {hideHistoryInvisible,projectTurnDelivery,type TurnDelivery} from './delivery'
import {contentWorkGroups,isWorkEvent} from './content-stream'
import {recordedExpensePolicyActions} from '../mock/recorded-expense-tool'
import {qualityAdviceVisible} from './quality-advice'
import {expenseTravelPrompt} from '../mock/recorded-expense-conversation'
import {marketingActionable} from './marketing'
import {sourceToolIcon} from './tool-presentation'
import type {IconName} from '../icons'

export type WorkTraceState='running'|'waiting'|'stopped'|'failed'|'completed'
export interface WorkTraceGroupView {id:string;title:string;items:WorkTraceItem[];state:WorkTraceState;statusLabel:string;defaultVisibleIds:string[];summaryTargets?:Readonly<Record<string,string>>}
const stateLabels:Record<WorkTraceState,Word>={running:'running',waiting:'waitingControl',stopped:'cancelled',failed:'failed',completed:'chatSettled'}
function groupState(task:Task,group:WorkTraceGroup,latest:boolean,frontier=latest):WorkTraceState {
 const tools=group.items.filter((item):item is Extract<WorkTraceItem,{type:'tool'}>=>item.type==='tool')
 if(group.items.some(item=>item.type==='job'&&item.status==='running'||item.type==='job-group'&&item.jobs.some(job=>job.status==='running')))return 'running'
 if(group.items.some(item=>item.type==='media-generation'&&item.status==='running')&&['queued','running'].includes(task.status))return task.pausedAt!==undefined||waitingForAnswer(task)?'waiting':'running'
 if(group.items.some(item=>item.type==='image-generation'&&item.images.some(image=>image.status==='running'))&&['queued','running'].includes(task.status))return task.pausedAt!==undefined||waitingForAnswer(task)?'waiting':'running'
 if(tools.some(item=>item.status==='running')){
  if(['queued','running'].includes(task.status))return task.pausedAt!==undefined||waitingForAnswer(task)?'waiting':'running'
  return task.status==='failed'?'failed':'stopped'
 }
 // A later process means this segment has ended; a failed tool remains failed
 // inside the history, rather than changing the enclosing segment's state.
 if(!latest)return 'completed'
 // A finished or failed tool does not end the current process while the turn
 // is still active. A later question or resource owns a separate segment.
 if(latest&&frontier&&['queued','running'].includes(task.status)&&!waitingForAnswer(task))return task.pausedAt!==undefined?'waiting':'running'
 if(latest&&!frontier)return 'completed'
 // A failed operation is evidence about that operation, not a final verdict on
 // the whole group. A subsequent successful operation or narration can show
 // that execution continued; retain the failed record for inspection.
 const last=group.items.at(-1)
 if(last?.type==='job-summary'&&waitingForAnswer(task))return 'completed'
 if(latest&&(last?.type==='chat'||last?.type==='card'||last?.type==='job')&&['queued','running'].includes(task.status))return task.pausedAt!==undefined||waitingForAnswer(task)?'waiting':'running'
 if(latest&&['succeeded','approved'].includes(task.status)&&tools.at(-1)?.status!=='running')return 'completed'
 if(tools.at(-1)?.status==='failed')return 'failed'
 if(tools.length&&tools.at(-1)?.status==='succeeded')return 'completed'
 if(task.status==='failed')return 'failed'
 if(task.status==='cancelled')return 'stopped'
 if(['queued','running'].includes(task.status))return task.pausedAt!==undefined||waitingForAnswer(task)?'waiting':'running'
 return tools.length?'stopped':'completed'
}
export function taskWorkGroups(task:Task,delivery:TurnDelivery=projectTurnDelivery(task)):WorkTraceGroup[] {
 const confirmation=waitingForAnswer(task)?activeQuestion(task)?.terminalConfirmation:undefined
 const groups=task.contentStream?contentWorkGroups(task.contentStream,hideHistoryInvisible(delivery)).map(group=>confirmation?{...group,items:group.items.filter(item=>item.id!==confirmation.toolEventId)}:group):(task.workTrace?.groups??[]).map(group=>({...group,items:group.items.filter(item=>(item.type!=='image-generation'||item.images.length>0)&&(item.type!=='shopify-delete'||!item.readOnly)&&(item.type!=='quality-advice'||qualityAdviceVisible(item))&&(item.type!=='tool'||item.output?.kind!=='addon'||!item.output.hidden))}))
 // Older saved copies predate this capture. Only supplement the exact recorded
 // event when it still has no actions; never rewrite the user's stored task.
 if(task.id!=='example-manus-long-expense-4'||task.prompt!==expenseTravelPrompt||task.attempt!==1)return groups
 return groups.map(group=>({...group,items:group.items.map(item=>item.type==='tool'&&item.id==='expense-recording:travel-1'&&item.status==='succeeded'&&item.title==='读取了 4 个文件 · 已运行 1 个命令 · 编辑了 1 个文件'&&!item.observedActions?{...item,observedActions:recordedExpensePolicyActions}:item)}))
}
export function projectWorkTrace(task:Task,delivery:TurnDelivery=projectTurnDelivery(task)):WorkTraceGroupView[] {
 const groups=taskWorkGroups(task,delivery).filter(group=>group.items.length>0),latest=groups.length-1
 const jobs=new Map<string,string|null>(),seen=new Set<string>(),summaryTargets:Record<string,string>=Object.create(null)
 for(const group of groups)for(const item of group.items)for(const job of item.type==='job'?[item]:item.type==='job-group'?item.jobs:[])jobs.set(job.jobId,jobs.has(job.jobId)?null:job.id)
 for(const group of groups)for(const item of group.items){
  if(item.type==='job')seen.add(item.jobId)
  else if(item.type==='job-group')for(const job of item.jobs)seen.add(job.jobId)
  else if(item.type==='job-summary'&&seen.has(item.jobId)){const id=jobs.get(item.jobId);if(id)summaryTargets[item.id]=id}
 }
 const final=delivery.canCollapse
 const tail=task.contentStream?.items.slice().reverse().find(item=>(item.type!=='image-generation'||item.images.length>0)&&!(item.type==='question'&&item.question.terminalConfirmation&&item.question.response)),frontier=!task.contentStream||!!tail&&isWorkEvent(tail)
 return groups.map((group,index)=>{
  const state=groupState(task,group,index===latest,frontier)
  // A live or waiting frontier exposes the last action; older actions remain
  // reachable through the batch disclosure, including failed actions.
  const last=group.items.at(-1)
  const visible=index===latest&&frontier&&!final&&['running','waiting','completed'].includes(state)&&last?.type==='tool'?[last]:[]
  const items=group.items.map(item=>item.type==='marketing'&&task.contentStream&&!marketingActionable(item,task.contentStream.items.slice(task.contentStream.items.findIndex(event=>event.id===item.id)+1))?{...item,readOnly:true}:item)
  return {id:group.id,title:group.title,items,state,statusLabel:text(stateLabels[state]),defaultVisibleIds:visible.map(item=>item.id),summaryTargets}
 })
}
/** Only a uniquely recorded prior child in this attempt can back a summary link. */
export function summaryJobTarget(group:WorkTraceGroupView,id:string):string|undefined{return group.summaryTargets&&Object.hasOwn(group.summaryTargets,id)?group.summaryTargets[id]:undefined}
export type {WorkTraceGroup,WorkTraceItem}

/** Split only at a recorded event identity; no ordering is inferred for old snapshots. */
export function splitWorkTraceAtQuestion(task:Task,groups:WorkTraceGroupView[],anchor:string):[WorkTraceGroupView[],WorkTraceGroupView[]]|undefined {
 const before:WorkTraceGroupView[]=[],after:WorkTraceGroupView[]=[]
 let found=false
 for(const group of groups){
  if(found){after.push(group);continue}
  const index=group.items.findIndex(item=>item.id===anchor)
  if(index<0){before.push(group);continue}
  found=true
  const left=group.items.slice(0,index+1),right=group.items.slice(index+1)
  const state=groupState(task,{...group,items:left},false)
  before.push({...group,items:left,state,statusLabel:text(stateLabels[state]),defaultVisibleIds:group.defaultVisibleIds.filter(id=>left.some(item=>item.id===id))})
  if(right.length)after.push({...group,id:group.id+':after-question',items:right,defaultVisibleIds:group.defaultVisibleIds.filter(id=>right.some(item=>item.id===id))})
 }
 return found?[before,after]:undefined
}

type ToolItem=Extract<WorkTraceItem,{type:'tool'}>
export function cardEntries(items:string[]){const seen=new Map<string,number>();return items.map(item=>{const count=seen.get(item)??0;seen.set(item,count+1);return {key:JSON.stringify([item,count]),text:item}})}
export type WorkTraceBlock=Extract<WorkTraceItem,{type:'chat'|'status-update'|'card'|'feature-plan'|'project-integration'|'shopify-delete'|'browser-choice'|'quality-advice'|'social-search'|'social-post'|'marketing'|'wide-research'|'job'|'job-group'|'job-summary'|'connector-inspection'|'resource-access'|'media-generation'|'image-generation'|'email-drafts'|'calendar-cards'}>|{id:string;type:'integration-card';item:ToolItem}|{id:string;type:'addon-card';item:ToolItem}|{id:string;type:'slides-card';item:ToolItem}|{id:string;type:'markdown-write-card';item:ToolItem}|{id:string;type:'plan-card';item:ToolItem}|{id:string;type:'schedule-card';item:ToolItem}|{id:string;type:'automation-card';item:ToolItem}|{id:string;type:'recorded-summary';item:ToolItem;title:string}|{id:string;type:'tools';items:ToolItem[];summary:string;visibleIds:string[];canToggle:boolean}
export function jobGroupCounts(item:Extract<WorkTraceItem,{type:'job-group'}>){return {total:item.jobs.length,done:item.jobs.filter(job=>job.status!=='running').length,failed:item.jobs.filter(job=>job.status==='failed').length}}

/** A child operation's status stays independent of the enclosing turn. */
export {jobStatusWord} from './content-stream'

/** Narration stays in reading order; only consecutive tool records share a disclosure. */
export function workTraceBlocks(group:WorkTraceGroupView):WorkTraceBlock[] {
 const blocks:WorkTraceBlock[]=[]
 let batches=0
 for(const item of group.items){
  if(item.type==='job-group'&&item.jobs.length===1){blocks.push(item.jobs[0]);continue}
  if(item.type!=='tool'){blocks.push(item);continue}
  if(item.output?.kind==='integration'){blocks.push({id:item.id,type:'integration-card',item});continue}
  if(item.output?.kind==='addon'){blocks.push({id:item.id,type:'addon-card',item});continue}
  if(item.output?.kind==='slides'){blocks.push({id:item.id,type:'slides-card',item});continue}
  if(item.output?.kind==='file'&&item.output.presentation==='markdown-write'){blocks.push({id:item.id,type:'markdown-write-card',item});continue}
  if(item.output?.kind==='plan'){blocks.push({id:item.id,type:'plan-card',item});continue}
  if(item.output?.kind==='schedule'){blocks.push({id:item.id,type:'schedule-card',item});continue}
  if(item.output?.kind==='automation'){blocks.push({id:item.id,type:'automation-card',item});continue}
  if(item.summaryOnly){const title=item.status==='running'&&group.state==='stopped'?text('recordedSummaryStopped'):item.status==='running'&&group.state==='failed'?text('recordedSummaryFailed'):item.title;blocks.push({id:item.id,type:'recorded-summary',item,title});continue}
  const previous=blocks.at(-1)
  if(previous?.type==='tools')previous.items.push(item)
  else blocks.push({id:batches++===0?group.id:group.id+':'+item.id,type:'tools',items:[item],summary:'',visibleIds:[],canToggle:false})
 }
 for(const block of blocks){
  if(block.type!=='tools')continue
  block.summary=toolSummary(block.items,3)
  block.visibleIds=block.items.filter(item=>group.defaultVisibleIds.includes(item.id)).map(item=>item.id)
  block.canToggle=block.visibleIds.length<block.items.length
 }
 return blocks
}

/** Use saved operation semantics, rather than guessing from a tool title. */
export function toolIcon(item:Extract<WorkTraceItem,{type:'tool'}>):IconName {
 if(item.skill)return 'bookOpen'
 const source=sourceToolIcon(item);if(source)return source
 if(item.tool==='terminal'||item.tool==='team')return item.tool
 if(item.tool==='slides')return 'artifacts'
 if(item.tool==='plan'||item.tool==='schedule'||item.tool==='automation')return 'tasks'
 if(item.tool==='file')return item.output?.kind==='file'&&item.output.operation==='write'?'edit':'tasks'
 return item.output?.kind==='browser'&&item.output.query?'search':'browser'
}
export function workTraceSummary(task:Task):string {
 return toolSummary(taskWorkGroups(task).flatMap(group=>group.items))
}
function toolSummary(items:readonly WorkTraceItem[],limit=Infinity):string {
 const labels={search:'processSearchCount',browse:'processBrowseCount',browser:'processBrowserCount',read:'processReadCount',write:'processWriteCount',file:'processFileCount',terminal:'processTerminalCount',team:'processTeamCount',slides:'processSlidesCount',plan:'processPlanCount',schedule:'processScheduleCount',automation:'processAutomationCount',addon:'processAddonCount'} as const
 type SummaryKind=keyof typeof labels
 const counts=new Map<SummaryKind,{identities:Set<string>;operations:number;unknownFile:boolean}>()
 const summaries:string[]=[]
 const flush=()=>{for(const [key,count] of counts){
  const label=key==='read'&&!count.unknownFile?'processReadFiles':key==='write'&&!count.unknownFile?'processWriteFiles':labels[key]
  summaries.push(text(label).replace('{count}',String(count.unknownFile?count.operations:count.identities.size)))
 }counts.clear()}
 for(const item of items){
  if(item.type!=='tool')continue
  if(item.summaryOnly){if(item.status==='succeeded'){flush();summaries.push(item.title)}continue}
  // A failed or running operation counts only when its actual action is known.
  if(item.status!=='succeeded'&&!item.output)continue
  const output=item.output
  const kind:SummaryKind=item.tool==='browser'?(output?.kind==='browser'&&output.query?'search':output?.kind==='browser'&&output.url?'browse':'browser'):item.tool==='integration'?(output?.kind==='integration'&&output.operation==='search'?'search':'read'):item.tool==='file'?(output?.kind==='file'?output.operation==='write'?'write':'read':'file'):item.tool
  const identity=kind==='browse'&&output?.kind==='browser'?output.url||item.id:(kind==='read'||kind==='write')&&output?.kind==='file'?output.path||item.id:item.id
  let count=counts.get(kind)
  if(!count){count={identities:new Set(),operations:0,unknownFile:false};counts.set(kind,count)}
  count.identities.add(identity)
  count.operations+=1
  if(kind==='read'&&item.tool==='integration')count.unknownFile=true
  if((kind==='read'||kind==='write')&&output?.kind==='file'&&!output.path)count.unknownFile=true
 }
 flush()
 return summaries.slice(0,limit).join(' · ')
}
