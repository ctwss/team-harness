import {projectDeliveryView,projectPlatform} from './project-delivery'
import {projectIntegrationActionable} from './project-integration'
import {attemptViews,taskPromptStarted} from './attempts'
import {activeQuestion,waitingForAnswer} from './question'
import {isWorkEvent} from './content-stream'
import {visibleSchedule} from './scheduled-task'
import {paymentVisible} from './payment-request'
import {workflowVisible} from './workflow'
import {interactionVisible} from './interaction-request'
import {serviceNoticeActionable,serviceNoticeVisible} from './service-notice'
import {canRecoverAuthorization} from './client-authorization'
import {videoRequestVisible} from './video-approval'
import {sessionEventVisible} from './session-events'
import {configSuggestionActionable,resolveConfigSuggestion} from './config-suggestion'
import {browserSuggestionVisible} from './browser-suggestion'
import {marketingModeVisible} from './marketing-mode'
import {surveyActionable} from './response-survey'
import {answerSearchSources} from './search-sources'
import {plainSummary} from '../turn-navigation'
import {conversationData,type ConversationData} from './data-view'
import {availableReferences,fixedArtifactReference,type ArtifactReference,type ContextReference} from './context'
import { isCurrentArtifact,developmentDecisionTask } from '../artifacts/queries'
import {artifactKind} from '../artifacts/presentation'
import { conversationInfo,conversationMessages,conversationTask,delegationStatus,messageAuthor,recoverySuccessor } from '../collaboration'
import {reviewRequested,type ConversationPanelView,type createConversationPanels} from '../conversation-panels'
import { directions,stageLabel } from '../development'
import { text,type Word } from '../i18n'
import { answerFor } from '../mock/replies'
import {recordedAnswerView} from './answer-text'
import { projectWorkTrace,splitWorkTraceAtQuestion,taskWorkGroups,workTraceSummary,type WorkTraceGroupView } from './work-trace'
import {hideHistoryInvisible,projectTurnDelivery,taskCompletedAt,type TurnDelivery} from './delivery'
import {replyCreateVisible,websiteSuggestionVisible} from './reply-create'
import type { Artifact,ChatEventStatus,ConversationWork,Snapshot,Task } from '../model'
import type {ChatAttachment} from '../attachments'
import { artifactSources,conversationArtifact,conversationFiles,conversationKey,conversationTasks,conversationWork } from './queries'

export function taskStatusLabel(task:Task):Word {
 if(waitingForAnswer(task))return 'waitingAnswer'
 if(task.pausedAt!==undefined&&['queued','running'].includes(task.status))return 'waitingControl'
 if(task.status==='succeeded'&&task.chatOnly)return 'chatSettled'
 if(task.status==='succeeded')return task.reviewRequired?'succeeded':'chatSettled'
 return task.status
}


export type TurnActivityState='running'|'waiting'|'stopped'|'failed'|'completed'
export interface TaskActivityView {title:string;statistics:string;heading:Word;currentAction?:string;visible:boolean;label:string;state:TurnActivityState;compact:boolean;busy:boolean;paused:boolean;generating:boolean;defaultExpanded:boolean;summary:Word;events:NonNullable<Task['events']>;processEvents:NonNullable<Task['events']>;durationSeconds?:number;completedAt?:number}

/** Use the two most significant adjacent units for a recorded work duration. */
export function compactWorkDuration(seconds:number):string {
 const units=[{size:86400,label:'d'},{size:3600,label:'h'},{size:60,label:'m'},{size:1,label:'s'}]
 const index=units.findIndex(unit=>seconds>=unit.size),first=index<0?units.length-1:index
 const value=Math.floor(seconds/units[first].size),next=units[first+1]
 const remainder=next?Math.floor(seconds%units[first].size/next.size):0
 return value+units[first].label+(remainder?' '+remainder+next.label:'')
}
/** The live clock sums the same recorded execution intervals as completion. */
export function ongoingWorkDuration(events:NonNullable<Task['events']>,now:number):string {
 let active:number|undefined,total=0,previous=-Infinity
 for(const event of events){
  if(!Number.isFinite(event.at)||event.at<previous||event.at>now)continue
  previous=event.at
  if(event.status==='queued'||event.status==='running')active??=event.at
  else if(event.status==='waitingAnswer'||event.status==='waitingControl'||['succeeded','failed','cancelled'].includes(event.status)){
   if(active!==undefined){total+=event.at-active;active=undefined}
  }
 }
 if(active!==undefined)total+=now-active
 return '已工作 '+compactWorkDuration(Math.floor(Math.max(0,total)/1000))
}
/** Sum only recorded execution intervals, excluding each wait between questions. */
function recordedWorkSeconds(events:NonNullable<Task['events']>,finishedAt:number):number|undefined {
 let active:number|undefined,total=0,previous=-Infinity,ended=false
 for(const event of events){
  if(event.at<previous||event.at>finishedAt)return undefined
  previous=event.at
  if(event.status==='queued'||event.status==='running')active??=event.at
  else if(event.status==='waitingAnswer'||event.status==='waitingControl'||['succeeded','failed','cancelled'].includes(event.status)){
   if(active!==undefined){total+=event.at-active;active=undefined}
   if(['succeeded','failed','cancelled'].includes(event.status)){ended=true;break}
  }
 }
 return ended?Math.max(0,Math.round(total/1000)):undefined
}
/** A read-only projection of the current turn, without a fabricated workflow. */
export function taskActivity(task:Task,delivery:TurnDelivery=projectTurnDelivery(task)):TaskActivityView {
 const busy=task.status==='queued'||task.status==='running'
 const paused=busy&&(task.pausedAt!==undefined||waitingForAnswer(task))
 const generating=busy&&!paused
 const state:TurnActivityState=paused?'waiting':task.status==='failed'?'failed':task.status==='cancelled'?'stopped':task.status==='succeeded'||task.status==='approved'?'completed':'running'
 const lastContent=task.contentStream?.items.at(-1)
 const answeredInNextTurn=lastContent?.type==='question'&&!!lastContent.question.response&&lastContent.question.replyInNextTurn===true
 const defaultExpanded=state!=='completed'||!delivery.canCollapse&&!answeredInNextTurn
 const summary:Word=waitingForAnswer(task)?activeQuestion(task)?.queue?'queued':'waitingAnswer':paused?'waitingControl':task.status==='queued'?'queued':task.status==='running'?'chatStreaming':task.status==='succeeded'||task.status==='approved'?'chatSettled':task.status
 const realEvents=task.events??[],events:NonNullable<Task['events']>=realEvents.length?realEvents:[{status:(paused?'waitingControl':task.status) as ChatEventStatus,at:task.started}]
 // Only a terminal state can have a completion time. Ignore events from earlier attempts.
 const completedAt=taskCompletedAt(task)
 const durationSeconds=completedAt!==undefined&&Number.isFinite(task.started)?task.contentStream?recordedWorkSeconds(realEvents,completedAt):Math.max(0,Math.round((completedAt-(task.executionStartedAt??task.started))/1000)):undefined
 const chatOnly=task.chatOnly??(!task.artifactId&&!task.output&&!task.development)
 // Completed delivery turns retain a compact work summary; short chat-only answers stay quiet.
 const hasRecordedWork=taskWorkGroups(task,delivery).some(group=>group.items.length>0)
 const visible=hasRecordedWork||!waitingForAnswer(task)&&(task.status==='failed'||task.status==='cancelled'||!!task.dependsOn?.length||!!task.delegations?.length||!chatOnly)
 const settled=task.status==='succeeded'||task.status==='approved'
 const label=state!=='completed'?text(summary):task.delegations?.length?text('collaboration')+' · '+task.delegations.length:task.dependsOn?.length?text('projectDependencies')+' · '+task.dependsOn.length:settled?text('chatExecutionDetails')+(durationSeconds!==undefined?' · '+durationSeconds+'s':''):text('attempt')+' '+task.attempt
 const processEvents=events.filter(event=>['queued','running','waitingControl','failed','cancelled','succeeded','approved','waitingAnswer'].includes(event.status))
 const currentAction=task.status==='running'&&!paused?projectWorkTrace(task).slice().reverse().find(group=>group.state==='running')?.title:undefined
 const duration=durationSeconds===undefined?'':compactWorkDuration(durationSeconds)
 const compact=state==='completed'||state==='failed'&&hasRecordedWork&&durationSeconds!==undefined
 const title=compact?(duration?text('processWorked').replace('{duration}',duration):text('processFinished')):currentAction??text(summary)
 return {title,statistics:workTraceSummary(task),currentAction,heading:state==='completed'?'chatExecutionDetails':state==='running'?'assistantProgress':summary,visible,label,state,compact,busy,paused,generating,defaultExpanded,summary,events,processEvents,durationSeconds,completedAt}
}
export function activityEventLabel(status:ChatEventStatus):Word {return status==='succeeded'?'chatSettled':status}

export interface FollowUpSuggestion {id:string;label:Word;prompt:string}
export function followUpSuggestions(task:Task):FollowUpSuggestion[] {
 return task.suggestion?.commands.map((command,index)=>({id:`${task.suggestion!.id}:${index}`,label:command.content as Word,prompt:command.content}))??[]
}
export function answerActionsAllowed(task:Task):boolean {return task.answerDeliveryKind===undefined||task.answerDeliveryKind==='result'}
export function presentChatTurn(data:Snapshot,task:Task) {
 const answer=recordedAnswerView(task,answerFor(data,task)),contents=answer.contents
 const response=waitingForAnswer(task)?'':answer.text,artifact=data.artifacts.find(item=>item.id===task.artifactId&&item.taskId===task.id)
 const sources=artifact?artifactSources(data,artifact):availableReferences(data,conversationKey(data,task.id),task.references??[])
 const delivery=projectTurnDelivery(task,response),activity=taskActivity(task,delivery)
 const projected=projectWorkTrace(task,delivery)
 const workTrace=projected.some(group=>group.items.some(item=>item.type==='project-integration'))&&!projectIntegrationActionable(data,task.id,task.attempt)?projected.map(group=>({...group,items:group.items.map(item=>item.type==='project-integration'?{...item,readOnly:true}:item)})):projected
 const projectCards=workTrace.flatMap(group=>group.items).filter(item=>item.type==='card'&&item.kind==='project')
 const projectData=projectCards.length===1&&projectCards[0].type==='card'?projectCards[0].project:undefined
 const projectTarget=projectData?.targetArtifactId?data.artifacts.find(item=>item.id===projectData.targetArtifactId&&conversationKey(data,item.taskId)===conversationKey(data,task.id)&&artifactKind(item)==='website'):undefined
 const projectReference=projectTarget?fixedArtifactReference(conversationKey(data,task.id),projectTarget):undefined
 const statusLabel:Word=waitingForAnswer(task)?activeQuestion(task)?.queue?'queued':'waitingAnswer':activity.paused?'waitingControl':activity.busy?'chatStreaming':task.status==='failed'?'chatFailed':task.status==='cancelled'?'chatInterrupted':'chatSettled'
 const bot=data.bots.find(bot=>bot.id===task.botId)
 const dependencies=(task.dependsOn??[]).flatMap(id=>{const source=data.tasks.find(item=>item.id===id);return source?[{id:source.id,title:source.title,owner:data.bots.find(bot=>bot.id===source.botId)?.name??source.botId,status:taskStatusLabel(source)}]:[]})
 const contributions=data.tasks.filter(source=>!!task.delegations?.length&&source.dependsOn?.includes(task.id)).map(source=>({id:source.id,title:source.title,owner:data.bots.find(bot=>bot.id===source.botId)?.name??source.botId,status:taskStatusLabel(source)}))
 return {attempts:attemptViews(task).map(attempt=>{const artifact=data.artifacts.find(item=>item.id===attempt.artifactId);return {...attempt,artifact,reference:artifact?fixedArtifactReference(conversationKey(data,task.id),artifact):undefined}}),task,bot,response,delivery,answerContents:contents,messageFeature:task.messageFeature??(task.manusScenario==='website'?'website':undefined),workTrace,artifact,projectTarget,projectReference,sources,searchSources:answerSearchSources(task),followups:followUpSuggestions(task),contributions,recovery:recoverySuccessor(data,task.id),dependencies,collaboration:(task.delegations??[]).map(item=>({...item,bot:data.bots.find(bot=>bot.id===item.botId)})),collaborationStatus:delegationStatus(task),resultActions:answerActionsAllowed(task),busy:activity.busy,generating:activity.generating,statusLabel,activity,machine:data.machines.find(machine=>machine.id===task.machineId),provider:data.runtimes.find(runtime=>runtime.id===task.runtimeId)?.provider??bot?.provider}
}

/** A unique project card opens only its exact recorded target, or the legacy turn result. */
export function projectCardArtifact(turn:Pick<ReturnType<typeof presentChatTurn>,'artifact'|'workTrace'> & {projectTarget?:Artifact}):Artifact|undefined {
 const projects=turn.workTrace.flatMap(group=>group.items).filter(item=>item.type==='card'&&item.kind==='project')
 if(projects.length!==1||projects[0].type!=='card'||projects[0].project&&(projects[0].project.status!=='succeeded'||projects[0].project.readOnly))return undefined
 const target=projects[0].project?.targetArtifactId?turn.projectTarget:turn.artifact
 if(projects[0].project?.targetArtifactId&&target?.id!==projects[0].project.targetArtifactId)return undefined
 return target&&artifactKind(target)==='website'?target:undefined
}

export type ConversationObject =
 | {kind:'question';question:NonNullable<Task['question']>;active:boolean}
 | {kind:'data';data:ConversationData}
 | {kind:'plan';plan:NonNullable<ConversationWork['plan']>}
 | {kind:'artifact';artifact:Artifact;reference:ArtifactReference;current:boolean;decision?:string;previousVersion?:number;eventId?:string;projectDelivery?:{platform:'mobile'|'web'|'game';familyId:string;headId:string;activeId:string;publishedId?:string;publishedUrl?:string;visibility?:'private'|'link'|'public';autoPublish:boolean;publishError?:string;invitedEmails:string[];readOnly:boolean;canManage:boolean;activeReference:ArtifactReference}}
 | {kind:'plugin';view:ConversationPanelView}
 | {kind:'retry';taskId:string;failed:boolean}

type ActivityContent={kind:'activity';groups?:WorkTraceGroupView[];segment?:string;wholeTurn?:boolean;preventAutoCollapse?:boolean}
type AnswerTextContent={kind:'text';eventId?:string;creditNotice?:import('./credit-notice').CreditNotice}
type AutomationContent={kind:'automation-trigger';eventId:string;item:Extract<import('../model').WorkTraceItem,{type:'tool'}>;output:import('./automation-trigger').AutomationTriggerOutput}
type StreamContent={kind:'thought';eventId:string;text:string;active:boolean}|{kind:'resource';eventId:string;file:ChatAttachment}|{kind:'queue-cancelled';eventId:string}|{kind:'new-task-suggestion';eventId:string;title:string;prompt:string;reason:string;accepted:boolean}|{kind:'memory-update';eventId:string;event:import('./memory-update').MemoryUpdateEvent}|{kind:'data-level-changed';eventId:string;level:string;triggeredBy?:string}|{kind:'session-forked';eventId:string;title:string;sourceTaskId?:string}|{kind:'scheduled-task';eventId:string;output:import('./scheduled-task').ScheduleOutput}|{kind:'payment-request';eventId:string;event:import('./payment-request').PaymentRequestEvent}|{kind:'workflow-confirmation';eventId:string;event:import('./workflow').WorkflowConfirmationEvent}|{kind:'workflow-delivery';eventId:string;brief:string;targetId?:string;jobStatus?:import('../model').JobStatus}|{kind:'interaction-request';eventId:string;event:import('./interaction-request').InteractionRequestEvent}|{kind:'service-notice';eventId:string;event:import('./service-notice').ServiceNoticeEvent;actionable:boolean}|{kind:'client-authorization';eventId:string;event:import('./client-authorization').ClientAuthorizationEvent;actionable:boolean}|{kind:'video-request';eventId:string;event:import('./video-approval').VideoRequestEvent}|{kind:'session-event';eventId:string;event:import('./session-events').SessionEvent}|{kind:'session-event-group';eventId:string;events:Extract<import('./session-events').SessionEvent,{type:'collaboration-invite'}>[]}|{kind:'config-suggestion';eventId:string;event:import('./config-suggestion').ConfigSuggestionEvent;actionable:boolean}
type AddonContent={kind:'addon-reply';eventId:string;item:Extract<import('../model').WorkTraceItem,{type:'tool'}>}
type BrowserSuggestionContent={kind:'browser-suggestion';eventId:string;event:import('./browser-suggestion').BrowserSuggestionEvent}|{kind:'marketing-mode';eventId:string;event:import('./marketing-mode').MarketingModeEvent}
export type ConversationContent=(ConversationObject|ActivityContent|StreamContent|AddonContent|BrowserSuggestionContent|AutomationContent|AnswerTextContent)&{id:string;schema:1;source:{conversationId:string;taskId:string}}

/** A segment has no independent timing; only the unsplit turn has a duration. */
const segmentLabels:Record<Exclude<TurnActivityState,'completed'>,Word>={running:'assistantProgress',waiting:'waitingControl',failed:'failed',stopped:'cancelled'}
export function activityForContent(activity:TaskActivityView,content:ActivityContent):TaskActivityView {
 if(!content.segment)return activity
 const before=content.segment==='before-question',stream=content.segment.startsWith('stream:'),groups=content.groups??[]
 const state=stream?(groups.find(group=>group.state==='running')?.state??groups.find(group=>group.state==='waiting')?.state??groups.find(group=>group.state==='failed')?.state??groups.find(group=>group.state==='stopped')?.state??'completed'):before?(groups.some(group=>group.state==='failed')?'failed':groups.some(group=>group.state==='running'||group.state==='waiting')?'waiting':groups.some(group=>group.state==='stopped')?'stopped':'completed'):activity.state
 const wholeTurn=content.wholeTurn&&state===activity.state
 const title=wholeTurn?activity.title:before||state==='completed'?text('processFinished'):activity.state==='completed'?text(segmentLabels[state]):activity.title
 return {...activity,state,title,compact:state==='completed'||!!wholeTurn&&activity.compact,statistics:wholeTurn?activity.statistics:'',durationSeconds:wholeTurn?activity.durationSeconds:undefined,defaultExpanded:!!content.preventAutoCollapse||state!=='completed'||activity.defaultExpanded}
}

/** Project new ordered content without inventing the positions of legacy records. */
function orderedStream(data:Snapshot,task:Task,turn:ReturnType<typeof presentChatTurn>,objects:ConversationObject[],laterTurn:boolean):(ConversationObject|ActivityContent|StreamContent|AddonContent|BrowserSuggestionContent|AutomationContent|AnswerTextContent)[] {
 const result:(ConversationObject|ActivityContent|StreamContent|AddonContent|BrowserSuggestionContent|AutomationContent|AnswerTextContent)[]=[],groups=new Map(turn.workTrace.map(group=>[group.items[0]?.id,group]))
 const deliveryJobs=new Map<string,{id:string;status:import('../model').JobStatus}|null>()
 if(task.contentStream!.items.some(item=>item.type==='workflow-delivery'))for(const group of taskWorkGroups(task))for(const event of group.items)for(const job of event.type==='job'?[event]:event.type==='job-group'?event.jobs:[])deliveryJobs.set(job.jobId,deliveryJobs.has(job.jobId)?null:{id:job.id,status:job.status})
 const active=waitingForAnswer(task)?activeQuestion(task)?.id:undefined
 const visibleForks=new Set<string>();let laterChat=laterTurn
 for(const item of [...task.contentStream!.items].reverse()){if(item.type==='chat'||item.type==='answer')laterChat=true;else if(item.type==='session-forked'&&laterChat)visibleForks.add(item.id)}
 for(const [index,item] of task.contentStream!.items.entries()){
  if(item.type==='tool'&&item.output?.kind==='addon'&&item.output.placement==='reply'){if(!item.output.hidden)result.push({kind:'addon-reply',eventId:item.id,item});continue}
  if(item.type==='tool'&&item.output?.kind==='schedule'&&item.output.placement==='reply'){if(visibleSchedule(item.status,item.output))result.push({kind:'scheduled-task',eventId:item.id,output:item.output});continue}
  if(item.type==='tool'&&item.output?.kind==='automation'&&item.output.placement==='reply'){result.push({kind:'automation-trigger',eventId:item.id,item,output:item.output});continue}
  if(isWorkEvent(item)){const group=groups.get(item.id);if(group)result.push({kind:'activity',groups:[group],segment:'stream:'+item.id});continue}
  if(item.type==='question'&&!((item.question.queue||item.question.terminalConfirmation)&&item.question.response))result.push({kind:'question',question:item.question,active:item.question.id===active})
  else if(item.type==='thought'&&item.text)result.push({kind:'thought',eventId:item.id,text:item.text,active:item.streaming===true&&task.status==='running'})
  else if(item.type==='resource'){
   const previous=result.at(-1);if(item.preventAutoCollapse&&previous?.kind==='activity')previous.preventAutoCollapse=true
   result.push({kind:'resource',eventId:item.id,file:item.file})
  }else if(item.type==='artifact'){
   const artifact=objects.find((object):object is Extract<ConversationObject,{kind:'artifact'}>=>object.kind==='artifact'&&object.artifact.id===item.artifactId)
   if(artifact)result.push({...artifact,eventId:item.id})
  }else if(item.type==='queue-cancelled'&&!hideHistoryInvisible(turn.delivery))result.push({kind:'queue-cancelled',eventId:item.id})
  else if(item.type==='new-task-suggestion'&&item.decision!=='dismissed')result.push({kind:'new-task-suggestion',eventId:item.id,title:item.title,prompt:item.prompt,reason:item.reason,accepted:item.decision==='accepted'})
  else if(item.type==='memory-update')result.push({kind:'memory-update',eventId:item.id,event:item})
  else if(item.type==='payment-request'&&paymentVisible(item,task.contentStream!.items.slice(index+1),laterTurn))result.push({kind:'payment-request',eventId:item.id,event:item})
  else if(item.type==='workflow-confirmation'&&workflowVisible(item))result.push({kind:'workflow-confirmation',eventId:item.id,event:item})
  else if(item.type==='interaction-request'&&interactionVisible(item,task.contentStream!.items.slice(index+1),laterTurn))result.push({kind:'interaction-request',eventId:item.id,event:item})
  else if(item.type==='service-notice'&&serviceNoticeVisible(item,task.contentStream!.items.slice(index+1),laterTurn))result.push({kind:'service-notice',eventId:item.id,event:item,actionable:serviceNoticeActionable(item,task.contentStream!.items.slice(index+1),laterTurn)})
  else if(item.type==='client-authorization')result.push({kind:'client-authorization',eventId:item.id,event:item,actionable:canRecoverAuthorization(item,task.contentStream!.items.slice(index+1),laterTurn)})
  else if((item.type==='video-offer'||item.type==='video-approval')&&videoRequestVisible(item,task.contentStream!.items.slice(index+1),laterTurn,['failed','cancelled'].includes(task.status)))result.push({kind:'video-request',eventId:item.id,event:item})
  else if((item.type==='mcp-authorization'||item.type==='schedule-mode-notice'||item.type==='collaboration-invite'||item.type==='addon-notice')&&sessionEventVisible(item,task.contentStream!.items.slice(index+1),laterTurn))result.push({kind:'session-event',eventId:item.id,event:item})
  else if(item.type==='config-suggestion')result.push({kind:'config-suggestion',eventId:item.id,event:resolveConfigSuggestion(item),actionable:configSuggestionActionable(item,laterTurn)})
  else if(item.type==='browser-suggestion'&&browserSuggestionVisible(item,laterTurn))result.push({kind:'browser-suggestion',eventId:item.id,event:item})
  else if(item.type==='marketing-mode'&&marketingModeVisible(item,task.contentStream!.items.slice(index+1),laterTurn))result.push({kind:'marketing-mode',eventId:item.id,event:item})
  else if(item.type==='workflow-delivery'&&item.kind!=='media'){
   const job=deliveryJobs.get(item.jobId)
   result.push({kind:'workflow-delivery',eventId:item.id,brief:item.brief,targetId:!item.readOnly?job?.id:undefined,jobStatus:job?.status})
  }
  else if(item.type==='data-level-changed')result.push({kind:'data-level-changed',eventId:item.id,level:item.level,triggeredBy:item.source})
  else if(item.type==='session-forked'&&visibleForks.has(item.id)){const source=conversationTask(data,item.sourceSessionId),info=conversationInfo(data,item.sourceSessionId);result.push({kind:'session-forked',eventId:item.id,title:info?.title||item.title||text('branchOriginalTask'),sourceTaskId:source?.id})}
  else if(item.type==='answer')result.push({kind:'text',eventId:item.id,creditNotice:item.creditNotice})
 }
 result.push(...objects.filter(object=>object.kind!=='question'&&object.kind!=='artifact'))
 // Source ReZ renders the latest trailing collaboration events as a separate group.
 // A later turn already renders these events at their original positions.
 if(!laterTurn){
  const events:Extract<import('./session-events').SessionEvent,{type:'collaboration-invite'}>[]=[]
  for(const item of [...task.contentStream!.items].reverse()){
   if(item.type==='collaboration-invite')events.unshift(item)
   else break
  }
  if(events.length)result.push({kind:'session-event-group',eventId:events[0].id,events})
 }
 const processes=result.filter((item):item is ActivityContent=>item.kind==='activity')
 // A delivered artifact after the only process does not split its work time.
 // Earlier artifacts, questions and other interleaved events still prevent
 // attributing a whole-turn duration to an individual segment.
 if(processes.length===1&&result[0]===processes[0]&&result.every(item=>item.kind==='activity'||item.kind==='text'||item.kind==='artifact'||item.kind==='plan'||item.kind==='question'&&!!item.question.response))processes[0].wholeTurn=true
 return result
}

/** One read-only ordering contract for both clients. Live plans belong to the latest turn. */
export function presentConversation(data:Snapshot,id:string,panels?:ReturnType<typeof createConversationPanels>){
 const tasks=conversationTasks(data,id),work=conversationWork(data,id),key=conversationKey(data,id)
 const artifactsById=new Map<string,Artifact>(),artifactsByTask=new Map<string,Artifact[]>()
 for(const artifact of data.artifacts){if(!artifactsById.has(artifact.id))artifactsById.set(artifact.id,artifact);const owned=artifactsByTask.get(artifact.taskId)??[];owned.push(artifact);artifactsByTask.set(artifact.taskId,owned)}
 const turns=tasks.map((task,index)=>{
   const latest=index===tasks.length-1,objects:ConversationObject[]=[]
   const owned=artifactsByTask.get(task.id)??[],artifact=owned.find(item=>item.id===task.artifactId)

   if(latest&&task.status==='failed')objects.push({kind:'retry',taskId:task.id,failed:true})
   const inlineData=conversationData(task.attachments??[])
   if(inlineData&&['succeeded','approved'].includes(task.status))objects.push({kind:'data',data:inlineData})
   if(latest&&work?.plan&&['queued','running'].includes(task.status)&&!waitingForAnswer(task))objects.push({kind:'plan',plan:work.plan})
   const recordedArtifacts=new Set(task.contentStream?.items.flatMap(item=>item.type==='artifact'?[item.artifactId]:[])??[])
   const results=task.contentStream?owned.filter(item=>item.id===task.artifactId||recordedArtifacts.has(item.id)):artifact?[artifact]:[]
   const seenArtifacts=new Set<string>()
   for(const result of results){
    if(seenArtifacts.has(result.id))continue
    seenArtifacts.add(result.id)
    const next=developmentDecisionTask(data,result)?.development
    const choice=result.development?.stage==='design'?directions.find(direction=>direction.id===next?.direction)?.title:next?stageLabel(next.stage):undefined
    const project=projectDeliveryView(data,result,id)
    objects.push({kind:'artifact',artifact:result,...(project?{projectDelivery:{platform:project.platform,familyId:project.familyId,headId:project.head.id,activeId:project.active.id,publishedId:project.published?.id,publishedUrl:project.publishedUrl,visibility:project.visibility,autoPublish:project.autoPublish,publishError:project.publishError,invitedEmails:project.invitedEmails,readOnly:project.readOnly,canManage:project.canManage,activeReference:fixedArtifactReference(key,project.active)}}:{}),previousVersion:result.previousArtifactId?artifactsById.get(result.previousArtifactId)?.version:undefined,reference:fixedArtifactReference(key,result),current:isCurrentArtifact(data,result)&&!choice,decision:choice?text('devChosen')+' · '+text(choice):undefined})
   }
   for(const view of panels?.resolve(task,artifact??(reviewRequested(task)?conversationArtifact(data,task.id):undefined),key)??[])if(view.surfaces.includes('inline'))objects.push({kind:'plugin',view})
   if(!task.contentStream&&task.question)objects.unshift({kind:'question',question:task.question,active:waitingForAnswer(task)})
   const turn=presentChatTurn(data,task)
   const leadingQuestion=task.questionBeforeWork===true?objects.filter(item=>item.kind==='question'):[]
   const split=task.question&&task.questionAfterItemId?splitWorkTraceAtQuestion(task,turn.workTrace,task.questionAfterItemId):undefined
   const processAndQuestion:(ConversationObject|ActivityContent)[]=split?[...(split[0].length?[{kind:'activity' as const,groups:split[0],segment:'before-question' as const}]:[]),...objects.filter(item=>item.kind==='question'),...(split[1].length?[{kind:'activity' as const,groups:split[1],segment:'after-question' as const}]:[])]:[...leadingQuestion,...(turn.activity.visible?[{kind:'activity' as const}]:[]),...objects.filter(item=>item.kind==='question'&&task.questionBeforeWork!==true)]
   const ordered:(ConversationObject|ActivityContent|StreamContent|AddonContent|BrowserSuggestionContent|AutomationContent|AnswerTextContent)[]=task.contentStream?orderedStream(data,task,turn,objects,index<tasks.length-1):[...processAndQuestion,...objects.filter(item=>item.kind==='plan'),...(!waitingForAnswer(task)?[{kind:'text' as const}]:[]),...objects.filter(item=>item.kind!=='plan'&&item.kind!=='question')]
   const contents:ConversationContent[]=ordered.map(content=>({...content,id:task.id+':'+content.kind+(content.kind==='activity'&&content.segment?':'+content.segment:content.kind==='question'?':'+content.question.id:content.kind==='artifact'?':'+(content.eventId??content.artifact.id):content.kind==='plugin'?':'+content.view.id:'eventId'in content&&content.eventId?':'+content.eventId:''),schema:1,source:{conversationId:key,taskId:task.id}}))
   return {...turn,contents,forkWebsite:undefined as {artifact:Artifact;reference:ArtifactReference}|undefined,isLatest:false,showSources:false,showFollowups:false,showReplyCreate:false,showWebsiteSuggestion:false,showResponseSurvey:false}
  })
 const latestTurnId=turns.at(-1)?.task.id
 const latestSourceTurnId=[...turns].reverse().find(turn=>turn.sources.length>0)?.task.id
 const visitedTasks=new Set<string>();let website:Artifact|undefined
 for(const turn of turns){
  visitedTasks.add(turn.task.id)
  const recorded=[turn.projectTarget,turn.artifact].find(candidate=>candidate&&visitedTasks.has(candidate.taskId)&&projectPlatform(candidate)==='web')
  if(recorded)website=recorded
  if(website)turn.forkWebsite={artifact:website,reference:fixedArtifactReference(key,website)}
  turn.isLatest=turn.task.id===latestTurnId
  turn.showSources=turn.task.id===latestSourceTurnId&&turn.sources.length>0
  turn.showFollowups=turn.isLatest&&['succeeded','approved'].includes(turn.task.status)&&turn.followups.length>0
 }
 const messages=conversationMessages(data,id).filter(message=>!message.taskId||!data.tasks.some(task=>task.id===message.taskId)||tasks.some(task=>task.id===message.taskId))
 const latestHumanMessage=messages.reduce((latest,message)=>messageAuthor(data,message).kind==='human'?Math.max(latest,message.created):latest,-Infinity)
 for(const turn of turns){
  const boundary=turn.activity.completedAt??turn.task.started
  const laterHuman=latestHumanMessage>=boundary
  turn.showReplyCreate=replyCreateVisible(turn.task,turn.isLatest,turn.delivery.hasFinalMessage,laterHuman)
  turn.showWebsiteSuggestion=websiteSuggestionVisible(turn.task,turn.isLatest,turn.delivery.hasFinalMessage,laterHuman)
  turn.showResponseSurvey=turn.isLatest&&surveyActionable(data,turn.task)
 }
 // Review submissions already appear as a user prompt; retain their source record without repeating it.
 const timeline=[...turns.map(turn=>({kind:'turn' as const,id:turn.task.id,created:taskPromptStarted(turn.task),turn})),...messages.filter(message=>!tasks.some(task=>task.id===message.taskId&&!!task.feedbackIds?.length&&message.author===text('member')&&!message.authorRef&&!message.conversationId&&task.prompt===message.content)).map(message=>({kind:'message' as const,id:message.id,created:message.created,message,author:messageAuthor(data,message)}))].sort((a,b)=>a.created-b.created)
 return {key,info:conversationInfo(data,id),work,files:conversationFiles(data,id),turns,timeline,latestTurnId,latestSourceTurnId}
}
export type ConversationTimeline=ReturnType<typeof presentConversation>['timeline']
export function timelineSummaries(timeline:ConversationTimeline){
 let number=0
 return timeline.map(item=>({id:item.id,number:item.kind==='turn'&&!item.turn.task.initiator?++number:number,kind:item.kind==='message'?'message' as const:item.turn.task.initiator?'collaboration' as const:'turn' as const,prompt:plainSummary(item.kind==='turn'?item.turn.task.prompt:item.message.content),response:plainSummary(item.kind==='turn'?item.turn.response:item.author.name)}))
}
export function conversationChapters(timeline:ConversationTimeline){
 const chapters:{id:string;title:string;summary:string;plan?:NonNullable<Task['milestone']>['plan'];items:{id:string;title:string;kind:string}[]}[]=[]
 for(const item of timeline){
  if(item.kind==='turn'&&item.turn.task.milestone)chapters.push({id:item.id,title:item.turn.task.milestone.title,summary:item.turn.task.milestone.summary,plan:item.turn.task.milestone.plan,items:[]})
  const chapter=chapters.at(-1)
  if(chapter)chapter.items.push({id:item.id,title:plainSummary(item.kind==='turn'?item.turn.task.prompt:item.message.content),kind:item.kind==='message'?item.author.name:item.turn.task.initiator?text('collaboration'):text('chat')})
 }
 return chapters
}

export type ConversationEntry=ConversationTimeline[number]|{kind:'group';id:string;ownerId:string;members:Extract<ConversationTimeline[number],{kind:'turn'}>[];expanded:boolean}
/** Fold only contiguous Bot contributions connected to an explicit delegation in this human round. */
export function conversationEntries(timeline:ConversationTimeline):ConversationEntry[]{
 const result:ConversationEntry[]=[],owners=new Map<string,string>(),byId=new Map(timeline.map(item=>[item.id,item]))
 let ownerId=''
 for(const item of timeline){
  if(item.kind==='turn'&&!item.turn.task.initiator)ownerId=item.id
  if(item.kind==='turn'&&item.turn.task.initiator?.kind==='bot'&&!item.turn.task.milestone){
   const owner=byId.get(ownerId)
   const connected=owner?.kind==='turn'&&owner.turn.task.delegations?.some(delegation=>delegation.botId===item.turn.task.botId)&&(item.turn.task.dependsOn??[]).some(id=>id===ownerId||owners.get(id)===ownerId)
   if(connected){
    owners.set(item.id,ownerId)
    const decision=item.turn.contents.some(content=>content.kind==='artifact'&&content.current&&(content.artifact.reviewRequired&&!content.artifact.approved||['design','prototype'].includes(content.artifact.development?.stage??'')))
    const previous=result.at(-1),expanded=decision||item.turn.busy||item.turn.task.status==='failed'||item.turn.task.status==='cancelled'
    if(previous?.kind==='group'&&previous.ownerId===ownerId){previous.members.push(item);previous.expanded ||=expanded}
    else result.push({kind:'group',id:'contributions:'+item.id,ownerId,members:[item],expanded})
    continue
   }
  }
  result.push(item)
 }
 return result
}
