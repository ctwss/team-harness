import {recordedActionId,type Snapshot,type WorkTraceItem} from '../model'
import {conversationFiles,conversationTasks} from './queries'
import {latestArtifactFamilies} from '../artifacts/queries'
import {text} from '../i18n'
import {projectWorkTrace,taskWorkGroups} from './work-trace'
import {taskAtAttempt} from './attempts'
import {waitingForAnswer} from './question'
import type {ChatAttachment} from '../attachments'
import {taskMarkdownResources} from './markdown-resources'
import {contentFiles} from './content-stream'
import {integrationResultId,type IntegrationResult} from './integration-read'
import {canOpenAddon} from './addon-card'
import {projectIntegrationActionable,projectIntegrationDescription,projectIntegrationTitle,type ProjectIntegrationEvent} from './project-integration'
import type {WideResearchEvent} from './wide-research'
import {imageGenerationCounts,type ImageGenerationEvent} from './image-generation'
import {toolCanOpen} from './tool-presentation'
import {answerFiles} from './answer-text'
import type {AnswerLink} from './answer-link'
import type {MediaGenerationEvent} from './media-generation'

/** UI navigation belongs to the selected recorded event; it is never persisted as task data. */
export interface JobNavigation {taskId:string;itemId:string;attempt?:number;jobPanel?:'list'|'detail';jobBack?:JobNavigation}
export interface ToolSelection extends JobNavigation {followLatest?:boolean}
export function toolRecords(data:Snapshot,scope:string):ToolSelection[]{
 return conversationTasks(data,scope).flatMap(task=>[...(task.attemptHistory??[]).map(item=>item.attempt),task.attempt].sort((a,b)=>a-b).flatMap(attempt=>{
  const recorded=taskAtAttempt(task,attempt)
  return recorded?taskWorkGroups(recorded).flatMap(group=>group.items.flatMap(item=>item.type==='wide-research'||item.type==='image-generation'&&item.images.length?[{taskId:task.id,attempt,itemId:item.id}]:item.type==='project-integration'?(item.status==='pending'?[]:[{taskId:task.id,attempt,itemId:item.id}]):item.type!=='tool'?[]:item.output?.kind==='addon'&&!canOpenAddon(item)?[]:item.output?.kind==='automation'&&(!item.output.owner||item.output.state!=='ready')?[]:item.output?.kind==='integration'?(item.status==='succeeded'&&!item.output.error?item.output.results.map(result=>({taskId:task.id,attempt,itemId:integrationResultId(item.id,result.id)})):[]):item.summaryOnly?(item.observedActions??[]).flatMap((action,index)=>action.detail?[{taskId:task.id,attempt,itemId:recordedActionId(item.id,index)}]:[]):toolCanOpen(item)?[{taskId:task.id,attempt,itemId:item.id}]:[])):[]
 }))
}
export function toolNavigation(data:Snapshot,scope:string,selection:ToolSelection|undefined){
 const records=toolRecords(data,scope),current=selection?.followLatest?records.at(-1):selection
 const task=current?conversationTasks(data,scope).find(task=>task.id===current.taskId):undefined
 const attempt=current?.attempt??task?.attempt
 const index=records.findIndex(item=>item.taskId===current?.taskId&&item.attempt===attempt&&item.itemId===current?.itemId)
 return {current:index>=0?records[index]:undefined,index,total:records.length,records,previous:records[index-1],next:index>=0?records[index+1]:undefined,latest:records.at(-1),following:selection?.followLatest===true}
}
/** A selection resolves only within the visible conversation, including on refresh/retry. */
export function toolDetail(data:Snapshot,scope:string,selection:ToolSelection|undefined){
 const resolved=toolNavigation(data,scope,selection).current
 if(!resolved)return undefined
 const source=conversationTasks(data,scope).find(task=>task.id===resolved.taskId)
 const task=source&&taskAtAttempt(source,resolved.attempt??source.attempt)
 if(!task)return undefined
 const groups=projectWorkTrace(task)
 let group:typeof groups[number]|undefined,item:Extract<WorkTraceItem,{type:'tool'}>|undefined,recorded:NonNullable<Extract<WorkTraceItem,{type:'tool'}>['observedActions']>[number]['detail'],integrationResult:IntegrationResult|undefined,projectIntegration:ProjectIntegrationEvent|undefined,wideResearch:WideResearchEvent|undefined,imageGeneration:ImageGenerationEvent|undefined
 for(const candidate of groups){
  for(const event of candidate.items){
   if(event.type==='image-generation'&&event.id===resolved.itemId&&event.images.length){
    const counts=imageGenerationCounts(event);group=candidate;imageGeneration=event
    item={id:event.id,type:'tool',tool:'team',title:text('imageGenerationTitle'),status:counts.running?'running':counts.completed?'succeeded':counts.failed?'failed':'running',output:{kind:'team',summary:text('imageGenerationProgress').replace('{completed}',String(counts.completed)).replace('{total}',String(counts.total))}};break
   }
   if(event.type==='wide-research'&&event.id===resolved.itemId){
    group=candidate;wideResearch=event
    item={id:event.id,type:'tool',tool:'team',title:event.title,status:event.status==='error'?'failed':event.status==='success'?'succeeded':'running',output:{kind:'team',summary:event.title}};break
   }
   if(event.type==='project-integration'&&event.id===resolved.itemId&&event.status!=='pending'){
    group=candidate;projectIntegration=projectIntegrationActionable(data,task.id,task.attempt)?event:{...event,readOnly:true}
    item={id:event.id,type:'tool',tool:'team',title:projectIntegrationTitle(event),status:event.status==='error'?'failed':'succeeded',output:{kind:'team',summary:projectIntegrationDescription(event)}};break
   }
   if(event.type!=='tool')continue
   if(event.output?.kind==='integration'){
    const result=event.status==='succeeded'&&!event.output.error?event.output.results.find(result=>integrationResultId(event.id,result.id)===resolved.itemId):undefined
    if(result){group=candidate;item={...event,id:resolved.itemId};integrationResult=result;break}
    continue
   }
   if(event.id===resolved.itemId&&!event.summaryOnly){group=candidate;item=event;break}
   const index=event.observedActions?.findIndex((action,index)=>!!action.detail&&recordedActionId(event.id,index)===resolved.itemId)??-1
   if(index<0)continue
   const action=event.observedActions![index];recorded=action.detail!
   item={id:resolved.itemId,type:'tool',tool:recorded.kind==='search'?'browser':recorded.kind,title:action.title,status:event.status,output:recorded.kind==='terminal'?{kind:'terminal',command:recorded.command,output:recorded.output}:recorded.kind==='file'?{kind:'file',operation:'write',content:recorded.content}:{kind:'browser',title:action.title,summary:'',query:recorded.query,results:recorded.results}}
   group=candidate;break
  }
  if(item)break
 }
 if(!group||!item)return undefined
 const counts=imageGeneration&&imageGenerationCounts(imageGeneration)
 const state=counts?(counts.running?(group.state==='completed'?'running':group.state):counts.completed?'completed':counts.failed?'failed':'stopped'):item.status==='succeeded'?'completed':item.status==='failed'?'failed':group.state
 const statusLabel=text(state==='completed'?'chatSettled':state==='waiting'?(waitingForAnswer(task)?'waitingAnswer':'waitingControl'):state==='stopped'?'cancelled':state==='failed'?'failed':'running')
 const canvasVideos=imageGeneration?groups.flatMap(candidate=>candidate.items.filter((event):event is MediaGenerationEvent=>event.type==='media-generation'&&event.mediaType==='video'&&event.canvas?.imageEventId===imageGeneration!.id)):[]
 return {task,group,item,recorded,integrationResult,projectIntegration,wideResearch,imageGeneration,canvasVideos,state,statusLabel,machineName:data.machines.find(machine=>machine.id===task.machineId)?.name??task.machineId,attachments:(taskMarkdownResources(task).attachments??[]).filter(file=>item.resources?.attachmentIds?.includes(file.id)),artifacts:data.artifacts.filter(artifact=>artifact.taskId===task.id&&item.resources?.artifactIds?.includes(artifact.id)),members:(task.delegations??[]).map(member=>({...member,name:data.bots.find(bot=>bot.id===member.botId)?.name??member.botId}))}
}
export function conversationResources(data:Snapshot,scope:string){
 const tasks=conversationTasks(data,scope),ids=new Set(tasks.map(task=>task.id))
 const attempts=tasks.flatMap(task=>[...(task.attemptHistory??[]).map(item=>item.attempt),task.attempt].sort((a,b)=>a-b).map(attempt=>({task,attempt,recorded:taskAtAttempt(task,attempt)})))
 const replies:ReplyFile[]=attempts.flatMap(({task,attempt,recorded})=>{
  const seen=new Set<string>()
  const files=[...contentFiles(recorded?.contentStream),...answerFiles(recorded?.answer.contents)]
  return files.flatMap(file=>{if(seen.has(file.id))return [];seen.add(file.id);return [{key:JSON.stringify([task.id,attempt,file.id]),taskId:task.id,taskTitle:task.title,attempt,file}]})
 })
 const links:ReplyLink[]=attempts.flatMap(({task,attempt,recorded})=>{
  const events=recorded?.contentStream?.items.filter(item=>item.type==='answer')??[],event=events.length===1?events[0]:undefined
  const actionEventId=task.id===tasks.at(-1)?.id&&task.attempt===attempt&&!['failed','cancelled'].includes(task.status)&&event?.type==='answer'&&!event.readOnly?event.id:undefined
  return (recorded?.answer.contents?.blocks??[]).flatMap(block=>block.type==='link'?[{key:JSON.stringify([task.id,attempt,block.id]),taskId:task.id,taskTitle:task.title,attempt,blockId:block.id,link:block.link,...(actionEventId?{actionEventId}:{})}]:[])
 })
 return {uploads:conversationFiles(data,scope),replies,links,families:latestArtifactFamilies(data.artifacts.filter(artifact=>ids.has(artifact.taskId)))}
}
/** Reply attachments are fixed to their turn and attempt; they need not be generated files. */
export interface ReplyFile {key:string;taskId:string;taskTitle:string;attempt:number;file:ChatAttachment}
/** Link cards use their own answer-block identity, even when URLs or titles repeat. */
export interface ReplyLink {key:string;taskId:string;taskTitle:string;attempt:number;blockId:string;link:AnswerLink;actionEventId?:string}
