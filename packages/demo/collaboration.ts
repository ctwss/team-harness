/** Conversation identity and collaboration projections; execution remains owned by Task. */
import type {Message,Snapshot,Task} from './model'
import {text} from './i18n'
export const WORKSPACE_CONVERSATION='workspace-discussion'
export interface Conversation {projectId?:string;id:string;title:string;coordinatorId:string;pinned?:boolean;favorite?:boolean;archived?:boolean;done?:boolean;unread?:boolean}
export interface Author {id:string;kind:'human'|'bot';name:string}
export interface Delegation {botId:string;assignment:string}
export type ConversationData=Pick<Snapshot,'tasks'>&Partial<Pick<Snapshot,'conversations'|'messages'|'bots'|'members'>>
/** Resolve ancestry once; keep old orphan and cyclic imports deterministic. */
export function conversationScopes(tasks:Task[]):Map<string,string>{
 const byId=new Map(tasks.map(task=>[task.id,task])),roots=new Map<string,string>()
 for(const task of tasks){
  const path:Task[]=[],seen=new Set<string>();let current=task
  while(!roots.has(current.id)&&!seen.has(current.id)){
   path.push(current);seen.add(current.id)
   if(current.conversationId)break
   const parent=byId.get(current.parentTaskId??'');if(!parent)break;current=parent
  }
  const root=roots.get(current.id)??current.conversationId??(current.parentTaskId&&seen.has(current.parentTaskId)?path.slice(path.findIndex(t=>t.id===current.id)).map(t=>t.id).sort()[0]:current.id)
  for(const item of path)roots.set(item.id,root)
 }
 return roots
}
export function conversationScope(data:ConversationData,id?:string):string{return id?conversationScopes(data.tasks).get(id)??id:'new'}
export function taskActivityAt(task:Task){return Math.max(task.started,...(task.events??[]).map(event=>event.at))}
export function latestTask(tasks:Task[]):Task|undefined{
 const parents=new Set(tasks.map(task=>task.parentTaskId)),leaves=tasks.filter(task=>!parents.has(task.id))
 return (leaves.length?leaves:tasks).reduce<Task|undefined>((a,b)=>!a||taskActivityAt(b)>taskActivityAt(a)||taskActivityAt(b)===taskActivityAt(a)&&b.id.localeCompare(a.id)>0?b:a,undefined)
}
export function conversationTask(data:ConversationData,id:string):Task|undefined{
 const direct=data.tasks.find(task=>task.id===id);if(direct)return direct
 const scopes=conversationScopes(data.tasks)
 return latestTask(data.tasks.filter(task=>scopes.get(task.id)===id))
}
export function messageScope(data:ConversationData,message:Message,scopes=conversationScopes(data.tasks)):string{
 return message.conversationId??(message.taskId?scopes.get(message.taskId)??'legacy:'+message.taskId:WORKSPACE_CONVERSATION)
}
export function messageAuthor(data:ConversationData,message:Message):Author{
 if(message.authorRef)return message.authorRef
 const bot=data.bots?.find(bot=>bot.name===message.author)
 if(bot)return {id:bot.id,name:message.author,kind:'bot'}
 const member=data.members?.find(member=>member.name===message.author)
 return member?{id:member.id,name:member.name,kind:'human'}:{id:message.author===text('member')?'member':'legacy:'+message.author,name:message.author,kind:'human'}
}
export function conversationMessages(data:ConversationData,id:string):Message[]{
 const scope=conversationScope(data,id),scopes=conversationScopes(data.tasks)
 return (data.messages??[]).filter(message=>messageScope(data,message,scopes)===scope)
}
export function conversationInfo(data:ConversationData,id:string):Conversation|undefined{
 const scope=conversationScope(data,id),saved=data.conversations?.find(item=>item.id===scope)
 if(saved)return saved
 if(scope===WORKSPACE_CONVERSATION)return {id:scope,title:text('workspaceDiscussion'),coordinatorId:'developer'}
 const root=data.tasks.find(task=>task.id===scope)??conversationTask(data,scope)
 if(root)return {id:scope,title:root.title,coordinatorId:root.botId}
 const messages=conversationMessages(data,scope)
 if(messages.length)return {id:scope,title:messages[0].content.slice(0,60),coordinatorId:'developer'}
 return undefined
}
export function conversationMembers(data:ConversationData,id:string):Author[]{
 const members=new Map<string,Author>([['human:member',{id:'member',name:text('member'),kind:'human'}]])
 for(const member of data.members??[])members.set('human:'+member.id,{id:member.id,name:member.name,kind:'human'})
 const info=conversationInfo(data,id),scope=conversationScope(data,id),scopes=conversationScopes(data.tasks)
 const botIds=new Set([info?.coordinatorId,...data.tasks.filter(task=>scopes.get(task.id)===scope).flatMap(task=>[task.botId,...(task.delegations??[]).map(d=>d.botId)])])
 for(const message of conversationMessages(data,id)){const author=messageAuthor(data,message);members.set(author.kind+':'+author.id,author);if(message.recipient)members.set(message.recipient.kind+':'+message.recipient.id,message.recipient)}
 for(const botId of botIds){const bot=data.bots?.find(bot=>bot.id===botId);if(bot)members.set('bot:'+bot.id,{id:bot.id,name:bot.name,kind:'bot'})}
 return [...members.values()]
}
export type RecipientResult={kind:'bot';id:string;name:string}|{kind:'human';id:string;name:string}|{kind:'unknown';name:string}
/** Only a leading explicit address routes a message. Mentions in prose do not start agents. */
export function resolveRecipient(data:ConversationData,prompt:string,coordinatorId:string):RecipientResult{
 const mention=prompt.trimStart().match(/^@([^\s，,:：]+)(?=[\s，,:：]|$)/)?.[1]
 if(mention){
  const bot=data.bots?.find(item=>item.name.toLocaleLowerCase()===mention.toLocaleLowerCase())
  if(bot)return {kind:'bot',id:bot.id,name:bot.name}
  const teammate=data.members?.find(member=>member.name===mention)
  if(teammate)return {kind:'human',id:teammate.id,name:teammate.name}
  const human=(data.messages??[]).map(message=>messageAuthor(data,message)).find(author=>author.kind==='human'&&author.name===mention)
  if(human)return human
  if(mention===text('member'))return {kind:'human',id:'member',name:text('member')}
  return {kind:'unknown',name:mention}
 }
 const bot=data.bots?.find(item=>item.id===coordinatorId)
 return {kind:'bot',id:coordinatorId,name:bot?.name??coordinatorId}
}
/** Explicit teamwork requests create demonstrative assignments, never a second execution scheduler. */
export function draftDelegations(data:Pick<Snapshot,'bots'>,prompt:string,coordinatorId:string):Delegation[]{
 if(!/协作|分工|智能体团队|多个\s*(?:Bot|智能体)|(?:Bot|智能体).*(?:一起|配合)|teamwork/i.test(prompt))return []
 const coordinator=data.bots.find(bot=>bot.id===coordinatorId)
 return data.bots.filter(bot=>bot.enabled&&bot.id!==coordinatorId&&coordinator?.collaborators.includes(bot.id)).map(bot=>({botId:bot.id,assignment:bot.responsibility}))
}
export function delegationStatus(task:Task):'waitingControl'|'collaborationDone'|'chatInterrupted'|'chatFailed'|'collaborationRunning'{return task.pausedAt!==undefined?'waitingControl':['succeeded','approved'].includes(task.status)?'collaborationDone':task.status==='cancelled'?'chatInterrupted':task.status==='failed'?'chatFailed':'collaborationRunning'}

/** Only an explicitly linked continuation takes over an earlier failure. */
export function recoverySuccessor(data:Snapshot,id:string):Task|undefined {
 return data.tasks.filter(task=>task.recoveryOf===id&&conversationScope(data,task.id)===conversationScope(data,id)).sort((a,b)=>b.started-a.started)[0]
}
