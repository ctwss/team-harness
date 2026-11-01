import {waitingForAnswer} from './conversation/question'
/** Shared recipient and execution binding for the only conversation composer. */
import {executionBlock,preferredMachine,type Snapshot,type Task} from './model'
import {projectTurnDelivery} from './conversation/delivery'
import {taskActivity} from './conversation/presentation'
import {taskWorkGroups,toolIcon} from './conversation/work-trace'
import {answerFor} from './mock/replies'
import {recordedAnswerView} from './conversation/answer-text'
import {conversationInfo,conversationTask,resolveRecipient} from './collaboration'
import {text} from './i18n'
import type {ContextReference} from './conversation/context'
export function conversationComposer(data:Snapshot,scope:string|undefined,prompt:string,selectedBot:string,selectedMachine:string){
 const info=scope?conversationInfo(data,scope):undefined,parent=scope?conversationTask(data,scope):undefined
 const botId=info?.coordinatorId??selectedBot
 const machineId=parent?.botId===botId?parent.machineId:info?preferredMachine(data,botId):selectedMachine
 const recipient=resolveRecipient(data,prompt,botId)
 const responder=recipient.kind==='bot'?recipient.id:botId
 const blocked=recipient.kind==='human'?undefined:executionBlock(data,responder,responder===botId?machineId:preferredMachine(data,responder))
 const busy=!!parent&&['queued','running'].includes(parent.status)&&recipient.kind!=='human'
 const recipientHint=!prompt.trim().startsWith('@')?'':recipient.kind==='unknown'?text('recipientUnknown'):recipient.name+' · '+text(recipient.kind==='human'?'humanMessageHint':'botResponseHint')
 return {info,parent,botId,machineId,recipient,blocked,busy,recipientHint}
}

/** The same compact context label is used by both editors; details retain every item. */
export function composerContextSummary(files:readonly {name:string}[],references:readonly ContextReference[],connectors:readonly {name:string}[]):string {
 return [files.length===1?files[0].name:files.length?text('files')+' '+files.length:'',references.length?text('contextReferences')+' '+references.length:'',connectors.length===1?connectors[0].name:connectors.length?text('connectors')+' '+connectors.length:''].filter(Boolean).join(' · ')
}

/** The dock reflects the latest execution, independently of the recipient being drafted. */
export function composerActivity(data:Snapshot,task?:Task){
 if(!task)return undefined
 const delivery=projectTurnDelivery(task,recordedAnswerView(task,answerFor(data,task)).text),activity=taskActivity(task,delivery)
 const openable=activity.visible||activity.paused||waitingForAnswer(task)
 if(!openable&&(activity.state!=='completed'||!delivery.hasFinalMessage))return undefined
 const tools=taskWorkGroups(task).flatMap(group=>group.items).filter(item=>item.type==='tool')
 const current=activity.generating?tools.slice().reverse().find(item=>item.status==='running'):undefined
 const label=text(activity.state==='completed'?delivery.hasFinalMessage?'taskExecutionComplete':'processFinished':activity.state==='running'?task.status==='queued'?'queued':'processWorking':activity.state==='waiting'?waitingForAnswer(task)?'waitingAnswer':'waitingControl':activity.state==='failed'?'failed':'cancelled')
 const icon=current?toolIcon(current):task.output==='website'?'browser' as const:task.output==='document'?'tasks' as const:'activity' as const
 return {taskId:task.id,machineId:activity.paused&&task.pausedAt!==undefined?task.machineId:undefined,state:activity.state,label,title:task.title,detail:current?.title,icon,openable}
}
