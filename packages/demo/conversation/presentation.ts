import {conversationData,type ConversationData} from './data-view'
import {fixedArtifactReference,type ContextReference} from './context'
import { isCurrentArtifact } from '../artifacts/queries'
import { conversationInfo,conversationMessages,delegationStatus,messageAuthor } from '../collaboration'
import type { ConversationPanelView,createConversationPanels } from '../conversation-panels'
import { directions,stageLabel } from '../development'
import { text,type Word } from '../i18n'
import { answerFor } from '../mock/replies'
import type { Artifact,ChatEventStatus,ConversationWork,Snapshot,Task } from '../model'
import { conversationArtifact,conversationFiles,conversationKey,conversationTasks,conversationWork } from './queries'

export function taskStatusLabel(task:Task):Word {
 if(task.pausedAt!==undefined&&['queued','running'].includes(task.status))return 'waitingControl'
 if(task.status==='succeeded'&&task.chatOnly)return 'chatSettled'
 if(task.status==='succeeded')return task.reviewRequired?'succeeded':'chatSettled'
 return task.status
}


export interface TaskActivityView {busy:boolean;paused:boolean;generating:boolean;defaultExpanded:boolean;summary:Word;events:NonNullable<Task['events']>}
/** A read-only projection of the current turn, without a fabricated workflow. */
export function taskActivity(task:Task):TaskActivityView {
 const busy=task.status==='queued'||task.status==='running'
 const paused=busy&&task.pausedAt!==undefined
 const generating=busy&&!paused
 const defaultExpanded=busy||task.status==='failed'||task.status==='cancelled'
 const summary:Word=paused?'waitingControl':task.status==='queued'?'queued':task.status==='running'?'chatStreaming':task.status==='succeeded'||task.status==='approved'?'chatSettled':task.status
 return {busy,paused,generating,defaultExpanded,summary,events:task.events??[{status:paused?'waitingControl':task.status,at:task.started}]}
}
export function activityEventLabel(status:ChatEventStatus):Word {return status==='succeeded'?'chatSettled':status}

export function presentChatTurn(data:Snapshot,task:Task) {
 const response=answerFor(data,task),activity=taskActivity(task)
 const statusLabel:Word=activity.paused?'waitingControl':activity.busy?'chatStreaming':task.status==='failed'?'chatFailed':task.status==='cancelled'?'chatInterrupted':'chatSettled'
 const bot=data.bots.find(bot=>bot.id===task.botId)
 return {task,bot,response,collaboration:(task.delegations??[]).map(item=>({...item,bot:data.bots.find(bot=>bot.id===item.botId)})),collaborationStatus:delegationStatus(task),busy:activity.busy,generating:activity.generating,statusLabel,activity,machine:data.machines.find(machine=>machine.id===task.machineId),provider:data.runtimes.find(runtime=>runtime.id===task.runtimeId)?.provider??bot?.provider}
}

export type ConversationObject =
 | {kind:'data';data:ConversationData}
 | {kind:'plan';plan:NonNullable<ConversationWork['plan']>}
 | {kind:'artifact';artifact:Artifact;reference:ContextReference;current:boolean;decision?:string}
 | {kind:'plugin';view:ConversationPanelView}
 | {kind:'retry';taskId:string;failed:boolean}

export type ConversationContent=(ConversationObject|{kind:'collaboration'}|{kind:'activity'}|{kind:'text'})&{id:string;schema:1;source:{conversationId:string;taskId:string}}

/** One read-only ordering contract for both clients. Live plans belong to the latest turn. */
export function presentConversation(data:Snapshot,id:string,panels?:ReturnType<typeof createConversationPanels>){
 const tasks=conversationTasks(data,id),work=conversationWork(data,id),key=conversationKey(data,id)
 const turns=tasks.map((task,index)=>{
   const latest=index===tasks.length-1,objects:ConversationObject[]=[]
   const artifact=data.artifacts.find(item=>item.id===task.artifactId)

   if(latest&&(task.status==='failed'||task.status==='cancelled'))objects.push({kind:'retry',taskId:task.id,failed:task.status==='failed'})
   const inlineData=conversationData(task.attachments??[])
   if(inlineData&&['succeeded','approved'].includes(task.status))objects.push({kind:'data',data:inlineData})
   if(artifact){
    const next=tasks.find(turn=>turn.previousArtifactId===artifact.id&&turn.development)?.development
    const choice=artifact.development?.stage==='design'?directions.find(direction=>direction.id===next?.direction)?.title:next?stageLabel(next.stage):undefined
    objects.push({kind:'artifact',artifact,reference:fixedArtifactReference(key,artifact),current:isCurrentArtifact(data,artifact),decision:choice?text('devChosen')+' · '+text(choice):undefined})
   }
   for(const view of panels?.resolve(task,artifact??(/检查|审查|审核|review/i.test(task.prompt)?conversationArtifact(data,task.id):undefined),key)??[])if(view.surfaces.includes('inline'))objects.push({kind:'plugin',view})
   const turn=presentChatTurn(data,task)
   const ordered:(ConversationObject|{kind:'collaboration'}|{kind:'activity'}|{kind:'text'})[]=[...(turn.collaboration.length?[{kind:'collaboration' as const}]:[]),{kind:'activity'},{kind:'text'},...objects]
   const contents:ConversationContent[]=ordered.map(content=>({...content,id:task.id+':'+content.kind+(content.kind==='artifact'?':'+content.artifact.id:content.kind==='plugin'?':'+content.view.id:''),schema:1,source:{conversationId:key,taskId:task.id}}))
   return {...turn,contents}
  })
 const messages=conversationMessages(data,id).filter(message=>!message.taskId||!data.tasks.some(task=>task.id===message.taskId)||tasks.some(task=>task.id===message.taskId))
 // Review submissions already appear as a user prompt; retain their source record without repeating it.
 const timeline=[...turns.map(turn=>({kind:'turn' as const,id:turn.task.id,created:turn.task.started,turn})),...messages.filter(message=>!tasks.some(task=>task.id===message.taskId&&!!task.feedbackIds?.length&&message.author===text('member')&&!message.authorRef&&!message.conversationId&&task.prompt===message.content)).map(message=>({kind:'message' as const,id:message.id,created:message.created,message,author:messageAuthor(data,message)}))].sort((a,b)=>a.created-b.created)
 return {key,info:conversationInfo(data,id),work,files:conversationFiles(data,id),turns,timeline}
}
export type ConversationTimeline=ReturnType<typeof presentConversation>['timeline']
export function timelineSummaries(timeline:ConversationTimeline){return timeline.map((item,index)=>({id:item.id,number:index+1,prompt:item.kind==='turn'?item.turn.task.prompt:item.message.content,response:item.kind==='turn'?item.turn.response:item.author.name}))}
