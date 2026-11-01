import type {JobGroupTraceItem,JobTraceItem,Snapshot,Task} from '../model'
import {taskAtAttempt} from './attempts'
import {jobDetail,jobGroupDetail} from './job-detail'
import {jobGroupCanStop,jobIsActive} from './job-status'
import {conversationTasks} from './queries'
import type {ToolSelection} from './tool-detail'
import {jobGroupStatus,taskWorkGroups} from './work-trace'
import type {WorkCardAction} from './work-card-action'

export type JobPanelKind='agent'|'process'
export interface JobPanelEntry {key:string;task:Task;item:JobTraceItem|JobGroupTraceItem;active:boolean}
export function jobPanelKind(item:JobPanelEntry['item']):JobPanelKind{return item.type==='job'?(item.kind==='exec'?'process':'agent'):item.jobs.length&&item.jobs.every(child=>child.kind==='exec')?'process':'agent'}
/** Both clients use the same identity and completeness checks for local stop actions. */
export function jobPanelStopAction(entry:JobPanelEntry):WorkCardAction|undefined {
 const item=entry.item
 if(item.type==='job')return item.stopAllowed&&jobIsActive(item.status)?{kind:'job-stop',childId:item.id,jobId:item.jobId}:undefined
 const identity=item.identity
 return identity&&jobGroupCanStop(item)?{kind:'job-group-stop',childId:item.id,parentJobId:identity.parentJobId,groupKey:identity.groupKey}:undefined
}

/** A workflow delivery can open the session list even when its job row was not recorded. */
export function workflowListAnchor(data:Snapshot,scope:string,selection:ToolSelection|undefined){
 if(selection?.jobPanel!=='list')return
 const source=conversationTasks(data,scope).find(task=>task.id===selection.taskId)
 const task=source&&taskAtAttempt(source,selection.attempt??source.attempt)
 if(!task)return
 const matches=task.contentStream?.items.filter(item=>item.id===selection.itemId)??[]
 const event=matches.length===1?matches[0]:undefined
 return event?.type==='workflow-delivery'&&event.kind==='workflow'&&!event.readOnly?{task,event}:undefined
}

/** Only explicit recorded events are shown; no parent, child, or paging data is invented. */
export function jobPanelEntries(data:Snapshot,scope:string,kind:JobPanelKind):{running:JobPanelEntry[];finished:JobPanelEntry[]} {
 const entries:JobPanelEntry[]=[]
 for(const source of conversationTasks(data,scope)){
  for(const attempt of [...(source.attemptHistory??[]).map(item=>item.attempt),source.attempt]){
   const task=taskAtAttempt(source,attempt)
   if(!task)continue
   for(const item of taskWorkGroups(task).flatMap(group=>group.items)){
    if(item.type!=='job'&&item.type!=='job-group')continue
    if(jobPanelKind(item)!==kind)continue
    entries.push({key:JSON.stringify([task.id,task.attempt,item.id]),task,item,active:jobIsActive(item.type==='job'?item.status:jobGroupStatus(item))})
   }
  }
 }
 return {running:entries.filter(entry=>entry.active),finished:entries.filter(entry=>!entry.active)}
}

/** The source session summary shows active jobs first and the most recent recorded jobs next. */
export function jobPanelSummaries(data:Snapshot,scope:string){
 return (['agent','process'] as const).flatMap(kind=>{
  const entries=jobPanelEntries(data,scope,kind)
  const jobs=[...entries.running.reverse(),...entries.finished.reverse()]
  return jobs.length?[{kind,jobs}]:[]
 })
}

/** Workflow cards open the list; ordinary cards open their recorded detail. */
export function jobPanelState(data:Snapshot,scope:string,selection:ToolSelection|undefined){
 const detail=jobDetail(data,scope,selection),group=jobGroupDetail(data,scope,selection),anchor=workflowListAnchor(data,scope,selection)
 // The mobile compiler forwards an omitted optional event argument as null.
 const list=!!anchor||selection?.jobPanel==='list'&&!!(detail||group)||!!detail&&selection?.jobPanel==null&&detail.item.kind==='workflow'
 const kind:JobPanelKind=detail?jobPanelKind(detail.item):group?jobPanelKind(group.item):'agent'
 const candidate=selection?.jobBack
 const back=candidate&&(jobDetail(data,scope,candidate)||jobGroupDetail(data,scope,candidate)||workflowListAnchor(data,scope,candidate))?candidate:undefined
 return {detail,group,anchor,list,kind,back}
}

/** Resolve the visible panel and the retained list/group panes from one navigation state. */
export function jobWorkspaceState(data:Snapshot,scope:string,selection:ToolSelection|undefined){
 const panel=jobPanelState(data,scope,selection)
 const groupPane=panel.group??(panel.back?.jobPanel==='detail'?jobGroupDetail(data,scope,panel.back):undefined)
 const listSelection=panel.list?selection:panel.back?.jobPanel==='list'?panel.back:panel.back?.jobBack?.jobPanel==='list'?panel.back.jobBack:undefined
 const entries=listSelection?jobPanelEntries(data,scope,jobPanelState(data,scope,listSelection).kind):undefined
 return {...panel,groupPane,listSelection,entries}
}

export function jobSummarySelection(entry:JobPanelEntry,anchor:JobPanelEntry,list:boolean):ToolSelection {
 return {taskId:entry.task.id,attempt:entry.task.attempt,itemId:entry.item.id,jobPanel:list?'list':'detail',...(list?{}:{jobBack:{taskId:anchor.task.id,attempt:anchor.task.attempt,itemId:anchor.item.id,jobPanel:'list' as const}})}
}
export function jobListSelection(entry:JobPanelEntry,anchor:ToolSelection,itemId?:string):ToolSelection {
 return {taskId:entry.task.id,attempt:entry.task.attempt,itemId:itemId??entry.item.id,jobPanel:'detail',jobBack:{taskId:anchor.taskId,attempt:anchor.attempt,itemId:anchor.itemId,jobPanel:'list'}}
}
export function jobChildSelection(group:NonNullable<ReturnType<typeof jobGroupDetail>>,current:ToolSelection|undefined,itemId:string):ToolSelection {
 return {taskId:group.task.id,attempt:group.task.attempt,itemId,jobPanel:'detail',jobBack:{taskId:group.task.id,attempt:group.task.attempt,itemId:group.item.id,jobPanel:'detail',jobBack:current?.jobBack}}
}
