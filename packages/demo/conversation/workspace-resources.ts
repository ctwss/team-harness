import type {Artifact,Snapshot} from '../model'
import {text} from '../i18n'
import {conversationArtifact,conversationKey,conversationTasks} from './queries'
import {toolDetail,type ToolSelection} from './tool-detail'
import {jobDetail,jobGroupDetail} from './job-detail'
import {questionPreview} from './question-preview'
import {isRecordedExpensePolicy} from '../mock/recorded-expense-tool'
import {attachmentDetail,type AttachmentSelection} from './attachment-reader'
import {searchSourcesDetail} from './search-source-reader'
import {answerLinkDetail} from './answer-link-reader'

export type WorkspaceTarget={kind:'artifact';artifactId:string}|{kind:'tool';selection:ToolSelection}|{kind:'job';selection:ToolSelection}|{kind:'question';selection:ToolSelection}|{kind:'sources';selection:ToolSelection}|{kind:'link';selection:ToolSelection}|{kind:'attachment';selection:AttachmentSelection}|{kind:'panel';panel:'plan'|'files'|'plugin'|'details';taskId:string}
export interface WorkspaceResource {id:string;label:string;description:string;version?:number;icon:'tasks'|'terminal'|'folder'|'cable'|'info'|'subagents'|'paperclip'|'browser';target:WorkspaceTarget}
const artifactReaderId=(data:Snapshot,artifact:Artifact)=>artifact.development?.expenseRelease?'expense-app:'+conversationKey(data,artifact.taskId):'artifact:'+artifact.id+':'+artifact.version
/** Open readers are UI history only; the existing preview/context selection remains authoritative. */
export function workspaceResource(data:Snapshot,scope:string,target:WorkspaceTarget):WorkspaceResource|undefined {
 const tasks=conversationTasks(data,scope)
 if(target.kind==='artifact'){
  const artifact=data.artifacts.find(item=>item.id===target.artifactId&&tasks.some(task=>task.id===item.taskId))
  if(!artifact)return
  return {id:artifactReaderId(data,artifact),label:artifact.title,version:artifact.version,description:artifact.title+' · v'+artifact.version,icon:'tasks',target}
 }
 if(target.kind==='attachment'){
  const detail=attachmentDetail(data,scope,target.selection)
  if(!detail)return
  return {id:'attachment:'+JSON.stringify([target.selection.taskId,target.selection.attempt,target.selection.fileId,target.selection.origin??'any']),label:detail.file.name,description:detail.task.title+' · '+detail.file.name,icon:'paperclip',target}
 }
 if(target.kind==='sources'){
  const detail=searchSourcesDetail(data,scope,target.selection)
  if(!detail)return
  const selection={taskId:detail.task.id,attempt:detail.task.attempt,itemId:detail.eventId}
  return {id:'sources:'+JSON.stringify([selection.taskId,selection.attempt,selection.itemId]),label:text('chatSourcesCount'),description:detail.task.title,icon:'info',target:{kind:'sources',selection}}
 }
 if(target.kind==='link'){
  const detail=answerLinkDetail(data,scope,target.selection)
  if(!detail)return
  const selection={taskId:detail.task.id,attempt:detail.task.attempt,itemId:detail.blockId}
  return {id:'link:'+JSON.stringify([selection.taskId,selection.attempt,selection.itemId]),label:detail.link.title,description:detail.task.title+' · '+detail.link.title,icon:'browser',target:{kind:'link',selection}}
 }
 if(target.kind==='tool'){
  const detail=toolDetail(data,scope,target.selection)
  if(!detail)return
  const selection={taskId:detail.task.id,attempt:detail.task.attempt,itemId:detail.item.id,followLatest:target.selection.followLatest}
  if(detail.imageGeneration)return {id:'image-generation:'+JSON.stringify([selection.taskId,selection.attempt,selection.itemId]),label:text('imageGenerationWorkspace'),description:detail.item.title,icon:'tasks',target:{kind:'tool',selection}}
  if(detail.wideResearch)return {id:'wide-research:'+JSON.stringify([selection.taskId,selection.attempt,selection.itemId]),label:text('wideResearchTitle'),description:detail.wideResearch.title,icon:'subagents',target:{kind:'tool',selection}}
  if(detail.projectIntegration)return {id:'project-integration:'+JSON.stringify([selection.taskId,selection.attempt,selection.itemId]),label:detail.projectIntegration.provider==='shopify'?'Shopify 集成':'Stripe 沙盒',description:detail.item.title,icon:'cable',target:{kind:'tool',selection}}
  if(isRecordedExpensePolicy(detail.task.id,detail.recorded)){
   const artifact=conversationArtifact(data,detail.task.id)
   if(artifact?.development?.expenseRelease===2)return {id:artifactReaderId(data,artifact),label:artifact.title,version:artifact.version,description:detail.recorded.path,icon:'tasks',target:{kind:'tool',selection}}
   return {id:'expense-code',label:'费阅 · 报销与审批',description:detail.recorded.path,icon:'tasks',target:{kind:'tool',selection}}
  }
  return {id:'tool',label:text(detail.recorded?'recordedComputer':'executionRecord'),description:detail.task.title+' · '+text('attemptResult').replace('{count}',String(selection.attempt)),icon:'terminal',target:{kind:'tool',selection}}
 }
 if(target.kind==='job'){
  const detail=jobDetail(data,scope,target.selection)??jobGroupDetail(data,scope,target.selection)
  if(!detail)return
  const selection={taskId:detail.task.id,attempt:detail.task.attempt,itemId:detail.item.id}
  return {id:'job:'+JSON.stringify([selection.taskId,selection.attempt,selection.itemId]),label:detail.item.type==='job-group'?text('jobGroupTitle'):text('childAgent'),description:detail.item.title,icon:'subagents',target:{kind:'job',selection}}
 }
 if(target.kind==='question'){
  const detail=questionPreview(data,scope,target.selection)
  if(!detail)return
  const selection={taskId:detail.task.id,attempt:detail.task.attempt,itemId:detail.question.id}
  return {id:'question:'+JSON.stringify([selection.taskId,selection.attempt,selection.itemId]),label:detail.preview.title,description:detail.preview.title,icon:'tasks',target:{kind:'question',selection}}
 }
 const task=tasks.find(task=>task.id===target.taskId)
 if(!task)return
 return {id:'panel:'+target.panel,label:text(target.panel==='details'?'contextDetails':target.panel),description:task.title,icon:target.panel==='files'?'folder':target.panel==='plugin'?'cable':target.panel==='details'?'info':'tasks',target}
}
export function rememberWorkspaceResource(resources:WorkspaceResource[],current:WorkspaceResource){
 return resources.some(item=>item.id===current.id)?resources.map(item=>item.id===current.id?current:item):[...resources,current]
}
/** Keep access history separate from the stable visual order of resource tabs. */
export function rememberWorkspaceVisit(history:readonly string[],id:string){return [...history.filter(item=>item!==id),id]}
export function closeWorkspaceResource(resources:WorkspaceResource[],id:string,history:readonly string[]=[]){
 const index=resources.findIndex(item=>item.id===id),remaining=resources.filter(item=>item.id!==id)
 const recent=[...history].reverse().find(item=>remaining.some(resource=>resource.id===item))
 return {resources:remaining,next:remaining.find(resource=>resource.id===recent)??remaining[Math.min(index,remaining.length-1)]}
}
