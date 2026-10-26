import {attemptViews} from './attempts'
import {waitingForAnswer} from './question'
import {plainSummary} from '../turn-navigation'
import {conversationData,type ConversationData} from './data-view'
import {availableReferences,fixedArtifactReference,type ArtifactReference,type ContextReference} from './context'
import { isCurrentArtifact,developmentDecisionTask } from '../artifacts/queries'
import { conversationInfo,conversationMessages,delegationStatus,messageAuthor,recoverySuccessor } from '../collaboration'
import type { ConversationPanelView,createConversationPanels } from '../conversation-panels'
import { directions,stageLabel } from '../development'
import { text,type Word } from '../i18n'
import { answerFor } from '../mock/replies'
import { answerContentsText,type AnswerContents } from '../model'
import { projectWorkTrace,workTraceSummary } from './work-trace'
import {projectTurnDelivery,type TurnDelivery} from './delivery'
import type { Artifact,ChatEventStatus,ConversationWork,Snapshot,Task } from '../model'
import { artifactSources,conversationArtifact,conversationFiles,conversationKey,conversationTasks,conversationWork } from './queries'

export function taskStatusLabel(task:Task):Word {
 if(waitingForAnswer(task))return 'waitingAnswer'
 if(task.pausedAt!==undefined&&['queued','running'].includes(task.status))return 'waitingControl'
 if(task.status==='succeeded'&&task.chatOnly)return 'chatSettled'
 if(task.status==='succeeded')return task.reviewRequired?'succeeded':'chatSettled'
 return task.status
}


export type TurnActivityState='running'|'waiting'|'stopped'|'failed'|'completed'
export interface TaskActivityView {title:string;statistics:string;heading:Word;currentAction?:string;visible:boolean;label:string;state:TurnActivityState;busy:boolean;paused:boolean;generating:boolean;defaultExpanded:boolean;summary:Word;events:NonNullable<Task['events']>;processEvents:NonNullable<Task['events']>;durationSeconds?:number;completedAt?:number}
/** A read-only projection of the current turn, without a fabricated workflow. */
export function taskActivity(task:Task,delivery:TurnDelivery=projectTurnDelivery(task)):TaskActivityView {
 const busy=task.status==='queued'||task.status==='running'
 const paused=busy&&(task.pausedAt!==undefined||waitingForAnswer(task))
 const generating=busy&&!paused
 const state:TurnActivityState=paused?'waiting':task.status==='failed'?'failed':task.status==='cancelled'?'stopped':task.status==='succeeded'||task.status==='approved'?'completed':'running'
 const defaultExpanded=state!=='completed'||!delivery.canCollapse
 const summary:Word=waitingForAnswer(task)?'waitingAnswer':paused?'waitingControl':task.status==='queued'?'queued':task.status==='running'?'chatStreaming':task.status==='succeeded'||task.status==='approved'?'chatSettled':task.status
 const realEvents=task.events??[],events:NonNullable<Task['events']>=realEvents.length?realEvents:[{status:(paused?'waitingControl':task.status) as ChatEventStatus,at:task.started}]
 // Only a terminal state can have a completion time. Ignore events from earlier attempts.
 let runStart=-1
 for(let index=0;index<realEvents.length;index++)if(realEvents[index].status==='queued'||realEvents[index].status==='running')runStart=index
 const finished=runStart<0?undefined:realEvents.slice(runStart+1).reverse().find(event=>['succeeded','failed','cancelled'].includes(event.status))
 const terminal=['succeeded','approved','failed','cancelled'].includes(task.status)
 const completedAt=terminal?finished?.at:undefined
 const durationSeconds=completedAt!==undefined&&Number.isFinite(task.started)?Math.max(0,Math.round((completedAt-(task.executionStartedAt??task.started))/1000)):undefined
 const chatOnly=task.chatOnly??(!task.artifactId&&!task.output&&!task.development)
 // Completed delivery turns retain a compact work summary; short chat-only answers stay quiet.
 const visible=!waitingForAnswer(task)&&(task.status==='failed'||task.status==='cancelled'||!!task.dependsOn?.length||!!task.delegations?.length||!chatOnly)
 const settled=task.status==='succeeded'||task.status==='approved'
 const label=state!=='completed'?text(summary):task.delegations?.length?text('collaboration')+' · '+task.delegations.length:task.dependsOn?.length?text('projectDependencies')+' · '+task.dependsOn.length:settled?text('chatExecutionDetails')+(durationSeconds!==undefined?' · '+durationSeconds+'s':''):text('attempt')+' '+task.attempt
 const processEvents=events.filter(event=>['queued','running','waitingControl','failed','cancelled','succeeded','approved','waitingAnswer'].includes(event.status))
 const currentAction=task.status==='running'&&!paused?projectWorkTrace(task).slice().reverse().find(group=>group.state==='running')?.title:undefined
 const duration=durationSeconds===undefined?'':durationSeconds<60?text('durationSeconds').replace('{count}',String(durationSeconds)):text('durationMinutes').replace('{minutes}',String(Math.floor(durationSeconds/60))).replace('{seconds}',String(durationSeconds%60))
 const title=state==='completed'?(duration?text('processWorked').replace('{duration}',duration):text('processFinished')):currentAction??text(summary)
 return {title,statistics:workTraceSummary(task),currentAction,heading:state==='completed'?'chatExecutionDetails':state==='running'?'assistantProgress':summary,visible,label,state,busy,paused,generating,defaultExpanded,summary,events,processEvents,durationSeconds,completedAt}
}
export function activityEventLabel(status:ChatEventStatus):Word {return status==='succeeded'?'chatSettled':status}

export interface FollowUpSuggestion {id:string;label:Word;prompt:string}
export function followUpSuggestions(task:Task):FollowUpSuggestion[] {
 return task.suggestion?.commands.map((command,index)=>({id:`${task.suggestion!.id}:${index}`,label:command.content as Word,prompt:command.content}))??[]
}
export function answerActionsAllowed(task:Task):boolean {return task.answerDeliveryKind===undefined||task.answerDeliveryKind==='result'}
export function presentChatTurn(data:Snapshot,task:Task) {
 const contents:AnswerContents|undefined=task.answerContents?.blocks.length?task.answerContents:undefined
 const response=waitingForAnswer(task)?'':contents?answerContentsText(contents):answerFor(data,task),artifact=data.artifacts.find(item=>item.id===task.artifactId&&item.taskId===task.id)
 const sources=artifact?artifactSources(data,artifact):availableReferences(data,conversationKey(data,task.id),task.references??[])
 const delivery=projectTurnDelivery(task,response),activity=taskActivity(task,delivery)
 const statusLabel:Word=waitingForAnswer(task)?'waitingAnswer':activity.paused?'waitingControl':activity.busy?'chatStreaming':task.status==='failed'?'chatFailed':task.status==='cancelled'?'chatInterrupted':'chatSettled'
 const bot=data.bots.find(bot=>bot.id===task.botId)
 const dependencies=(task.dependsOn??[]).flatMap(id=>{const source=data.tasks.find(item=>item.id===id);return source?[{id:source.id,title:source.title,owner:data.bots.find(bot=>bot.id===source.botId)?.name??source.botId,status:taskStatusLabel(source)}]:[]})
 const contributions=data.tasks.filter(source=>!!task.delegations?.length&&source.dependsOn?.includes(task.id)).map(source=>({id:source.id,title:source.title,owner:data.bots.find(bot=>bot.id===source.botId)?.name??source.botId,status:taskStatusLabel(source)}))
 return {attempts:attemptViews(task).map(attempt=>{const artifact=data.artifacts.find(item=>item.id===attempt.artifactId);return {...attempt,artifact,reference:artifact?fixedArtifactReference(conversationKey(data,task.id),artifact):undefined}}),task,bot,response,delivery,answerContents:contents,workTrace:projectWorkTrace(task,delivery),artifact,sources,followups:followUpSuggestions(task),contributions,recovery:recoverySuccessor(data,task.id),dependencies,collaboration:(task.delegations??[]).map(item=>({...item,bot:data.bots.find(bot=>bot.id===item.botId)})),collaborationStatus:delegationStatus(task),resultActions:answerActionsAllowed(task),busy:activity.busy,generating:activity.generating,statusLabel,activity,machine:data.machines.find(machine=>machine.id===task.machineId),provider:data.runtimes.find(runtime=>runtime.id===task.runtimeId)?.provider??bot?.provider}
}

export type ConversationObject =
 | {kind:'question';question:NonNullable<Task['question']>;active:boolean}
 | {kind:'data';data:ConversationData}
 | {kind:'plan';plan:NonNullable<ConversationWork['plan']>}
 | {kind:'artifact';artifact:Artifact;reference:ArtifactReference;current:boolean;decision?:string;previousVersion?:number}
 | {kind:'plugin';view:ConversationPanelView}
 | {kind:'retry';taskId:string;failed:boolean}

export type ConversationContent=(ConversationObject|{kind:'activity'}|{kind:'text'})&{id:string;schema:1;source:{conversationId:string;taskId:string}}

/** One read-only ordering contract for both clients. Live plans belong to the latest turn. */
export function presentConversation(data:Snapshot,id:string,panels?:ReturnType<typeof createConversationPanels>){
 const tasks=conversationTasks(data,id),work=conversationWork(data,id),key=conversationKey(data,id)
 const turns=tasks.map((task,index)=>{
   const latest=index===tasks.length-1,objects:ConversationObject[]=[]
   const artifact=data.artifacts.find(item=>item.id===task.artifactId&&item.taskId===task.id)

   if(latest&&task.status==='failed')objects.push({kind:'retry',taskId:task.id,failed:true})
   const inlineData=conversationData(task.attachments??[])
   if(inlineData&&['succeeded','approved'].includes(task.status))objects.push({kind:'data',data:inlineData})
   if(latest&&work?.plan&&['queued','running'].includes(task.status)&&!waitingForAnswer(task))objects.push({kind:'plan',plan:work.plan})
   if(artifact){
    const next=developmentDecisionTask(data,artifact)?.development
    const choice=artifact.development?.stage==='design'?directions.find(direction=>direction.id===next?.direction)?.title:next?stageLabel(next.stage):undefined
    objects.push({kind:'artifact',artifact,previousVersion:data.artifacts.find(item=>item.id===artifact.previousArtifactId)?.version,reference:fixedArtifactReference(key,artifact),current:isCurrentArtifact(data,artifact)&&!choice,decision:choice?text('devChosen')+' · '+text(choice):undefined})
   }
   for(const view of panels?.resolve(task,artifact??(/检查|审查|审核|review/i.test(task.prompt)?conversationArtifact(data,task.id):undefined),key)??[])if(view.surfaces.includes('inline'))objects.push({kind:'plugin',view})
   if(task.question)objects.unshift({kind:'question',question:task.question,active:waitingForAnswer(task)})
   const turn=presentChatTurn(data,task)
   const ordered:(ConversationObject|{kind:'activity'}|{kind:'text'})[]=[...(turn.activity.visible?[{kind:'activity' as const}]:[]),...objects.filter(item=>item.kind==='plan'||item.kind==='question'),...(!waitingForAnswer(task)?[{kind:'text' as const}]:[]),...objects.filter(item=>item.kind!=='plan'&&item.kind!=='question')]
   const contents:ConversationContent[]=ordered.map(content=>({...content,id:task.id+':'+content.kind+(content.kind==='artifact'?':'+content.artifact.id:content.kind==='plugin'?':'+content.view.id:''),schema:1,source:{conversationId:key,taskId:task.id}}))
   return {...turn,contents,isLatest:false,showSources:false,showFollowups:false}
  })
 const latestTurnId=turns.at(-1)?.task.id
 const latestSourceTurnId=[...turns].reverse().find(turn=>turn.sources.length>0)?.task.id
 for(const turn of turns){
  turn.isLatest=turn.task.id===latestTurnId
  turn.showSources=turn.task.id===latestSourceTurnId&&turn.sources.length>0
  turn.showFollowups=turn.isLatest&&['succeeded','approved'].includes(turn.task.status)&&turn.followups.length>0
 }
 const messages=conversationMessages(data,id).filter(message=>!message.taskId||!data.tasks.some(task=>task.id===message.taskId)||tasks.some(task=>task.id===message.taskId))
 // Review submissions already appear as a user prompt; retain their source record without repeating it.
 const timeline=[...turns.map(turn=>({kind:'turn' as const,id:turn.task.id,created:turn.task.started,turn})),...messages.filter(message=>!tasks.some(task=>task.id===message.taskId&&!!task.feedbackIds?.length&&message.author===text('member')&&!message.authorRef&&!message.conversationId&&task.prompt===message.content)).map(message=>({kind:'message' as const,id:message.id,created:message.created,message,author:messageAuthor(data,message)}))].sort((a,b)=>a.created-b.created)
 return {key,info:conversationInfo(data,id),work,files:conversationFiles(data,id),turns,timeline,latestTurnId,latestSourceTurnId}
}
export type ConversationTimeline=ReturnType<typeof presentConversation>['timeline']
export function timelineSummaries(timeline:ConversationTimeline){
 let number=0
 return timeline.map(item=>({id:item.id,number:item.kind==='turn'&&!item.turn.task.initiator?++number:number,kind:item.kind==='message'?'message' as const:item.turn.task.initiator?'collaboration' as const:'turn' as const,prompt:plainSummary(item.kind==='turn'?item.turn.task.prompt:item.message.content),response:plainSummary(item.kind==='turn'?item.turn.response:item.author.name)}))
}
export function conversationChapters(timeline:ConversationTimeline){
 const chapters:{id:string;title:string;summary:string;items:{id:string;title:string;kind:string}[]}[]=[]
 for(const item of timeline){
  if(item.kind==='turn'&&item.turn.task.milestone)chapters.push({id:item.id,title:item.turn.task.milestone.title,summary:item.turn.task.milestone.summary,items:[]})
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
