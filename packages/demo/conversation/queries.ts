import {text} from '../i18n'
import type {ContextReference} from './context'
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

export type ContextPanel='details'|'plan'|'files'|'plugin'
export function relatedContent(data:Snapshot,id:string,panels:readonly ContextPanel[]){
 const tasks=new Set(conversationTasks(data,id).map(task=>task.id)),artifacts=data.artifacts.filter(artifact=>tasks.has(artifact.taskId))
 const latest=artifacts.filter(artifact=>!artifacts.some(next=>next.previousArtifactId===artifact.id))
 return [...latest.map(artifact=>({id:'artifact:'+artifact.id,label:artifact.title,artifactId:artifact.id,panel:undefined as ContextPanel|undefined})),...panels.map(panel=>({id:'context:'+panel,label:text(panel==='details'?'contextDetails':panel),artifactId:undefined as string|undefined,panel}))]
}

/** The fixed sources saved with the delivery (or its legacy generating task); never infer links from prose. */
export function artifactSources(data:Snapshot,artifact:Artifact):ContextReference[]{
 const source=data.tasks.find(task=>task.id===artifact.taskId)
 const scope=conversationKey(data,artifact.taskId)
 return (artifact.references??source?.references??[]).filter(reference=>reference.artifactId!==artifact.id&&reference.conversationId===scope&&data.artifacts.some(item=>item.id===reference.artifactId&&item.version===reference.version&&item.taskId===reference.taskId&&reference.contentId===item.taskId+':artifact:'+item.id&&conversationKey(data,item.taskId)===scope))
}
export function conversationFileOrigin(data:Snapshot,id:string,fileId:string):string|undefined {
 const sources=[...conversationTasks(data,id).filter(task=>task.attachments?.some(file=>file.id===fileId)).map(task=>({id:task.id,created:task.started})),...conversationMessages(data,id).filter(message=>message.attachments?.some(file=>file.id===fileId)).map(message=>({id:message.id,created:message.created}))]
 return sources.sort((a,b)=>b.created-a.created)[0]?.id
}
