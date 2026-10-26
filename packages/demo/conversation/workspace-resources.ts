import type {Snapshot} from '../model'
import {text} from '../i18n'
import {conversationTasks} from './queries'
import {toolDetail,type ToolSelection} from './tool-detail'

export type WorkspaceTarget={kind:'artifact';artifactId:string}|{kind:'tool';selection:ToolSelection}|{kind:'panel';panel:'plan'|'files'|'plugin'|'details';taskId:string}
export interface WorkspaceResource {id:string;label:string;description:string;version?:number;icon:'tasks'|'terminal'|'folder'|'cable'|'info';target:WorkspaceTarget}
/** Open readers are UI history only; the existing preview/context selection remains authoritative. */
export function workspaceResource(data:Snapshot,scope:string,target:WorkspaceTarget):WorkspaceResource|undefined {
 const tasks=conversationTasks(data,scope)
 if(target.kind==='artifact'){
  const artifact=data.artifacts.find(item=>item.id===target.artifactId&&tasks.some(task=>task.id===item.taskId))
  if(!artifact)return
  return {id:'artifact:'+artifact.id+':'+artifact.version,label:artifact.title,version:artifact.version,description:artifact.title+' · v'+artifact.version,icon:'tasks',target}
 }
 if(target.kind==='tool'){
  const detail=toolDetail(data,scope,target.selection)
  if(!detail)return
  const selection={taskId:detail.task.id,attempt:detail.task.attempt,itemId:detail.item.id,followLatest:target.selection.followLatest}
  return {id:'tool',label:text('executionRecord'),description:detail.task.title+' · '+text('attemptResult').replace('{count}',String(selection.attempt)),icon:'terminal',target:{kind:'tool',selection}}
 }
 const task=tasks.find(task=>task.id===target.taskId)
 if(!task)return
 return {id:'panel:'+target.panel,label:text(target.panel==='details'?'contextDetails':target.panel),description:task.title,icon:target.panel==='files'?'folder':target.panel==='plugin'?'cable':target.panel==='details'?'info':'tasks',target}
}
export function rememberWorkspaceResource(resources:WorkspaceResource[],current:WorkspaceResource){
 return resources.some(item=>item.id===current.id)?resources.map(item=>item.id===current.id?current:item):[...resources,current]
}
export function closeWorkspaceResource(resources:WorkspaceResource[],id:string){
 const index=resources.findIndex(item=>item.id===id),remaining=resources.filter(item=>item.id!==id)
 return {resources:remaining,next:remaining[Math.min(index,remaining.length-1)]}
}
