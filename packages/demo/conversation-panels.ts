import {fixedArtifactReference,validReferences,type ConversationIntent} from './conversation/context'
import {artifactStatusLabel} from './artifacts/presentation'
import type { Artifact, Task } from './model'
import { text } from './i18n'

/** Platform-neutral data contributed by a conversation UI plugin. */
export interface ConversationPanelView {
 id:string
 kind:'suggestion'|'notice'
 surfaces:readonly ('inline'|'panel')[]
 label:string
 title:string
 description:string
 subject:string
 status:string
 actions:readonly ConversationDraftAction[]
}
export interface ConversationDraftAction {label:string;intent:Extract<ConversationIntent,{kind:'reference'}>}
export interface ConversationPanelContribution {
 id:string
 resolve(context:{task:Task;artifact?:Artifact;conversationId:string}):ConversationPanelView|undefined
}

export function createConversationPanels(){
 let entries:readonly ConversationPanelContribution[]=[]
 // Original causes stay in the owning registry, never in rendered/persisted views.
 const failures=new Map<ConversationPanelContribution,Map<string,Readonly<{taskId:string;error:unknown}>>>()
 const listeners=new Set<()=>void>()
 const publish=()=>{for(const listener of listeners)listener()}
 return {
  getSnapshot:()=>entries,
  resolve:(task:Task,artifact?:Artifact,conversationId=task.conversationId??task.id):ConversationPanelView[]=>{
   return entries.flatMap(entry=>{
    try{const view=entry.resolve({task,artifact,conversationId});if(view&&(!['suggestion','notice'].includes(view.kind)||!Array.isArray(view.surfaces)||view.surfaces.some(surface=>!['inline','panel'].includes(surface))||!Array.isArray(view.actions)||view.actions.some(action=>action.intent?.kind!=='reference'||!validReferences([action.intent.reference]))))throw new Error('Invalid conversation panel payload');failures.get(entry)?.delete(task.id);return view?[view]:[]}
    catch(error){
     let taskFailures=failures.get(entry)
     if(!taskFailures){taskFailures=new Map();failures.set(entry,taskFailures)}
     if(!taskFailures.has(task.id))console.warn('Conversation panel resolver failed',{code:'resolver-failed',pluginId:entry.id,taskId:task.id})
     taskFailures.set(task.id,{taskId:task.id,error})
     return [{id:entry.id,kind:'notice',surfaces:['inline','panel'],label:text('plugin'),title:text('pluginUnavailable'),description:text('pluginUnavailableHint'),subject:entry.id,status:'',actions:[]}]
    }
   })
  },
  getFailure:(id:string,taskId:string)=>{const entry=entries.find(item=>item.id===id);return entry?failures.get(entry)?.get(taskId):undefined},
  subscribe:(listener:()=>void)=>{listeners.add(listener);return()=>{listeners.delete(listener)}},
  register:(entry:ConversationPanelContribution)=>{
   if(entries.some(current=>current.id===entry.id))throw new Error('Conversation panel already registered: '+entry.id)
   entries=[...entries,entry];publish()
   let disposed=false
   return ()=>{if(disposed)return;disposed=true;failures.delete(entry);entries=entries.filter(current=>current!==entry);publish()}
  },
 }
}

/** Offer an artifact review only when the prompt actually targets a deliverable. */
export function reviewRequested(task:Pick<Task,'prompt'|'reviewRequired'>):boolean{
 return task.reviewRequired===true||/(?:检查|审查|审核|review)\s*(?:(?:一下|这份|本轮|当前|上述|该|我的|the|this)\s*){0,2}(?:成果|文档|报告|页面|版本|代码|文件|项目|结果|artifact|document|code)/i.test(task.prompt)
}
export const reviewConversationPanel:ConversationPanelContribution={
 id:'review',
 resolve:({task,artifact,conversationId})=>{
  if(!artifact||!reviewRequested(task))return undefined
  const subject=artifact?.title??task.title
  return {id:'review',kind:'suggestion',surfaces:['inline','panel'],label:text('plugin'),title:text('pluginReview'),description:text('pluginHint'),subject,status:artifact.development?text(artifactStatusLabel(artifact)):text('chatResultReady'),actions:[{label:text('insertContext'),intent:{kind:'reference',reference:fixedArtifactReference(conversationId,artifact),prompt:'请检查这份成果，重点关注交互和交付说明。'}}]}
 },
}
