import {activeQuestion,waitingForAnswer} from './question'
import type {JobStatus,Task,WorkTraceGroup,WorkTraceItem} from '../model'
import {text,type Word} from '../i18n'
import {hideHistoryInvisible,projectTurnDelivery,type TurnDelivery} from './delivery'
import {contentWorkGroups,isWorkEvent} from './content-stream'
import {marketingActionable} from './marketing'
import {sourceToolIcon} from './tool-presentation'
import type {IconName} from '../icons'
import {jobIsActive,jobStatusWord,singleLoadedGroupJob} from './job-status'
import {embeddedWorkflowConfirmations,type WorkflowConfirmationEvent} from './workflow'

export type WorkTraceState='running'|'waiting'|'stopped'|'failed'|'completed'
export interface WorkTraceGroupView {id:string;title:string;items:WorkTraceItem[];state:WorkTraceState;statusLabel:string;defaultVisibleIds:string[];summaryTargets?:Readonly<Record<string,string>>;confirmations?:ReadonlyMap<string,WorkflowConfirmationEvent>}
const stateLabels:Record<WorkTraceState,Word>={running:'running',waiting:'waitingControl',stopped:'cancelled',failed:'failed',completed:'chatSettled'}
function groupState(task:Task,group:WorkTraceGroup,latest:boolean,frontier=latest):WorkTraceState {
 const tools=group.items.filter((item):item is Extract<WorkTraceItem,{type:'tool'}>=>item.type==='tool')
 const jobs=group.items.flatMap(item=>item.type==='job'?[item]:item.type==='job-group'?item.jobs:[])
 if(jobs.some(job=>job.status==='running'))return 'running'
 if(jobs.some(job=>jobIsActive(job.status)))return 'waiting'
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
 const groups=contentWorkGroups(task.contentStream,hideHistoryInvisible(delivery)).map(group=>confirmation?{...group,items:group.items.filter(item=>item.id!==confirmation.toolEventId)}:group)
 return groups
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
 const final=delivery.canCollapse,confirmations=embeddedWorkflowConfirmations(task.contentStream)
 const tail=task.contentStream?.items.slice().reverse().find(item=>item.type!=='answer'&&item.type!=='artifact'&&(item.type!=='image-generation'||item.images.length>0)&&!(item.type==='question'&&item.question.terminalConfirmation&&item.question.response)),frontier=!!tail&&isWorkEvent(tail)
 return groups.map((group,index)=>{
  const state=groupState(task,group,index===latest,frontier)
  // A live or waiting frontier exposes the last action; older actions remain
  // reachable through the batch disclosure, including failed actions.
  const last=group.items.at(-1)
  const visible=index===latest&&frontier&&!final&&['running','waiting','completed'].includes(state)&&last?.type==='tool'?[last]:[]
  const items=group.items.map(item=>item.type==='marketing'&&task.contentStream&&!marketingActionable(item,task.contentStream.items.slice(task.contentStream.items.findIndex(event=>event.id===item.id)+1))?{...item,readOnly:true}:item)
  const waitingJobs=state==='waiting'&&task.pausedAt===undefined&&!waitingForAnswer(task)?items.flatMap(item=>item.type==='job'?[item]:item.type==='job-group'?item.jobs:[]).filter(job=>jobIsActive(job.status)):[]
  const statusLabel=waitingJobs.length?text(waitingJobs.every(job=>job.status===waitingJobs[0].status)?jobStatusWord(waitingJobs[0].status):'jobWaiting'):text(stateLabels[state])
  return {id:group.id,title:group.title,items,state,statusLabel,defaultVisibleIds:visible.map(item=>item.id),summaryTargets,confirmations}
 })
}
/** Only a uniquely recorded prior child in this attempt can back a summary link. */
export function summaryJobTarget(group:WorkTraceGroupView,id:string):string|undefined{return group.summaryTargets&&Object.hasOwn(group.summaryTargets,id)?group.summaryTargets[id]:undefined}
export type {WorkTraceGroup,WorkTraceItem}

type ToolItem=Extract<WorkTraceItem,{type:'tool'}>
export function cardEntries(items:string[]){const seen=new Map<string,number>();return items.map(item=>{const count=seen.get(item)??0;seen.set(item,count+1);return {key:JSON.stringify([item,count]),text:item}})}
export type WorkTraceBlock=Extract<WorkTraceItem,{type:'chat'|'status-update'|'card'|'feature-plan'|'project-integration'|'shopify-delete'|'browser-choice'|'quality-advice'|'social-search'|'social-post'|'marketing'|'wide-research'|'job'|'job-group'|'job-summary'|'connector-inspection'|'resource-access'|'media-generation'|'image-generation'|'email-drafts'|'calendar-cards'|'calendar-search'}>|{id:string;type:'integration-card';item:ToolItem}|{id:string;type:'addon-card';item:ToolItem}|{id:string;type:'slides-card';item:ToolItem}|{id:string;type:'markdown-write-card';item:ToolItem}|{id:string;type:'plan-card';item:ToolItem}|{id:string;type:'schedule-card';item:ToolItem}|{id:string;type:'automation-card';item:ToolItem}|{id:string;type:'recorded-summary';item:ToolItem;title:string}|{id:string;type:'tools';items:ToolItem[];summary:string;visibleIds:string[];canToggle:boolean}
export function jobGroupCounts(item:Extract<WorkTraceItem,{type:'job-group'}>){return {total:item.jobs.length,done:item.jobs.filter(job=>!jobIsActive(job.status)).length,failed:item.jobs.filter(job=>job.status==='failed').length}}
/** Apply the recovered group-status precedence only to locally available rows. */
export function jobGroupStatus(item:Extract<WorkTraceItem,{type:'job-group'}>):JobStatus {
 const parent=item.parentStatus
 if(parent==='paused'||parent==='failed'||parent==='stopped')return parent
 const counts=jobGroupCounts(item)
 if(!item.loadState&&counts.total>0&&counts.done===counts.total)return item.jobs.some(job=>job.status==='stopped')?'stopped':'succeeded'
 if(item.jobs.some(job=>job.status==='running'))return 'running'
 return parent==='succeeded'?'succeeded':'pending'
}

/** A child operation's status stays independent of the enclosing turn. */
export {jobStatusWord} from './content-stream'

/** Narration stays in reading order; only consecutive tool records share a disclosure. */
export function workTraceBlocks(group:WorkTraceGroupView):WorkTraceBlock[] {
 const blocks:WorkTraceBlock[]=[]
 let batches=0
 for(const item of group.items){
  if(item.type==='job-group'){const single=singleLoadedGroupJob(item);if(single){blocks.push(single);continue}}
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
