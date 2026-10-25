import type {Snapshot} from '../model'
import {conversationFiles,conversationTasks} from './queries'
import {latestArtifactFamilies} from '../artifacts/queries'
import {text} from '../i18n'
import {projectWorkTrace} from './work-trace'

export interface ToolSelection {taskId:string;itemId:string}
/** A selection resolves only within the visible conversation, including on refresh/retry. */
export function toolDetail(data:Snapshot,scope:string,selection:ToolSelection|undefined){
 if(!selection)return undefined
 const task=conversationTasks(data,scope).find(task=>task.id===selection.taskId)
 if(!task)return undefined
 const group=projectWorkTrace(task).find(group=>group.items.some(item=>item.id===selection.itemId))
 const item=group?.items.find(item=>item.id===selection.itemId)
 if(!group||!item||item.type!=='tool')return undefined
 const state=item.status==='succeeded'?'completed':item.status==='failed'?'failed':group.state
 const statusLabel=text(state==='completed'?'chatSettled':state==='waiting'?(task.question&&!task.question.response?'waitingAnswer':'waitingControl'):state==='stopped'?'cancelled':state==='failed'?'failed':'running')
 return {task,group,item,state,statusLabel,machineName:data.machines.find(machine=>machine.id===task.machineId)?.name??task.machineId,attachments:(task.attachments??[]).filter(file=>item.resources?.attachmentIds?.includes(file.id)),artifacts:data.artifacts.filter(artifact=>artifact.taskId===task.id&&item.resources?.artifactIds?.includes(artifact.id)),members:(task.delegations??[]).map(member=>({...member,name:data.bots.find(bot=>bot.id===member.botId)?.name??member.botId}))}
}
export function conversationResources(data:Snapshot,scope:string){
 const ids=new Set(conversationTasks(data,scope).map(task=>task.id))
 return {uploads:conversationFiles(data,scope),families:latestArtifactFamilies(data.artifacts.filter(artifact=>ids.has(artifact.taskId)))}
}
