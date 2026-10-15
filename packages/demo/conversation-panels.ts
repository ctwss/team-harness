import type { Artifact, Task } from './model'
import { text } from './i18n'

/** Platform-neutral data contributed by a conversation UI plugin. */
export interface ConversationPanelView {
 id:string
 label:string
 title:string
 description:string
 subject:string
 status:string
 draftSuggestion:string
}
export interface ConversationPanelContribution {
 id:string
 resolve(context:{task:Task;artifact?:Artifact}):ConversationPanelView|undefined
}

export function createConversationPanels(){
 let entries:readonly ConversationPanelContribution[]=[]
 const listeners=new Set<()=>void>()
 const publish=()=>{for(const listener of listeners)listener()}
 return {
  getSnapshot:()=>entries,
  subscribe:(listener:()=>void)=>{listeners.add(listener);return()=>{listeners.delete(listener)}},
  register:(entry:ConversationPanelContribution)=>{
   if(entries.some(current=>current.id===entry.id))throw new Error('Conversation panel already registered: '+entry.id)
   entries=[...entries,entry];publish()
   let disposed=false
   return ()=>{if(disposed)return;disposed=true;entries=entries.filter(current=>current!==entry);publish()}
  },
 }
}

export function resolveConversationPanels(entries:readonly ConversationPanelContribution[],task:Task,artifact?:Artifact):ConversationPanelView[]{
 return entries.flatMap(entry=>{const view=entry.resolve({task,artifact});return view?[view]:[]})
}

export const reviewConversationPanel:ConversationPanelContribution={
 id:'review',
 resolve:({task,artifact})=>{
  const subject=artifact?.title??task.title
  return {id:'review',label:text('plugin'),title:text('pluginReview'),description:text('pluginHint'),subject,status:text(artifact?'chatResultReady':'chatStreaming'),draftSuggestion:'请检查本轮成果：'+subject+'，重点关注交互和交付说明。'}
 },
}
