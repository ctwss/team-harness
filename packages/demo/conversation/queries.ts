import type {Snapshot,Task,Artifact,ConversationWork} from '../model'
import type {ChatAttachment} from '../attachments'
import {conversationTask,conversationScope,conversationMessages} from '../collaboration'

export function conversationTasks(data:Snapshot,id:string):Task[]{
 const turns:Task[]=[],seen=new Set<string>()
 let task=conversationTask(data,id)
 while(task&&!seen.has(task.id)){seen.add(task.id);turns.unshift(task);task=data.tasks.find(item=>item.id===task?.parentTaskId)}
 return turns
}
/** Latest actual delivery in this conversation, including across discussion-only turns. */
export function conversationArtifact(data:Snapshot,id:string):Artifact|undefined {
 const artifacts=new Map(data.artifacts.map(a=>[a.id,a]))
 for(const task of conversationTasks(data,id).reverse()){const artifact=task.artifactId?artifacts.get(task.artifactId):undefined;if(artifact)return artifact}
 return undefined
}
/** Stable UI scope for a draft across all turns in one conversation. */
export function conversationKey(data:Snapshot,id?:string):string {
 return conversationScope(data,id)
}
export function conversationWork(data:Snapshot,id:string):ConversationWork|undefined {
 return data.conversationWork.find(work=>work.rootTaskId===conversationKey(data,id))
}
export function conversationFiles(data:Snapshot,id:string):ChatAttachment[] {
 const found=new Map<string,ChatAttachment>()
 for(const task of conversationTasks(data,id))for(const file of task.attachments??[])found.set(file.id,file)
 for(const message of conversationMessages(data,id))for(const file of message.attachments??[])found.set(file.id,file)
 return [...found.values()]
}
