import type {Snapshot} from '../model'
import {conversationFiles,conversationTasks} from './queries'
import {latestArtifactFamilies} from '../artifacts/queries'
import {text} from '../i18n'
import {projectWorkTrace} from './work-trace'
import {taskAtAttempt} from './attempts'

export interface ToolSelection {taskId:string;itemId:string;attempt?:number;followLatest?:boolean}
export function toolRecords(data:Snapshot,scope:string):ToolSelection[]{
 return conversationTasks(data,scope).flatMap(task=>[...(task.attemptHistory??[]).map(item=>item.attempt),task.attempt].sort((a,b)=>a-b).flatMap(attempt=>{
  const recorded=taskAtAttempt(task,attempt)
  return recorded?.workTrace?.groups.flatMap(group=>group.items.filter(item=>item.type==='tool').map(item=>({taskId:task.id,attempt,itemId:item.id})))??[]
 }))
}
export function toolNavigation(data:Snapshot,scope:string,selection:ToolSelection|undefined){
 const records=toolRecords(data,scope),current=selection?.followLatest?records.at(-1):selection
 const task=current?conversationTasks(data,scope).find(task=>task.id===current.taskId):undefined
 const attempt=current?.attempt??task?.attempt
 const index=records.findIndex(item=>item.taskId===current?.taskId&&item.attempt===attempt&&item.itemId===current?.itemId)
 return {current:index>=0?records[index]:undefined,index,total:records.length,previous:records[index-1],next:index>=0?records[index+1]:undefined,latest:records.at(-1),following:selection?.followLatest===true}
}
/** A selection resolves only within the visible conversation, including on refresh/retry. */
export function toolDetail(data:Snapshot,scope:string,selection:ToolSelection|undefined){
 const resolved=toolNavigation(data,scope,selection).current
 if(!resolved)return undefined
 const source=conversationTasks(data,scope).find(task=>task.id===resolved.taskId)
 const task=source&&taskAtAttempt(source,resolved.attempt??source.attempt)
 if(!task)return undefined
 const group=projectWorkTrace(task).find(group=>group.items.some(item=>item.id===resolved.itemId))
 const item=group?.items.find(item=>item.id===resolved.itemId)
 if(!group||!item||item.type!=='tool')return undefined
 const state=item.status==='succeeded'?'completed':item.status==='failed'?'failed':group.state
 const statusLabel=text(state==='completed'?'chatSettled':state==='waiting'?(task.question&&!task.question.response?'waitingAnswer':'waitingControl'):state==='stopped'?'cancelled':state==='failed'?'failed':'running')
 return {task,group,item,state,statusLabel,machineName:data.machines.find(machine=>machine.id===task.machineId)?.name??task.machineId,attachments:(task.attachments??[]).filter(file=>item.resources?.attachmentIds?.includes(file.id)),artifacts:data.artifacts.filter(artifact=>artifact.taskId===task.id&&item.resources?.artifactIds?.includes(artifact.id)),members:(task.delegations??[]).map(member=>({...member,name:data.bots.find(bot=>bot.id===member.botId)?.name??member.botId}))}
}
export function conversationResources(data:Snapshot,scope:string){
 const ids=new Set(conversationTasks(data,scope).map(task=>task.id))
 return {uploads:conversationFiles(data,scope),families:latestArtifactFamilies(data.artifacts.filter(artifact=>ids.has(artifact.taskId)))}
}
