import type {Snapshot,Task} from '../model'
import {conversationScope} from '../collaboration'
import {conversationTasks} from './queries'
import {taskAtAttempt} from './attempts'
import {text} from '../i18n'
import {validForkWorkspaceChoice,type ForkWorkspaceChoice} from './fork-workspace'

/** Fixed identities into retained public turns; never an editable copy of model history. */
export interface BranchContext {schema:1;conversationId:string;taskId:string;title:string;messageIds?:string[];workspace?:ForkWorkspaceChoice;turns:{taskId:string;attempt:number}[]}
/** A recorded fork event owns its divider when it identifies this same source. */
export function showBranchOrigin(task:Task):boolean {
 const branch=task.branch
 return !!branch&&!task.contentStream?.items.some(event=>event.type==='session-forked'&&(event.sourceSessionId===branch.conversationId||event.sourceSessionId===branch.taskId))
}
export function validBranch(value:unknown):value is BranchContext {
 if(!value||typeof value!=='object')return false
 const branch=value as Partial<BranchContext>
 return (branch.workspace===undefined||validForkWorkspaceChoice(branch.workspace))&&(branch.messageIds===undefined||Array.isArray(branch.messageIds)&&branch.messageIds.length<=10000&&new Set(branch.messageIds).size===branch.messageIds.length&&branch.messageIds.every(id=>typeof id==='string'&&id.length>0&&id.length<=240))&&branch.schema===1&&[branch.conversationId,branch.taskId,branch.title].every(value=>typeof value==='string'&&value.length>0&&value.length<=240)&&Array.isArray(branch.turns)&&branch.turns.length>0&&branch.turns.length<=10000&&new Set(branch.turns.map(item=>item?.taskId)).size===branch.turns.length&&branch.turns.every(item=>item&&typeof item.taskId==='string'&&item.taskId.length>0&&item.taskId.length<=240&&Number.isSafeInteger(item.attempt)&&item.attempt>0)&&branch.turns.at(-1)?.taskId===branch.taskId
}
export function resolveBranch(data:Snapshot,branch:BranchContext):Task[] {
 if(!validBranch(branch))throw new Error(text('branchUnavailable'))
 if(branch.messageIds?.some(id=>!data.messages.some(message=>message.id===id&&conversationScope(data,message.conversationId??message.taskId??'')===branch.conversationId)))throw new Error(text('branchUnavailable'))
 const candidates=conversationTasks(data,branch.taskId),end=candidates.findIndex(task=>task.id===branch.taskId)
 if(conversationScope(data,branch.taskId)!==branch.conversationId||end<0||end+1!==branch.turns.length)throw new Error(text('branchUnavailable'))
 return branch.turns.map((entry,index)=>{
  const source=candidates[index],turn=source?.id===entry.taskId?taskAtAttempt(source,entry.attempt):undefined
  if(!turn||['queued','running'].includes(turn.status))throw new Error(text('branchUnavailable'))
  return turn
 })
}
