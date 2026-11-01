import type {Snapshot,Task} from '../model'
import {sameAttachment,type ChatAttachment} from '../attachments'
import {conversationTasks} from './queries'
import {conversationResources} from './tool-detail'
import {taskAttachmentDetail,type AttachmentSelection} from './attachment-reader'

export interface NavigatorFile {key:string;selection:AttachmentSelection;file:ChatAttachment;taskTitle:string}
/** List only recorded files that the current conversation can resolve unambiguously. */
export function fileNavigatorEntries(data:Snapshot,scope:string):NavigatorFile[]{
 const tasks=conversationTasks(data,scope),replies=conversationResources(data,scope).replies,result:NavigatorFile[]=[],keys=new Set<string>()
 const repliesByTask=new Map<string,typeof replies>()
 for(const reply of replies){const group=repliesByTask.get(reply.taskId)??[];group.push(reply);repliesByTask.set(reply.taskId,group)}
 function add(task:Task,selection:AttachmentSelection,file:ChatAttachment){
  const detail=taskAttachmentDetail(task,selection)
  if(!detail||!sameAttachment(detail.file,file))return
  const key=JSON.stringify([selection.taskId,selection.attempt,selection.origin,selection.fileId])
  if(!keys.has(key)){keys.add(key);result.push({key,selection,file,taskTitle:task.title})}
 }
 for(const task of tasks){
  for(const file of task.attachments??[])add(task,{taskId:task.id,attempt:task.attempt,fileId:file.id,origin:'upload'},file)
  for(const reply of repliesByTask.get(task.id)??[])add(task,{taskId:reply.taskId,attempt:reply.attempt,fileId:reply.file.id,origin:'reply'},reply.file)
 }
 return result
}
export function navigatorSelected(entries:readonly NavigatorFile[],selection:AttachmentSelection|undefined):string|undefined{
 if(!selection)return
 const matches=entries.filter(item=>item.selection.taskId===selection.taskId&&item.selection.attempt===selection.attempt&&item.selection.fileId===selection.fileId&&(!selection.origin||item.selection.origin===selection.origin))
 return matches.length===1?matches[0].key:undefined
}
