/** Shared recipient and execution binding for the only conversation composer. */
import {executionBlock,preferredMachine,type Snapshot} from './model'
import {conversationInfo,conversationTask,resolveRecipient} from './collaboration'
import {text} from './i18n'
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
