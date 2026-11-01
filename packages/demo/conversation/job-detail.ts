import type {Snapshot} from '../model'
import {recordedReceiptJob} from '../mock/recorded-expense-job'
import {expenseTravelPrompt} from '../mock/recorded-expense-conversation'
import {taskAtAttempt} from './attempts'
import {conversationTasks} from './queries'
import type {ToolSelection} from './tool-detail'
import {taskWorkGroups} from './work-trace'

/** Group and child readers share the same task and attempt identity. */
export function jobGroupDetail(data:Snapshot,scope:string,selection:ToolSelection|undefined){
 if(!selection)return
 const source=conversationTasks(data,scope).find(task=>task.id===selection.taskId)
 const task=source&&taskAtAttempt(source,selection.attempt??source.attempt)
 if(!task)return
 const item=taskWorkGroups(task).flatMap(group=>group.items).find(item=>item.type==='job-group'&&item.id===selection.itemId)
 return item?.type==='job-group'?{task,item}:undefined
}

/** Resolve the actual saved event in the selected attempt; never borrow another job's output. */
export function jobDetail(data:Snapshot,scope:string,selection:ToolSelection|undefined){
 if(!selection)return
 const source=conversationTasks(data,scope).find(task=>task.id===selection.taskId)
 const task=source&&taskAtAttempt(source,selection.attempt??source.attempt)
 if(!task)return
 const item=taskWorkGroups(task).flatMap(group=>group.items.flatMap(item=>item.type==='job-group'?item.jobs:[item])).find(item=>item.type==='job'&&item.id===selection.itemId)
 if(!item||item.type!=='job')return
 const recorded=task.id==='example-manus-long-expense-4'&&task.attempt===1&&task.prompt===expenseTravelPrompt&&item.id==='expense-recording:receipt-example'&&item.jobId==='expense-recording:job:receipt-example'&&item.kind==='agent'&&item.agent==='本地回放'&&item.status==='succeeded'&&item.resultPreview===undefined&&item.title==='制作用于虚构报销流程的示例收据组件'&&item.detail==='本地回放：仅记录了官方可见的任务名称、耗时和状态，未采集该子任务面板的完整内容。'?recordedReceiptJob:undefined
 return {task,item,assignment:recorded?.assignment??item.detail,steps:recorded?.steps??[],result:recorded?.result??item.resultPreview}
}
