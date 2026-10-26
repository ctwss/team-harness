import {waitingForAnswer,validateQuestion,questionResponse,type TaskQuestion} from './conversation/question'
import {mockQuestion} from './mock/question'
import {resolveBranch,validBranch,type BranchContext} from './conversation/branch'
import {archiveAttempt,taskAtAttempt,validAttemptHistory,type TaskAttempt} from './conversation/attempts'
import {validateBotConfiguration,type BotConfiguration} from './capabilities'
import {seed} from './seed'
export {seed} from './seed'
import {referencePrompt,validReferences,resolveReferences,cloneReference,type ContextReference,type ConversationIntent} from './conversation/context'
import {conversationScope,conversationTask,conversationInfo,recoverySuccessor,resolveRecipient,draftDelegations,latestTask,type Conversation,type Author,type Delegation} from './collaboration'
import {validateConnectorInput,validAppConnections,validConnectorUses,enabledConnections,connectorDefinitions,type AppConnection,type ConnectorInput,type ConnectorUse} from './connectors'
import {validateAttachments,type ChatAttachment} from './attachments'
import {mockAnswer,mockReferenceContext,streamedAnswer} from './mock/replies'
import {plainSummary} from './turn-navigation'
import {mockWorkTrace} from './mock/work-trace'
import {conversationTasks} from './conversation/queries'
import {isCurrentArtifact,developmentDecisionTask} from './artifacts/queries'
import { text, type Word } from './i18n'
import {appendShowcaseHistory} from './showcase'
import {hiddenDefaultConversations} from './showcase-visibility'
import {SHOWCASE_CATALOG_VERSION} from './showcase-catalog'
import {initialDevelopment,isDevelopmentTurn,isDevelopmentAnchor,nextDevelopment,developmentPrompt,developmentArtifact,developmentTask,developmentPlan,developmentTodos,revisedDevelopment,anchorLabel,type DevelopmentTurn,type DevelopmentCommand,type DevelopmentAnchor} from './development'
export const engines=['DSH','Codex','Claude Code'] as const
export type Engine=typeof engines[number]
export interface Runtime {id:string;machineId:string;provider:Engine;version:string;state:'ready'|'login-required'|'not-installed'}
export interface ConnectionInput {name:string;host:string;path:string;provider:Engine}
export type Page = 'overview'|'team'|'tasks'|'machines'|'infrastructure'|'artifacts'|'activity'|'settings'|'task'|'share'|'inbox'|'customize'
export type Status = 'queued'|'running'|'succeeded'|'failed'|'cancelled'|'approved'
export interface Bot { id:string; name:string; role:string; provider:string; color:string; enabled:boolean; capabilities:string[]; defaultMachineId:string; collaborators:string[]; responsibility:string; memory:string }
export interface Machine { id:string; name:string; host:string; link:'local'|'remote'; system:string; location:string; connected:boolean; path:string; cpu:number; memory:string; connectionError:boolean; control:'idle'|'requested'|'human' }
export type ChatEventStatus=Status|'waitingControl'|'waitingAnswer'
export type ConversationMode='auto'|'agent'|'chat'
export interface QueuedTurn {id:string;scope:string;parentTaskId:string;prompt:string;draft?:string;botId:string;machineId:string;attachments:ChatAttachment[];connectorIds?:string[];references?:ContextReference[];mode?:ConversationMode;created:number;paused?:boolean}
export interface ProjectMilestone {title:string;summary:string;plan?:NonNullable<ConversationWork['plan']>}
export type AnswerBlock = {id:string;type:'text'|'tag';value:string}|{id:string;type:'attachment';attachment:ChatAttachment}
export interface AnswerContents {schema:1;blocks:AnswerBlock[]}
export function answerContentsText(contents:AnswerContents):string {return contents.blocks.map(block=>block.type==='attachment'?block.attachment.name:block.value).join('\n\n')}
function validateAnswerContents(value:unknown):void {
 if(!value||typeof value!=='object')throw new Error(text('schemaError'))
 const envelope=value as Partial<AnswerContents>,blocks=envelope.blocks
 if(envelope.schema!==1||!Array.isArray(blocks))throw new Error(text('schemaError'))
 const ids=new Set<string>()
 for(const block of blocks){
  if(!block||typeof block!=='object')throw new Error(text('schemaError'))
  const item=block as Partial<AnswerBlock>&{attachment?:ChatAttachment}
  if(typeof item.id!=='string'||!item.id||ids.has(item.id))throw new Error(text('schemaError'))
  ids.add(item.id)
  if(item.type==='text'||item.type==='tag'){if(typeof item.value!=='string')throw new Error(text('schemaError'))}
  else if(item.type==='attachment'){if(!item.attachment)throw new Error(text('schemaError'));validateAttachments([item.attachment])}
  else throw new Error(text('schemaError'))
 }
}
export interface SuggestionCommand {content:string;commandType?:string}
export type AnswerDeliveryKind='opening'|'progress'|'provisional'|'result'
export interface TaskSuggestion {schema:1;id:string;commands:SuggestionCommand[]}
function validateSuggestion(value:unknown):void {
 if(!value||typeof value!=='object'||Array.isArray(value))throw new Error(text('schemaError'))
 const suggestion=value as Partial<TaskSuggestion>
 if(suggestion.schema!==1||typeof suggestion.id!=='string'||!suggestion.id||!Array.isArray(suggestion.commands))throw new Error(text('schemaError'))
 for(const command of suggestion.commands){
  if(!command||typeof command!=='object'||typeof command.content!=='string'||!command.content.trim())throw new Error(text('schemaError'))
  if(command.commandType!==undefined&&typeof command.commandType!=='string')throw new Error(text('schemaError'))
 }
}
export type ToolOutput={kind:'file';operation:'read'|'write';content:string;before?:string}|{kind:'terminal';command:string;output:string}|{kind:'browser';title:string;summary:string;url?:string;query?:string;results?:{title:string;url:string;summary:string}[]}|{kind:'team';summary:string}
export type WorkTraceItem = {id:string;type:'chat';text:string}|{id:string;type:'tool';tool:'terminal'|'file'|'browser'|'team';title:string;status:'running'|'succeeded'|'failed';output?:ToolOutput;resources?:{attachmentIds?:string[];artifactIds?:string[]}}
export interface WorkTraceGroup {id:string;title:string;items:WorkTraceItem[]}
export interface WorkTrace {schema:1;groups:WorkTraceGroup[]}
function validateWorkTrace(value:unknown):void {
 if(!value||typeof value!=='object')throw new Error(text('schemaError'))
 const trace=value as Partial<WorkTrace>,groups=trace.groups
 if(trace.schema!==1||!Array.isArray(groups))throw new Error(text('schemaError'))
 const groupIds=new Set<string>(),itemIds=new Set<string>()
 for(const group of groups){
  if(!group||typeof group!=='object'||typeof group.id!=='string'||!group.id||groupIds.has(group.id)||typeof group.title!=='string'||!Array.isArray(group.items))throw new Error(text('schemaError'))
  groupIds.add(group.id)
  for(const item of group.items){
   if(!item||typeof item!=='object'||typeof item.id!=='string'||!item.id||itemIds.has(item.id))throw new Error(text('schemaError'))
   itemIds.add(item.id)
   if(item.type==='chat'){if(typeof item.text!=='string')throw new Error(text('schemaError'))}
   else if(item.type==='tool'){
    if(!['terminal','file','browser','team'].includes(item.tool)||typeof item.title!=='string'||!['running','succeeded','failed'].includes(item.status))throw new Error(text('schemaError'))
    if(item.output!==undefined){
     const output=item.output
     if(!output||typeof output!=='object'||output.kind!==item.tool)throw new Error(text('schemaError'))
     const bounded=(value:unknown)=>typeof value==='string'&&value.length<=32000
     if(output.kind==='file'&&(!['read','write'].includes(output.operation)||!bounded(output.content))||output.kind==='terminal'&&(!bounded(output.command)||!bounded(output.output))||output.kind==='browser'&&(!bounded(output.title)||!bounded(output.summary))||output.kind==='team'&&!bounded(output.summary))throw new Error(text('schemaError'))
     const webUrl=(value:unknown)=>{if(typeof value!=='string'||value.length>2048)return false;try{const url=new URL(value);return ['http:','https:'].includes(url.protocol)&&!!url.hostname&&!url.username&&!url.password}catch{return false}}
     if(output.kind==='file'&&output.before!==undefined&&(output.operation!=='write'||!bounded(output.before)))throw new Error(text('schemaError'))
     if(output.kind==='browser'&&(output.url!==undefined&&!webUrl(output.url)||output.query!==undefined&&!bounded(output.query)||output.results!==undefined&&(!Array.isArray(output.results)||output.results.length>50||output.results.some(result=>!result||!bounded(result.title)||!webUrl(result.url)||!bounded(result.summary)))))throw new Error(text('schemaError'))
    }
    if(item.resources!==undefined){if(!item.resources||typeof item.resources!=='object')throw new Error(text('schemaError'));for(const ids of [item.resources.attachmentIds,item.resources.artifactIds])if(ids!==undefined&&(!Array.isArray(ids)||ids.length>128||ids.some(id=>typeof id!=='string'||!id||id.length>200)||new Set(ids).size!==ids.length))throw new Error(text('schemaError'))}
   }
   else throw new Error(text('schemaError'))
  }
 }
}
export interface Task { branch?:BranchContext;attemptHistory?:TaskAttempt[]; question?:TaskQuestion; recoveryOf?:string; initiator?:Author;dependsOn?:string[];milestone?:ProjectMilestone; references?:ContextReference[]; conversationId?:string; delegations?:Delegation[]; connectors?:ConnectorUse[]; output?:'document'|'website'; reviewRequired?:boolean; development?:DevelopmentTurn; id:string; title:string; prompt:string; botId:string; machineId:string; runtimeId?:string; status:Status; executionStartedAt?:number; started:number; step:number; attempt:number; failFirst:boolean; chatOnly?:boolean; events?:{status:ChatEventStatus;at:number}[]; artifactId?:string; parentTaskId?:string; previousArtifactId?:string; feedbackIds?:string[]; pausedAt?:number; answer?:string; answerDeliveryKind?:AnswerDeliveryKind; answerContents?:AnswerContents; workTrace?:WorkTrace; suggestion?:TaskSuggestion; attachments?:ChatAttachment[];reaction?:'up'|'down' }
export interface ConversationWork {rootTaskId:string;goal?:{title:string;status:'active'|'paused'|'complete'};plan?:{revision:number;summary:string;items:string[]};todos:{title:string;status:'active'|'done'}[]}
export interface Artifact { references?:ContextReference[]; kind?:'document'|'website'; reviewRequired?:boolean; development?:DevelopmentTurn; id:string; taskId:string; title:string; version:number; approved:boolean; content:string; created:number; previousArtifactId?:string; presentation?:{headline:string;action:string;summary:string} }
export interface Feedback {anchor?:DevelopmentAnchor; id:string; artifactId:string; target:FeedbackTarget; content:string; status:'open'|'submitted'|'resolved'; created:number; revisionTaskId?:string}
export type FeedbackTarget = 'hero'|'action'|'layout'|'code'
export const feedbackTargets:FeedbackTarget[]=['hero','action','layout','code']
export interface Share { id:string; artifact:Artifact; revoked:boolean;created?:number;views?:number;lastOpenedAt?:number }
export interface Message { references?:ContextReference[]; conversationId?:string; authorRef?:Author; recipient?:Author; attachments?:ChatAttachment[]; id:string; author:string; content:string; created:number; taskId?:string }
export interface Resource { id:string; name:string; kind:string; region:string; status:'ready'|'preparing'; load:number; acceptedAt?:number }
export interface Snapshot { showcaseCatalogVersion?:number; showcaseInitialized?:boolean; queuedTurns?:QueuedTurn[]; conversations:Conversation[]; appConnections:AppConnection[]; schema:1; revision:number; bots:Bot[]; machines:Machine[]; runtimes:Runtime[]; tasks:Task[]; conversationWork:ConversationWork[]; artifacts:Artifact[]; resources:Resource[]; messages:Message[]; shares:Share[]; feedback:Feedback[]; theme:'light'|'dark'; notice:string }
export interface StoragePort { getItem(key:string):string|null; setItem(key:string,value:string):void }
export const STORAGE_KEY='team-harness.demo.v1'
function validMilestone(value:unknown):value is ProjectMilestone {
 if(!value||typeof value!=='object')return false
 const v=value as Partial<ProjectMilestone>,plan=v.plan
 return typeof v.title==='string'&&v.title.length>0&&v.title.length<=100&&typeof v.summary==='string'&&v.summary.length<=600&&(plan===undefined||!!plan&&Number.isSafeInteger(plan.revision)&&plan.revision>0&&typeof plan.summary==='string'&&Array.isArray(plan.items)&&plan.items.every(item=>typeof item==='string'))
}
function discussionRequest(prompt:string):boolean {return /^(?:测试|test|\d+)[。.!！]*$|[？?]$|^(你好|hi\b|hello\b|谢谢|解释|介绍|说明|为什么|如何|怎么|讨论|聊聊|分析)/i.test(prompt.trim().replace(/^@[^\s，,:：]+[\s，,:：]+/,'').replace(/^请/,''))}
function draftWork(prompt:string):{summary:string;items:string[];todo:string}|undefined {
 const subject=prompt.slice(0,100)
 if(/修复|fix/i.test(prompt))return {summary:'定位并修复：'+subject,items:['确认问题的触发条件','修复原因并验证相关交互'],todo:'确认问题的触发条件'}
 if(/优化|重构|继续/i.test(prompt))return {summary:'根据新要求调整现有方案',items:['检查现有实现与本轮要求','调整相关界面或内容','核对受影响的交互'],todo:'检查现有实现与本轮要求'}
 if(/设计|实现|实施|开发|制作|创建|生成|输出|交付|编写|搭建|build|create|implement/i.test(prompt))return {summary:'形成可预览的成果：'+subject,items:['整理需求与页面信息','完成可预览的实现','检查关键交互和交付内容'],todo:'整理需求与页面信息'}
 if(/计划|方案|研究|分析|检查|审查|review|plan/i.test(prompt))return {summary:'整理判断依据与建议：'+subject,items:['收集当前上下文','形成建议与下一步'],todo:'收集当前上下文'}
 return undefined
}
export function runtimeFor(data:Snapshot,botId:string,machineId:string):Runtime|undefined {
 const bot=data.bots.find(b=>b.id===botId)
 return data.runtimes.find(r=>r.machineId===machineId&&r.provider===bot?.provider)
}
export function executionBlock(data:Snapshot,botId:string,machineId:string):Word|undefined {
 if(!data.bots.some(b=>b.id===botId&&b.enabled))return 'unavailable'
 const machine=data.machines.find(m=>m.id===machineId)
 if(!machine?.connected)return 'runtimeOffline'
 if(machine.control!=='idle')return 'runtimeControlled'
 const runtime=runtimeFor(data,botId,machineId)
 if(!runtime||runtime.state==='not-installed')return 'runtimeMissing'
 if(runtime.state==='login-required')return 'runtimeLogin'
 return undefined
}
export function preferredMachine(data:Snapshot,botId:string):string {
 const bot=data.bots.find(b=>b.id===botId)
 if(bot&&!executionBlock(data,botId,bot.defaultMachineId))return bot.defaultMachineId
 return data.machines.find(machine=>!executionBlock(data,botId,machine.id))?.id??bot?.defaultMachineId??''
}
export {isCurrentArtifact,artifactVersions} from './artifacts/queries'
export function safelyNeedsReview(data:Snapshot,task:Task):boolean {const artifact=data.artifacts.find(a=>a.id===task.artifactId);return !!artifact?.reviewRequired&&!artifact.approved}
export function pendingTasks(data:Snapshot):Task[]{
 const hidden=hiddenDefaultConversations(data)
 return data.tasks.filter(task=>!hidden.has(conversationScope(data,task.id))&&(waitingForAnswer(task)||task.status==='failed'&&!recoverySuccessor(data,task.id)||safelyNeedsReview(data,task)&&task.status==='succeeded'&&!data.tasks.some(child=>child.previousArtifactId===task.artifactId&&task.artifactId)))
}
export function readPortableArtifact(payload:string|undefined):Artifact|undefined {
 if(!payload||payload.length>16000)return undefined
 let value:unknown
 try{value=JSON.parse(payload)}catch{return undefined}
 if(!value||typeof value!=='object'||!('id' in value)||typeof value.id!=='string'||!('taskId' in value)||typeof value.taskId!=='string'||!('title' in value)||typeof value.title!=='string'||!('content' in value)||typeof value.content!=='string'||!('version' in value)||typeof value.version!=='number'||!('approved' in value)||typeof value.approved!=='boolean'||!('created' in value)||typeof value.created!=='number')return undefined
 const kind='kind' in value?value.kind:undefined,reviewRequired='reviewRequired' in value?value.reviewRequired:undefined
 if(kind!==undefined&&kind!=='document'&&kind!=='website'||reviewRequired!==undefined&&typeof reviewRequired!=='boolean')return undefined
 const references='references' in value?value.references:undefined
 if(references!==undefined&&!validReferences(references))return undefined
 const development='development' in value?value.development:undefined
 if(development!==undefined&&!isDevelopmentTurn(development))return undefined
 const presentation='presentation' in value?value.presentation:undefined
 if(presentation!==undefined&&(!presentation||typeof presentation!=='object'||!['headline','action','summary'].every(k=>typeof Reflect.get(presentation,k)==='string')))return undefined
 return {...(references?{references}:{}),kind:kind as Artifact['kind'],reviewRequired:reviewRequired as boolean|undefined,development:development as DevelopmentTurn|undefined,presentation:presentation as Artifact['presentation'],id:value.id,taskId:value.taskId,title:value.title,content:value.content,version:value.version,approved:value.approved,created:value.created}
}

function isSnapshot(value:unknown):value is Snapshot {
 if(!value || typeof value!=='object')return false
 return 'schema' in value && value.schema===1 && 'revision' in value && typeof value.revision==='number' &&
 ['bots','machines','tasks','artifacts','resources','messages','shares'].every(key=>key in value && Array.isArray(Reflect.get(value,key))) &&
 'theme' in value && (value.theme==='light'||value.theme==='dark')
}
export class DemoModel {
 private state:Snapshot
 private listeners=new Set<()=>void>()
 private interval:ReturnType<typeof setInterval>|undefined
 private onStorage:((event:StorageEvent)=>void)|undefined
 private disposed=false
 /** Serialize one queue item; a rejected persistence retry stays queued. */
 private queueSending=new Set<string>()
 constructor(private storage:StoragePort,private now:()=>number=Date.now,auto=true,private historyExamples=true){
  this.state=this.load()
  if(auto){
   this.interval=setInterval(()=>this.advance(),400)
   if(typeof window!=='undefined'){
    this.onStorage=event=>{if(event.key===STORAGE_KEY){this.state=this.load();this.emit()}}
    window.addEventListener('storage',this.onStorage)
   }
   this.advance()
  }
 }
 getSnapshot=():Snapshot=>this.state
 subscribe=(listener:()=>void):(()=>void)=>{this.listeners.add(listener);return()=>this.listeners.delete(listener)}
 /** A persisted marker preserves an intentional empty reset and edited sample history. */
 private load():Snapshot {
  const next=this.read()??seed()
  if(this.historyExamples&&(!next.showcaseInitialized||(next.showcaseCatalogVersion??0)<SHOWCASE_CATALOG_VERSION&&next.conversations.some(c=>c.id.startsWith('showcase-')||c.id.startsWith('example-')))){
   // Add the new catalog without rewriting legacy fixture bodies or user continuations.
   appendShowcaseHistory(next,this.now())
   next.showcaseInitialized=true;next.showcaseCatalogVersion=SHOWCASE_CATALOG_VERSION;next.revision++
   this.storage.setItem(STORAGE_KEY,JSON.stringify(next))
  }
  return next
 }
 private read():Snapshot|undefined{
  const value=this.storage.getItem(STORAGE_KEY)
  if(!value)return undefined
  let parsed:unknown
  try{parsed=JSON.parse(value)}catch{throw new Error(text('storageError'))}
  if(!isSnapshot(parsed))throw new Error(text('schemaError'))
  const restored=parsed
  // Extend schema 1 additively so existing demo data is preserved.
  if(restored.showcaseInitialized!==undefined&&typeof restored.showcaseInitialized!=='boolean')throw new Error(text('schemaError'))
  if(restored.showcaseCatalogVersion!==undefined&&(!Number.isInteger(restored.showcaseCatalogVersion)||restored.showcaseCatalogVersion<1||restored.showcaseCatalogVersion>SHOWCASE_CATALOG_VERSION))throw new Error(text('schemaError'))
  const defaults=seed()
  restored.conversations??=[]
  if(!Array.isArray(restored.conversations)||restored.conversations.some(c=>!c||typeof c.id!=='string'||!c.id||typeof c.title!=='string'||typeof c.coordinatorId!=='string'||c.pinned!==undefined&&typeof c.pinned!=='boolean'||c.favorite!==undefined&&typeof c.favorite!=='boolean'||c.archived!==undefined&&typeof c.archived!=='boolean'||c.done!==undefined&&typeof c.done!=='boolean'||c.unread!==undefined&&typeof c.unread!=='boolean')||new Set(restored.conversations.map(c=>c.id)).size!==restored.conversations.length)throw new Error(text('schemaError'))
  const validAuthor=(a:unknown):boolean=>!!a&&typeof a==='object'&&['human','bot'].includes(Reflect.get(a,'kind'))&&typeof Reflect.get(a,'id')==='string'&&typeof Reflect.get(a,'name')==='string'
  for(const message of restored.messages){
   if(!message||typeof message.id!=='string'||typeof message.author!=='string'||typeof message.content!=='string'||!Number.isFinite(message.created)||message.taskId!==undefined&&typeof message.taskId!=='string'||message.conversationId!==undefined&&typeof message.conversationId!=='string'||message.authorRef!==undefined&&!validAuthor(message.authorRef)||message.recipient!==undefined&&!validAuthor(message.recipient))throw new Error(text('schemaError'))
   if(message.references!==undefined&&!validReferences(message.references))throw new Error(text('schemaError'))
   if(message.attachments!==undefined)validateAttachments(message.attachments)
  }
  restored.appConnections??=[]
  if(!validAppConnections(restored.appConnections))throw new Error(text('schemaError'))
  if(restored.queuedTurns!==undefined){if(!Array.isArray(restored.queuedTurns)||new Set(restored.queuedTurns.map((item:QueuedTurn)=>item?.id)).size!==restored.queuedTurns.length||restored.queuedTurns.some((item:QueuedTurn)=>!item||typeof item.id!=='string'||!item.id||typeof item.scope!=='string'||!item.scope||typeof item.parentTaskId!=='string'||!item.parentTaskId||typeof item.prompt!=='string'||!item.prompt.trim()||item.prompt.length>2000||item.draft!==undefined&&(typeof item.draft!=='string'||item.draft.length>2000)||typeof item.botId!=='string'||typeof item.machineId!=='string'||!Number.isFinite(item.created)||item.paused!==undefined&&typeof item.paused!=='boolean'||item.mode!==undefined&&!['auto','agent','chat'].includes(item.mode)||item.connectorIds!==undefined&&(!Array.isArray(item.connectorIds)||item.connectorIds.some((id:unknown)=>typeof id!=='string'))))throw new Error(text('schemaError'));for(const item of restored.queuedTurns){validateAttachments(item.attachments);if(item.references!==undefined&&!validReferences(item.references))throw new Error(text('schemaError'));if(!restored.tasks.some((task:Task)=>task.id===item.parentTaskId))throw new Error(text('schemaError'))}}
  restored.bots=restored.bots.map(bot=>({...defaults.bots.find(b=>b.id===bot.id),...bot}))
  restored.machines=restored.machines.map(machine=>({...machine,host:machine.host??defaults.machines.find(m=>m.id===machine.id)?.host??machine.id,link:machine.link??defaults.machines.find(m=>m.id===machine.id)?.link??'remote',connectionError:machine.connectionError??false,control:machine.control??'idle'}))
  restored.runtimes??=defaults.runtimes.filter(runtime=>restored.machines.some(machine=>machine.id===runtime.machineId))
  if(!Array.isArray(restored.runtimes)||restored.runtimes.some(r=>!r||typeof r.id!=='string'||typeof r.version!=='string'||!restored.machines.some(m=>m.id===r.machineId)||!engines.includes(r.provider)||!['ready','login-required','not-installed'].includes(r.state)))throw new Error(text('schemaError'))
  if(new Set(restored.runtimes.map(r=>r.id)).size!==restored.runtimes.length||new Set(restored.runtimes.map(r=>r.machineId+'|'+r.provider)).size!==restored.runtimes.length)throw new Error(text('schemaError'))
  for(const bot of restored.bots)Object.assign(bot,validateBotConfiguration({role:bot.role,responsibility:bot.responsibility,defaultMachineId:bot.defaultMachineId},restored,bot.id,'runtimeMissing'))
  for(const task of restored.tasks)task.runtimeId??=runtimeFor(restored,task.botId,task.machineId)?.id
  for(const task of restored.tasks){if(!validAttemptHistory(task)||task.branch!==undefined&&!validBranch(task.branch))throw new Error(text('schemaError'))}
  for(const task of restored.tasks.flatMap(task=>[task,...(task.attemptHistory??[]).map(attempt=>taskAtAttempt(task,attempt.attempt)!)])){
   if(task.conversationId!==undefined&&typeof task.conversationId!=='string'||task.delegations!==undefined&&(!Array.isArray(task.delegations)||task.delegations.some(d=>!d||typeof d.botId!=='string'||typeof d.assignment!=='string')))throw new Error(text('schemaError'))
   if(task.initiator!==undefined&&!validAuthor(task.initiator)||task.dependsOn!==undefined&&(!Array.isArray(task.dependsOn)||new Set(task.dependsOn).size!==task.dependsOn.length||task.dependsOn.some(id=>typeof id!=='string'||id===task.id||!restored.tasks.some(source=>source.id===id&&conversationScope(restored,source.id)===conversationScope(restored,task.id)))))throw new Error(text('schemaError'))
   if(task.recoveryOf!==undefined&&(typeof task.recoveryOf!=='string'||!conversationTasks(restored,task.id).some(source=>source.id===task.recoveryOf&&source.id!==task.id)))throw new Error(text('schemaError'))
   if(task.milestone!==undefined&&!validMilestone(task.milestone))throw new Error(text('schemaError'))
   if(task.development!==undefined&&!isDevelopmentTurn(task.development))throw new Error(text('schemaError'))
   if(task.answer!==undefined&&typeof task.answer!=='string')throw new Error(text('schemaError'))
   if(task.answerContents!==undefined)validateAnswerContents(task.answerContents)
   if(task.answerDeliveryKind!==undefined&&!['opening','progress','provisional','result'].includes(task.answerDeliveryKind))throw new Error(text('schemaError'))
   if(task.workTrace!==undefined)validateWorkTrace(task.workTrace)
   if(task.question!==undefined)validateQuestion(task.question)
   if(task.executionStartedAt!==undefined&&!Number.isFinite(task.executionStartedAt))throw new Error(text('schemaError'))
   if(task.suggestion!==undefined)validateSuggestion(task.suggestion)
   if(task.output!==undefined&&!['document','website'].includes(task.output)||task.reviewRequired!==undefined&&typeof task.reviewRequired!=='boolean')throw new Error(text('schemaError'))
   if(task.chatOnly!==undefined&&typeof task.chatOnly!=='boolean'||task.reaction!==undefined&&task.reaction!=='up'&&task.reaction!=='down')throw new Error(text('schemaError'))
   if(task.events!==undefined&&(!Array.isArray(task.events)||task.events.some(event=>!event||!['queued','running','succeeded','failed','cancelled','approved','waitingControl','waitingAnswer'].includes(event.status)||typeof event.at!=='number')))throw new Error(text('schemaError'))
   if(task.references!==undefined&&!validReferences(task.references))throw new Error(text('schemaError'))
   if(task.attachments!==undefined)validateAttachments(task.attachments)
   if(task.connectors!==undefined&&!validConnectorUses(task.connectors))throw new Error(text('schemaError'))
  }
  for(const task of restored.tasks.flatMap(task=>[task,...(task.attemptHistory??[]).map(attempt=>taskAtAttempt(task,attempt.attempt)!)]))if(task.artifactId!==undefined&&!restored.artifacts.some(artifact=>artifact.id===task.artifactId&&artifact.taskId===task.id))throw new Error(text('schemaError'))
  const complete=new Set<string>(),visiting=new Set<string>(),taskMap=new Map(restored.tasks.map(task=>[task.id,task]))
  const visitDependency=(id:string):boolean=>{if(complete.has(id))return true;if(visiting.has(id))return false;visiting.add(id);if(!(taskMap.get(id)?.dependsOn??[]).every(visitDependency))return false;visiting.delete(id);complete.add(id);return true}
  if(!restored.tasks.every(task=>visitDependency(task.id)))throw new Error(text('schemaError'))
  for(const artifact of restored.artifacts)if(artifact.kind!==undefined&&!['document','website'].includes(artifact.kind)||artifact.reviewRequired!==undefined&&typeof artifact.reviewRequired!=='boolean')throw new Error(text('schemaError'))
  restored.feedback??=[]
  if(restored.conversationWork===undefined){const demo=restored.tasks.find(task=>task.id==='task-demo');restored.conversationWork=demo?[{...defaults.conversationWork[0],goal:{title:demo.title,status:['succeeded','approved'].includes(demo.status)?'complete' as const:'active' as const}}]:[]}
  if(!Array.isArray(restored.conversationWork)||restored.conversationWork.some(work=>!work||typeof work.rootTaskId!=='string'||!Array.isArray(work.todos)||work.todos.some(todo=>typeof todo.title!=='string'||!['active','done'].includes(todo.status))||work.goal&& (typeof work.goal.title!=='string'||!['active','paused','complete'].includes(work.goal.status))||work.plan&&(typeof work.plan.revision!=='number'||typeof work.plan.summary!=='string'||!Array.isArray(work.plan.items)||work.plan.items.some(item=>typeof item!=='string'))))throw new Error(text('schemaError'))
  if(!Array.isArray(restored.feedback)||restored.feedback.some(f=>!f||typeof f.id!=='string'||typeof f.artifactId!=='string'||!feedbackTargets.includes(f.target)||typeof f.content!=='string'||!['open','submitted','resolved'].includes(f.status)))throw new Error(text('schemaError'))
  for(const share of restored.shares)if(!share||typeof share.id!=='string'||!share.id||typeof share.revoked!=='boolean'||share.created!==undefined&&!Number.isFinite(share.created)||share.views!==undefined&&(!Number.isSafeInteger(share.views)||share.views<0)||share.lastOpenedAt!==undefined&&!Number.isFinite(share.lastOpenedAt))throw new Error(text('schemaError'))
  for(const artifact of [...restored.artifacts,...restored.shares.map(share=>share.artifact)]){if(artifact.development!==undefined&&!isDevelopmentTurn(artifact.development)||artifact.references!==undefined&&!validReferences(artifact.references))throw new Error(text('schemaError'))}
  if(restored.feedback.some(f=>f.anchor!==undefined&&!isDevelopmentAnchor(f.anchor)))throw new Error(text('schemaError'))
  return restored
 }
 private emit(){for(const listener of this.listeners)listener()}
 private update(fn:(state:Snapshot)=>void,notice=''){
  if(this.disposed)return
  const next=JSON.parse(JSON.stringify(this.read()??this.state)) as Snapshot
  fn(next);next.revision++;next.notice=notice
  this.storage.setItem(STORAGE_KEY,JSON.stringify(next));this.state=next;this.emit()
 }
 private id(prefix:string){return prefix+'-'+this.now().toString(36)+'-'+this.state.revision}
 notify(message:string){this.update(()=>{},message)}
 async create(prompt:string,botId='developer',machineId='workstation',failFirst=false,context?:{branch?:BranchContext;references?:ContextReference[];coordinatorId?:string;conversationId?:string;parentTaskId?:string;previousArtifactId?:string;development?:DevelopmentTurn;chatOnly?:boolean;mode?:ConversationMode;feedbackIds?:string[];consumeQueuedId?:string},attachments:ChatAttachment[]=[],connectorIds?:string[]):Promise<string>{
  validateAttachments(attachments)
  const cleaned=prompt.trim()||(attachments.length?text('attachmentOnlyPrompt'):'')
  if(!cleaned||cleaned.length>2000)throw new Error(text('invalid'))
  const title=plainSummary(cleaned).slice(0,60)||text('newTask')
  let id=''
  this.update(s=>{
   const references=context?.references??[]
   resolveReferences(s,context?.parentTaskId??context?.conversationId,references)
   if(context?.branch){if(context.parentTaskId)throw new Error(text('branchUnavailable'));resolveBranch(s,context.branch)}
   const blocked=executionBlock(s,botId,machineId);if(blocked)throw new Error(text(blocked))
   if(context?.coordinatorId&&!s.bots.some(bot=>bot.id===context.coordinatorId&&bot.enabled))throw new Error(text('botDisabled'))
   const selectedIds=connectorIds??enabledConnections(s.appConnections,s.tasks.find(t=>t.id===context?.parentTaskId)?.connectors?.map(c=>c.id)??[]).map(c=>c.id)
   if(!Array.isArray(selectedIds)||selectedIds.some(id=>typeof id!=='string'||!s.appConnections.some(c=>c.id===id)))throw new Error(text('connectorUnavailable'))
   if(s.appConnections.some(c=>selectedIds.includes(c.id)&&c.status==='error'))throw new Error(text('connectorUnavailable'))
   const connectors=enabledConnections(s.appConnections,selectedIds).map(({id,name})=>({id,name}))
   const {coordinatorId,consumeQueuedId:queuedConsumption,...turnContext}=context??{}
   if(turnContext.branch)turnContext.branch=structuredClone(turnContext.branch)
   const consumed=context?.consumeQueuedId?s.queuedTurns?.find(item=>item.id===context.consumeQueuedId):undefined
   const consumptionParent=context?.parentTaskId??''
   const consumptionHead=(s.queuedTurns??[]).find(item=>item.scope===consumed?.scope&&!item.paused)?.id
   if(context?.consumeQueuedId&&(!consumed||conversationScope(s,consumed.parentTaskId)!==consumed.scope||(consumed.parentTaskId!==consumptionParent&&!((consumptionHead===consumed.id||this.queueSending.has(consumed.id))&&conversationScope(s,consumptionParent)===consumed.scope))||consumed.prompt!==cleaned||consumed.botId!==botId||consumed.machineId!==machineId||JSON.stringify(consumed.attachments??[])!==JSON.stringify(attachments)||JSON.stringify(consumed.references??[])!==JSON.stringify(references)||(consumed.mode??'auto')!==(context.mode??'auto')))throw new Error(text('queueRecoveryFailed'))
   const prior=s.tasks.find(t=>t.prompt===cleaned&&t.botId===botId&&t.machineId===machineId&&JSON.stringify(t.branch)===JSON.stringify(context?.branch)&&t.parentTaskId===context?.parentTaskId&&t.conversationId===context?.conversationId&&(context?.parentTaskId||context?.conversationId||conversationInfo(s,t.id)?.coordinatorId===(context?.coordinatorId??botId))&&JSON.stringify(t.attachments??[])===JSON.stringify(attachments)&&JSON.stringify(t.connectors??[])===JSON.stringify(connectors)&&JSON.stringify(t.references??[])===JSON.stringify(references)&&['queued','running'].includes(t.status))
   if(prior){id=prior.id;if(queuedConsumption)s.queuedTurns=(s.queuedTurns??[]).filter(item=>item.id!==queuedConsumption);return}
   if(references.some(ref=>ref.kind!=='message')&&!context?.chatOnly){const target=s.artifacts.find(a=>a.id===context?.previousArtifactId);if(!target||references.some(ref=>ref.kind!=='message'&&ref.artifactId!==target.id)||target.approved||!isCurrentArtifact(s,target))throw new Error(text('referenceExpired'))}
   id=this.id('task')
   const discussion=context?.mode==='chat'?true:context?.mode==='agent'?false:context?.chatOnly||discussionRequest(cleaned)
   const development=context?.development??(!context?.parentTaskId&&!discussion?initialDevelopment(cleaned):undefined)
   const previous=context?.previousArtifactId?s.artifacts.find(a=>a.id===context.previousArtifactId):undefined
   const output=development?'website':!discussion&&(/(?:生成|创建|输出|交付|制作|编写|写一|写个|导出).*(?:文档|文件|报告|方案|文章)|(?:文档|报告|文件).*(?:生成|交付|输出)/i.test(cleaned)||previous)?previous?.kind??(previous?.presentation?'website':'document'):undefined
   const reviewRequired=!!output&&(/(?:需要|提交|等待|要求|请).*(?:审核|审批)/.test(cleaned)||previous?.reviewRequired===true)
   const proposal=discussion?undefined:development?{summary:development.name,items:developmentPlan(),todo:developmentPlan()[0]}:draftWork(cleaned)
   const delegations=discussion?[]:draftDelegations(s,cleaned,botId)

   if(coordinatorId)s.conversations.push({id,title,coordinatorId})
   const task:Task={...(delegations.length?{delegations}:{}),connectors,id,title,prompt:cleaned,botId,machineId,runtimeId:runtimeFor(s,botId,machineId)!.id,status:'queued',started:this.now(),step:0,attempt:1,failFirst,output,reviewRequired,chatOnly:discussion||!output,events:[{status:'queued',at:this.now()}],answer:'',answerDeliveryKind:'progress',...(attachments.length?{attachments}:{}),...turnContext,...(development?{development}:{})}
   task.question=mockQuestion(cleaned,id)
   if(task.question){task.answer=text('waitingAnswer');task.events!.push({status:'waitingAnswer',at:this.now()})}
   task.workTrace=mockWorkTrace(task)
   s.tasks.unshift(task)
    if(queuedConsumption)s.queuedTurns=(s.queuedTurns??[]).filter(item=>item.id!==queuedConsumption)
   if(context?.feedbackIds)for(const feedback of s.feedback)if(context.feedbackIds.includes(feedback.id)&&feedback.status!=='resolved'){feedback.status='submitted';feedback.revisionTaskId=id}
   const parent=context?.parentTaskId?s.tasks.find(task=>task.id===context.parentTaskId):undefined
   const rootTaskId=context?.conversationId??(parent?conversationScope(s,parent.id):id)
   const root=s.tasks.find(task=>task.id===rootTaskId)
   const existing=s.conversationWork.find(work=>work.rootTaskId===rootTaskId)
   if(existing){
    if(proposal){existing.goal={title:root?.title??title,status:'active'};existing.plan={revision:(existing.plan?.revision??0)+1,summary:proposal.summary,items:proposal.items};existing.todos=[{title:proposal.todo,status:'active'}]}
   }else if(proposal){s.conversationWork.push({rootTaskId,goal:{title:development?.name??title,status:'active'},plan:{revision:1,summary:proposal.summary,items:proposal.items},todos:[{title:proposal.todo,status:'active'}]})}
   if(development){const work=s.conversationWork.find(w=>w.rootTaskId===rootTaskId);if(work)work.todos=developmentTodos(development.stage,false)}
  },text('toastCreated'))
  return id
 }
 /** The only composer submission path: humans produce messages, Bots produce execution turns. */
 async converse(scope:string|undefined,prompt:string,botId='developer',machineId='workstation',attachments:ChatAttachment[]=[],connectorIds?:string[],references:ContextReference[]=[],mode:ConversationMode='auto',branch?:BranchContext):Promise<string>{
  if(branch){if(scope)throw new Error(text('branchUnavailable'));resolveBranch(this.state,branch)}
  const info=scope?conversationInfo(this.state,scope):undefined
  if(scope&&!info)throw new Error(text('missing'))
  resolveReferences(this.state,scope,references)
  prompt=referencePrompt(prompt,references)
  const recipient=resolveRecipient(this.state,prompt,info?.coordinatorId??botId)
  if(recipient.kind==='unknown')throw new Error(text('recipientUnknown'))
  if(recipient.kind==='human'){
   if(branch)throw new Error(text('branchBotRequired'))
   validateAttachments(attachments)
   if(!prompt.trim()||prompt.length>2000)throw new Error(text('invalid'))
   let conversationId=info?.id??''
   this.update(s=>{
    if(!conversationId){conversationId=this.id('conversation');s.conversations.push({id:conversationId,title:plainSummary(prompt).slice(0,60)||text('newTask'),coordinatorId:botId})}
    s.messages.push({id:this.id('message'),author:text('member'),authorRef:{id:'member',kind:'human',name:text('member')},recipient,conversationId,...(references.length?{references}:{}),content:prompt.trim(),created:this.now(),...(attachments.length?{attachments}:{})})
   },text('toastSent'))
   return scope??conversationId
  }
  const parent=scope?conversationTask(this.state,scope):undefined
  if(parent)return this.followup(parent.id,prompt,attachments,connectorIds,recipient.id,references,mode)
  return this.create(prompt,recipient.id,recipient.id===botId?machineId:preferredMachine(this.state,recipient.id),false,{...(info?{conversationId:info.id}:recipient.id!==botId?{coordinatorId:botId}:{}),mode,...(branch?{branch}:{})},attachments,connectorIds)
 }
 async answerQuestion(id:string,questionId:string,selected:string[],note:string):Promise<boolean>{
  this.update(s=>{
   const task=s.tasks.find(item=>item.id===id),question=task?.question
   if(!task||!question||question.id!==questionId)throw new Error(text('questionExpired'))
   const response=questionResponse(question,selected,note)
   if(question.response){if(JSON.stringify(response)===JSON.stringify({selected:question.response.selected,text:question.response.text}))return;throw new Error(text('questionExpired'))}
   if(!waitingForAnswer(task))throw new Error(text('questionExpired'))
   const blocked=executionBlock(s,task.botId,task.machineId);if(blocked)throw new Error(text(blocked))
   // Waiting does not consume execution time or change the original message order.
   question.response={...response,at:this.now()};task.executionStartedAt=this.now();task.step=0;task.answer='';task.events??=[];task.events.push({status:'queued',at:this.now()})
  })
  return true
 }
 async renameConversation(id:string,title:string){
  const cleaned=title.trim()
  if(!cleaned||cleaned.length>60)throw new Error(text('taskTitleInvalid'))
  this.update(s=>{const scope=conversationScope(s,id),info=conversationInfo(s,scope);if(!info)throw new Error(text('missing'));const saved=s.conversations.find(item=>item.id===scope);if(saved)saved.title=cleaned;else s.conversations.push({...info,title:cleaned})},text('toastSaved'))
 }
 async pinConversation(id:string){this.update(s=>{const scope=conversationScope(s,id),info=conversationInfo(s,scope);if(!info)throw new Error(text('missing'));const saved=s.conversations.find(item=>item.id===scope);if(saved)saved.pinned=!saved.pinned;else s.conversations.push({...info,pinned:true})},text('toastSaved'))}
 async setConversationDone(id:string,done:boolean){this.update(s=>{const scope=conversationScope(s,id),info=conversationInfo(s,scope);if(!info)throw new Error(text('missing'));const saved=s.conversations.find(item=>item.id===scope);if(saved)saved.done=done;else s.conversations.push({...info,done});const work=s.conversationWork.find(item=>item.rootTaskId===scope);if(work){if(done){if(work.goal)work.goal.status='complete';for(const todo of work.todos)todo.status='done'}else if(work.goal?.status==='complete')work.goal.status='active'}},text('toastSaved'))}
 async setConversationUnread(id:string,unread:boolean,silent=false){this.update(s=>{const scope=conversationScope(s,id),info=conversationInfo(s,scope);if(!info)throw new Error(text('missing'));const saved=s.conversations.find(item=>item.id===scope);if(saved)saved.unread=unread;else s.conversations.push({...info,unread})},silent?undefined:text('toastSaved'))}
 async archiveConversation(id:string,archived=true){this.update(s=>{const scope=conversationScope(s,id),info=conversationInfo(s,scope);if(!info)throw new Error(text('missing'));const saved=s.conversations.find(item=>item.id===scope);if(saved)saved.archived=archived;else s.conversations.push({...info,archived})},text(archived?'archivedTask':'restoredTask'))}
 async favoriteConversation(id:string){this.update(s=>{const scope=conversationScope(s,id),info=conversationInfo(s,scope);if(!info)throw new Error(text('missing'));const saved=s.conversations.find(item=>item.id===scope);if(saved)saved.favorite=!saved.favorite;else s.conversations.push({...info,favorite:true})},text('toastSaved'))}
 async coordinator(scope:string,botId:string){
  this.update(s=>{const info=conversationInfo(s,scope);if(!info)throw new Error(text('missing'));if(!s.bots.some(bot=>bot.id===botId&&bot.enabled))throw new Error(text('botDisabled'));const saved=s.conversations.find(c=>c.id===info.id);if(saved)saved.coordinatorId=botId;else s.conversations.push({...info,coordinatorId:botId})})
 }
 async stop(id:string):Promise<boolean>{
  try{
   this.update(s=>{const task=s.tasks.find(t=>t.id===id);if(task&&['queued','running'].includes(task.status)){task.status='cancelled';task.events?.push({status:'cancelled',at:this.now()});const scope=conversationScope(s,id);for(const item of s.queuedTurns??[])if(item.scope===scope)item.paused=true}},text('toastStopped'))
   return true
  }catch{
   this.notify(text('stopFailed'))
   return false
  }
 }
 async goalStatus(rootTaskId:string,status:'active'|'paused'){
  this.update(s=>{const work=s.conversationWork.find(item=>item.rootTaskId===rootTaskId);if(!work?.goal||work.goal.status==='complete')throw new Error(text('missing'));work.goal.status=status},text('toastSaved'))
 }
 async toggleTodo(id:string,index:number){
  this.update(s=>{const root=conversationScope(s,id),work=s.conversationWork.find(item=>item.rootTaskId===root),todo=work?.todos[index];if(!todo||!Number.isSafeInteger(index)||index<0)throw new Error(text('missing'));todo.status=todo.status==='done'?'active':'done'},text('todoUpdated'))
 }
 async reactTask(id:string,reaction:'up'|'down'){
  this.update(s=>{const task=s.tasks.find(item=>item.id===id);if(!task)throw new Error(text('missing'));if(task.reaction===reaction)delete task.reaction;else task.reaction=reaction},text('taskFeedbackSaved'))
 }
 async retry(id:string){
  this.update(s=>{const task=s.tasks.find(t=>t.id===id);if(!task)throw new Error(text('missing'));if(['queued','running'].includes(task.status))return
   if(task.development&&s.tasks.some(child=>child.parentTaskId===id))throw new Error(text('devDecisionExpired'))
   const blocked=executionBlock(s,task.botId,task.machineId);if(blocked)throw new Error(text(blocked))
   task.attemptHistory??=[];task.attemptHistory.push(archiveAttempt(task))
   task.runtimeId=runtimeFor(s,task.botId,task.machineId)!.id;task.attempt++;task.started=this.now();task.status='queued';task.events=[{status:'queued',at:this.now()}];task.step=0;delete task.pausedAt;delete task.executionStartedAt;delete task.artifactId;task.answer='';delete task.question;delete task.answerContents;delete task.suggestion;task.answerDeliveryKind='progress';task.question=mockQuestion(task.prompt,task.id+':'+task.attempt);if(task.question)task.events.push({status:'waitingAnswer',at:this.now()});task.workTrace=mockWorkTrace(task)
  },text('toastCreated'))
 }
 async approve(id:string,artifactId?:string){this.update(s=>{const task=s.tasks.find(t=>t.id===id);const artifact=s.artifacts.find(a=>a.id===task?.artifactId);if(!task||!artifact||artifactId&&artifact.id!==artifactId)throw new Error(text('noArtifact'));if(!isCurrentArtifact(s,artifact))throw new Error(text('reviewReadonly'));if(s.feedback.some(f=>f.artifactId===artifact.id&&f.status!=='resolved'))throw new Error(text('reviewPending'));if(!artifact.approved){task.status='approved';task.events??=[];task.events.push({status:'approved',at:this.now()});artifact.approved=true}},text('toastApproved'))}
 async followup(id:string,prompt:string,attachments:ChatAttachment[]=[],connectorIds?:string[],botId?:string,references:ContextReference[]=[],mode:ConversationMode='auto',consumeQueuedId?:string):Promise<string>{
  const task=this.state.tasks.find(t=>t.id===id)
  if(!task)throw new Error(text('missing'))
  if(['queued','running'].includes(task.status))throw new Error(text('taskBusy'))
  const targets=resolveReferences(this.state,id,references)
  const artifactReferences=references.filter((ref):ref is import('./conversation/context').ArtifactReference=>ref.kind!=='message')
  const modifying=artifactReferences.some(ref=>!!ref.request?.trim())||!!artifactReferences.length&&!discussionRequest(prompt)&&/(修改|改为|改成|改叫|替换|缩短|调整|优化|完善|继续开发|重新|增[加添]|删除|去掉|保留|换成)/.test(prompt)
  if(modifying&&new Set(targets.map(a=>a.id)).size!==1)throw new Error(text('referenceInvalid'))
  const artifact=modifying?targets[0]:developmentArtifact(this.state,task)
  const source=developmentTask(this.state,task)
  let development=modifying?artifact?.development:source?.development
  const discussion=mode==='chat'?true:mode==='agent'?false:references.length?!modifying:discussionRequest(prompt)
  if(development&&!discussion){
   const stage=/原型/.test(prompt)?'prototype':/开始开发|继续开发|直接开发/.test(prompt)?'build':/设计方向|设计方案/.test(prompt)?'design':development.stage
   development=nextDevelopment(development,{stage})
   if(!modifying&&(artifact?!isCurrentArtifact(this.state,artifact):!source||!['failed','cancelled'].includes(source.status)))throw new Error(text('devDecisionExpired'))
   if(modifying)development=revisedDevelopment(development,artifactReferences.filter(ref=>ref.anchor).map(ref=>({id:ref.id,artifactId:ref.artifactId,target:'layout',anchor:ref.anchor,content:ref.request?.trim()||prompt,status:'open',created:this.now()})))
  }else development=undefined
  const responder=botId??task.botId,machine=responder===task.botId?task.machineId:preferredMachine(this.state,responder)
  return this.create(prompt,responder,machine,false,{...(references.length?{references}:{}),conversationId:task.conversationId,parentTaskId:id,previousArtifactId:discussion?undefined:modifying?artifact?.id:development?artifact?.id:[...conversationTasks(this.state,id)].reverse().find(t=>t.artifactId)?.artifactId,...(development?{development,feedbackIds:this.continuationFeedback(source)}:{}),...(discussion?{chatOnly:true}:{}),mode,...(consumeQueuedId?{consumeQueuedId}:{})},attachments,connectorIds)
 }

 /** Persist a follow-up while the current conversation is running; advance() flushes it later. */
 async queue(scope:string|undefined,prompt:string,botId='developer',machineId='workstation',attachments:ChatAttachment[]=[],connectorIds?:string[],references:ContextReference[]=[],mode:ConversationMode='auto'):Promise<string>{
  const parent=scope?conversationTask(this.state,scope):undefined
  if(!parent)throw new Error(text('missing'))
  if(!['queued','running'].includes(parent.status))return this.converse(parent.id,prompt,botId,machineId,attachments,connectorIds,references,mode)
  const cleaned=referencePrompt(prompt,references).trim()||(attachments.length?text('attachmentOnlyPrompt'):'')
  if(!cleaned||cleaned.length>2000)throw new Error(text('invalid'))
  validateAttachments(attachments)
  resolveReferences(this.state,parent.id,references)
  const coordinator=conversationInfo(this.state,parent.id)?.coordinatorId??botId
  const recipient=resolveRecipient(this.state,cleaned,coordinator)
  if(recipient.kind!=='bot')throw new Error(text('recipientUnknown'))
  const queuedMachine=recipient.id===coordinator?machineId:preferredMachine(this.state,recipient.id)
  const blocked=executionBlock(this.state,recipient.id,queuedMachine)
  if(blocked)throw new Error(text(blocked))
  const selectedIds=connectorIds??enabledConnections(this.state.appConnections,parent.connectors?.map(c=>c.id)??[]).map(c=>c.id)
  if(!Array.isArray(selectedIds)||selectedIds.some(id=>typeof id!=='string'||!this.state.appConnections.some(c=>c.id===id)))throw new Error(text('connectorUnavailable'))
  if(this.state.appConnections.some(c=>selectedIds.includes(c.id)&&c.status==='error'))throw new Error(text('connectorUnavailable'))
  let id=''
  this.update(s=>{
   const live=conversationTask(s,parent.id)
   if(!live||!['queued','running'].includes(live.status))throw new Error(text('taskBusy'))
   id=this.id('queued')
   s.queuedTurns??=[]
   s.queuedTurns.push({id,scope:conversationScope(s,live.id),parentTaskId:live.id,prompt:cleaned,draft:prompt.trim(),botId:recipient.id,machineId:queuedMachine,attachments:attachments.map(item=>({...item})),...(connectorIds!==undefined?{connectorIds:selectedIds.slice()}:{}),...(references.length?{references:references.map(cloneReference)}:{}),mode,created:this.now()})
  },text('queuedToast'))
  return id
 }
 async removeQueued(id:string){this.update(s=>{s.queuedTurns=(s.queuedTurns??[]).filter(item=>item.id!==id)})}
 async sendQueuedNow(id:string):Promise<boolean>{
  if(this.queueSending.has(id))return false
  const queued=(this.state.queuedTurns??[]).find(item=>item.id===id)
  if(!queued)return false
  this.queueSending.add(id)
  try{
   const latest=latestTask(this.state.tasks.filter(task=>conversationScope(this.state,task.id)===queued.scope))
   if(latest&&['queued','running'].includes(latest.status)){const stopped=await this.stop(latest.id);if(!stopped)return false}
   // Task creation and queue consumption are one persisted update; a rejected write leaves both untouched.
   await this.followup(latest?.id??queued.parentTaskId,queued.prompt,queued.attachments,queued.connectorIds,queued.botId,queued.references??[],queued.mode??'auto',id)
   this.notify(text('queueSentToast'))
   return true
  }catch(error){
   this.notify(text('queueRecoveryFailed'))
   return false
  }finally{this.queueSending.delete(id)}
 }
 private flushQueued(){
  const queued=this.state.queuedTurns??[]
  for(const item of queued){
   if(item.paused||this.queueSending.has(item.id))continue
   const latest=latestTask(this.state.tasks.filter(task=>conversationScope(this.state,task.id)===item.scope))
   if(!latest||['queued','running'].includes(latest.status))continue
   this.queueSending.add(item.id)
   void this.followup(latest.id,item.prompt,item.attachments,item.connectorIds,item.botId,item.references??[],item.mode??'auto',item.id).catch(()=>{
    this.update(s=>{for(const pending of s.queuedTurns??[])if(pending.scope===item.scope)pending.paused=true},text('queueRecoveryFailed'))
   }).finally(()=>{this.queueSending.delete(item.id)})
   return
  }
 }

 async submitIntent(scope:string,intent:Extract<ConversationIntent,{kind:'submit'}>):Promise<string>{
  resolveReferences(this.state,scope,[intent.reference])
  return this.develop(scope,intent.command,intent.reference.artifactId)
 }

 async develop(id:string,command:DevelopmentCommand,artifactId?:string):Promise<string>{
  const task=this.state.tasks.find(t=>t.id===id)
  if(!task)throw new Error(text('missing'))
  if(['queued','running'].includes(task.status))throw new Error(text('taskBusy'))
  const artifact=developmentArtifact(this.state,task)
  const source=developmentTask(this.state,task)
  if(artifactId&&artifact?.id!==artifactId)throw new Error(text('referenceExpired'))
  const current=source?.development
  if(!current)throw new Error(text('missing'))
  const development=nextDevelopment(current,command)
  const prompt=developmentPrompt(current,command)
  const prior=this.state.tasks.find(t=>t.parentTaskId===id&&t.development&&t.prompt===prompt)
  if(prior)return prior.id
  if(artifact?(!isCurrentArtifact(this.state,artifact)||!!developmentDecisionTask(this.state,artifact)):!source||!['failed','cancelled'].includes(source.status))throw new Error(text('devDecisionExpired'))
  return this.create(prompt,task.botId,task.machineId,false,{conversationId:task.conversationId,parentTaskId:id,previousArtifactId:artifact?.id,development,feedbackIds:this.continuationFeedback(source)})
 }
 private continuationFeedback(task:Task|undefined):string[]|undefined {
  if(!task||!['failed','cancelled'].includes(task.status))return undefined
  return task.feedbackIds?.filter(id=>this.state.feedback.some(f=>f.id===id&&f.status!=='resolved'))
 }
 async addAppConnection(input:ConnectorInput):Promise<string>{
  const validated=validateConnectorInput(input);let id=''
  this.update(s=>{
   const definition=connectorDefinitions.find(d=>d.id===validated.definitionId)!
   const prior=s.appConnections.find(c=>c.definitionId===validated.definitionId&&c.endpoint===validated.endpoint)
   id=prior?.id??this.id('connector')
   if(prior){prior.status='connected';delete prior.lastError}else s.appConnections.push({id,definitionId:validated.definitionId,name:validated.name??definition.name,status:'connected',...(validated.endpoint?{endpoint:validated.endpoint}:{})})
  },text('connectorConnected'));return id
 }
 async connectorFailure(id:string){this.update(s=>{const connection=s.appConnections.find(item=>item.id===id);if(!connection)throw new Error(text('missing'));connection.status='error';connection.lastError=text('connectorFailureDemo')},text('connectorFailureDemo'))}
 async reconnectAppConnection(id:string){this.update(s=>{const connection=s.appConnections.find(item=>item.id===id);if(!connection)throw new Error(text('missing'));connection.status='connected';delete connection.lastError},text('connectorRecovered'))}
 async removeAppConnection(id:string){this.update(s=>{s.appConnections=s.appConnections.filter(c=>c.id!==id)},text('toastSaved'))}
 async configureBot(id:string,input:BotConfiguration){
  this.update(s=>{const config=validateBotConfiguration(input,s,id);const bot=s.bots.find(item=>item.id===id)!;Object.assign(bot,config)},text('toastSaved'))
 }
 async bot(id:string){this.update(s=>{const item=s.bots.find(b=>b.id===id);if(item)item.enabled=!item.enabled},text('toastSaved'))}
 async machine(id:string){this.update(s=>{const item=s.machines.find(m=>m.id===id);if(item){item.connected=!item.connected;item.connectionError=false}},text('toastConnected'))}
 async addConnection(input:ConnectionInput):Promise<string>{
  const name=input.name.trim(),host=input.host.trim().toLowerCase(),path=input.path.trim()
  if(!name||name.length>60||!host||host.length>120||! /^[a-z0-9][a-z0-9.:-]*$/.test(host)||!path.startsWith('/')||path.length>300||path.split('/').includes('..')||!engines.includes(input.provider))throw new Error(text('connectionInvalid'))
  let id=''
  this.update(s=>{
   const prior=s.machines.find(m=>m.host===host&&m.path===path)
   id=prior?.id??this.id('machine')
   if(prior){prior.connected=true;prior.connectionError=false}
   if(!prior)s.machines.push({id,name,host,path,link:'remote',system:'Linux · 演示环境',location:text('remoteLink'),connected:true,connectionError:false,control:'idle',cpu:0,memory:'—'})
   if(!s.runtimes.some(r=>r.machineId===id&&r.provider===input.provider))s.runtimes.push({id:this.id('runtime'),machineId:id,provider:input.provider,version:'演示环境',state:'ready'})
  },text('connectionAdded'));return id
 }
 async prepareRuntime(id:string){this.update(s=>{const runtime=s.runtimes.find(r=>r.id===id);if(!runtime)throw new Error(text('missing'));if(!s.machines.find(m=>m.id===runtime.machineId)?.connected)throw new Error(text('runtimeOffline'));runtime.state='ready';runtime.version='演示环境'},text('runtimePrepared'))}
 async connectionFailure(id:string){this.update(s=>{const item=s.machines.find(m=>m.id===id);if(!item)throw new Error(text('missing'));item.connected=false;item.connectionError=true},text('connectionFailureHint'))}
 async control(id:string,action:'request'|'take'|'release'){
  this.update(s=>{const item=s.machines.find(m=>m.id===id);if(!item)throw new Error(text('missing'))
   if(!item.connected)throw new Error(text('unavailable'))
   if(action==='request'){item.control='requested';for(const task of s.tasks)if(task.machineId===id&&['queued','running'].includes(task.status)&&task.pausedAt===undefined){task.pausedAt=this.now();task.events??=[];task.events.push({status:'waitingControl',at:this.now()})}}
   else if(action==='release'){item.control='idle';for(const task of s.tasks)if(task.machineId===id&&task.pausedAt!==undefined){if(task.executionStartedAt!==undefined)task.executionStartedAt+=this.now()-task.pausedAt;else if(!waitingForAnswer(task))task.started+=this.now()-task.pausedAt;delete task.pausedAt;task.events??=[];task.events.push({status:task.status,at:this.now()})}}
   else {if(item.control!=='requested'&&s.tasks.some(t=>t.machineId===id&&['queued','running'].includes(t.status)))throw new Error(text('controlBusy'));item.control='human'}
  },text('toastSaved'))
 }
 async feedback(artifactId:string,target:FeedbackTarget,content:string,anchor?:DevelopmentAnchor){
  if(anchor!==undefined&&!isDevelopmentAnchor(anchor))throw new Error(text('invalid'))
  const cleaned=content.trim();if(!feedbackTargets.includes(target)||!cleaned||cleaned.length>2000)throw new Error(text('invalid'))
  this.update(s=>{const artifact=s.artifacts.find(a=>a.id===artifactId);const task=s.tasks.find(t=>t.id===artifact?.taskId)
   if(!artifact||artifact.approved||!isCurrentArtifact(s,artifact))throw new Error(text('reviewReadonly'))
   if(anchor&&!artifact.development)throw new Error(text('invalid'))
   if(s.feedback.some(f=>f.artifactId===artifactId&&f.revisionTaskId))throw new Error(text('taskBusy'))
   if(s.feedback.some(f=>f.artifactId===artifactId&&f.target===target&&f.anchor?.element===anchor?.element&&f.content===cleaned&&f.status==='open'))return
   s.feedback.push({id:this.id('feedback'),artifactId,target,...(anchor?{anchor}:{}),content:cleaned,status:'open',created:this.now()})
  },text('taskFeedbackSaved'))
 }
 async revise(artifactId:string,botId:string,contextTaskId?:string):Promise<string>{
  let id=''
  this.update(s=>{const artifact=s.artifacts.find(a=>a.id===artifactId);if(!artifact)throw new Error(text('noArtifact'))
   const allComments=s.feedback.filter(f=>f.artifactId===artifactId)
   const comments=allComments.filter(f=>f.status!=='resolved')
   const prior=allComments.find(f=>f.revisionTaskId);if(prior?.revisionTaskId){id=prior.revisionTaskId;return}
   const task=s.tasks.find(t=>t.id===artifact.taskId)
   if(!task||!isCurrentArtifact(s,artifact)||artifact.approved)throw new Error(text('reviewReadonly'))
   const context=contextTaskId?s.tasks.find(t=>t.id===contextTaskId):task
   if(!context||contextTaskId&&developmentArtifact(s,context)?.id!==artifact.id)throw new Error(text('reviewReadonly'))
   if(['queued','running'].includes(context.status))throw new Error(text('taskBusy'))
   if(!comments.length)throw new Error(text('feedbackRequired'))
   const blocked=executionBlock(s,botId,task.machineId);if(blocked)throw new Error(text(blocked))
   id=this.id('task');const prompt=text('revisionPrompt')+'\n'+comments.map(f=>(f.anchor?anchorLabel(f.anchor):text(f.target))+': '+f.content).join('\n')
   s.tasks.unshift({conversationId:task.conversationId,output:artifact.kind??(artifact.development||artifact.presentation?'website':'document'),reviewRequired:artifact.reviewRequired===true,id,title:artifact.title+' · '+text('revisionLabel'),prompt,botId,machineId:task.machineId,runtimeId:runtimeFor(s,botId,task.machineId)!.id,status:'queued',started:this.now(),step:0,attempt:1,failFirst:false,parentTaskId:context.id,previousArtifactId:artifactId,feedbackIds:comments.map(f=>f.id),...(artifact.development?{development:revisedDevelopment(artifact.development,comments)}:{})})
   const work=s.conversationWork.find(w=>w.rootTaskId===conversationScope(s,task.id));if(artifact.development&&work){if(work.goal)work.goal.status='active';work.todos=developmentTodos(artifact.development.stage,false)}
   for(const comment of comments){comment.status='submitted';comment.revisionTaskId=id}
   s.messages.push({id:this.id('message'),author:text('member'),content:prompt,created:this.now(),taskId:id})
  },text('reviewSubmitted'));return id
 }

 async deploy(id:string){this.update(s=>{const resource=s.resources.find(r=>r.id===id);if(resource&&resource.status!=='preparing'){resource.status='preparing';resource.acceptedAt=this.now()}},text('toastDeploy'))}
 async message(content:string,taskId?:string){if(!content.trim()||content.length>2000)throw new Error(text('invalid'));this.update(s=>s.messages.push({id:this.id('message'),author:text('member'),content:content.trim(),created:this.now(),taskId}),text('toastSent'))}
 async share(id:string):Promise<string>{
  let shareId=''
  this.update(s=>{const artifact=s.artifacts.find(a=>a.id===id);if(!artifact)throw new Error(text('noArtifact'));const prior=s.shares.find(g=>g.artifact.id===id&&!g.revoked);if(prior){shareId=prior.id;return}
   shareId=this.id('share');s.shares.push({id:shareId,artifact:{...artifact},revoked:false,created:this.now(),views:0})
  },text('toastShare'));return shareId
 }
 async openShare(id:string){this.update(s=>{const share=s.shares.find(item=>item.id===id);if(!share||share.revoked)return;share.views=(share.views??0)+1;share.lastOpenedAt=this.now()})}
 async revoke(id:string){this.update(s=>{const share=s.shares.find(g=>g.id===id);if(share)share.revoked=true},text('toastRevoked'))}
 async theme(theme:'light'|'dark'){this.update(s=>{s.theme=theme},text('toastSaved'))}
 async reset(empty=false){const next=seed();if(empty){next.conversations=[];next.tasks=[];next.conversationWork=[];next.artifacts=[];next.messages=[];next.shares=[];next.feedback=[]}else if(this.historyExamples)appendShowcaseHistory(next,this.now());next.showcaseInitialized=true;next.showcaseCatalogVersion=SHOWCASE_CATALOG_VERSION;this.storage.setItem(STORAGE_KEY,JSON.stringify(next));this.state=next;this.emit()}
 advance(){
  if(this.disposed)return
  const latest=this.read()??this.state
  const taskChanges=latest.tasks.some(t=>['queued','running'].includes(t.status)&&t.pausedAt===undefined&&!waitingForAnswer(t)&&(Math.min(4,Math.floor((this.now()-(t.executionStartedAt??t.started))/2000))!==t.step||t.answer!==streamedAnswer(latest,t,this.now())))
  const resources=latest.resources.some(r=>r.status==='preparing'&&this.now()-(r.acceptedAt??0)>=4000)
  if(!taskChanges&&!resources){this.flushQueued();return}
  this.update(s=>{
   for(const task of s.tasks){
    if(!['queued','running'].includes(task.status)||task.pausedAt!==undefined||waitingForAnswer(task))continue
    task.answer=streamedAnswer(s,task,this.now())
    task.step=Math.max(0,Math.min(4,Math.floor((this.now()-(task.executionStartedAt??task.started))/2000)))
    const nextStatus=task.step===0?'queued':'running'
    if(task.status!==nextStatus){task.status=nextStatus;task.events??=[];task.events.push({status:nextStatus,at:this.now()})}
    if(task.failFirst&&task.attempt===1&&task.step>=2){task.status='failed';task.events??=[];task.events.push({status:'failed',at:this.now()});task.workTrace=mockWorkTrace(task);continue}
    if(task.step===4){
     task.status='succeeded'
     task.answerDeliveryKind='result'
     task.workTrace=mockWorkTrace(task)
     task.events??=[];task.events.push({status:'succeeded',at:this.now()})
     const work=s.conversationWork.find(item=>item.rootTaskId===conversationScope(s,task.id)),chatOnly=task.chatOnly??(!task.artifactId&&!task.output&&!task.development)
     if(work&&(!chatOnly||(!discussionRequest(task.prompt)&&draftWork(task.prompt)))){if(task.development){work.todos=developmentTodos(task.development.stage,true);if(work.goal)work.goal.status=task.development.stage==='build'?'complete':'active'}else{if(work.goal)work.goal.status='complete';for(const todo of work.todos)todo.status='done'}}
     if(chatOnly){
      if(task.attachments?.length&&!task.answerContents){
       const prefix=task.id+'·'+task.attempt
       task.answerContents={schema:1,blocks:[
        {id:prefix+'·intro',type:'text',value:'已收到你提供的材料。先说明整理方式，再按输入顺序列出附件，最后给出结论。'},
        {id:prefix+'·tag',type:'tag',value:'本地示例 · 附件顺序保留'},
        ...task.attachments.map((file,index)=>({id:prefix+'·file·'+index,type:'attachment' as const,attachment:{...file}})),
        {id:prefix+'·outro',type:'text',value:'以上整理基于当前本地演示与附件元数据；未调用真实模型或远端服务。'+mockReferenceContext(task)}
       ]}
      }
      continue
     }
     const id='artifact-'+task.id+'-'+task.attempt;task.artifactId=id
     if(!s.artifacts.some(a=>a.id===id)){
      const previous=s.artifacts.find(a=>a.id===task.previousArtifactId)
      const comments=s.feedback.filter(f=>task.feedbackIds?.includes(f.id))
      s.artifacts.unshift({...(task.references?.length?{references:task.references}:{}),kind:task.output??(task.development?'website':'document'),reviewRequired:task.reviewRequired===true,id,taskId:task.id,title:previous?.title??task.development?.name??task.title,version:previous?previous.version+task.attempt:task.attempt,approved:false,content:task.prompt+'\n\n'+text('resultText'),created:this.now(),previousArtifactId:previous?.id,...(task.development?{development:task.development}:{}),
       presentation:previous?.presentation?{headline:comments.some(f=>f.target==='hero')?text('revisedHeadline'):previous.presentation?.headline??previous.title,action:comments.some(f=>f.target==='action')?text('revisedAction'):previous.presentation?.action??text('previewAction'),summary:comments.some(f=>f.target==='layout'||f.target==='code')?text('revisedSummary'):previous.presentation?.summary??text('previewSub')}:undefined})
      for(const comment of comments)comment.status='resolved'
     }
     task.answer=mockAnswer(s,task)
    }
    else task.workTrace=mockWorkTrace(task)
   }
   for(const resource of s.resources)if(resource.status==='preparing'&&this.now()-(resource.acceptedAt??0)>=4000)resource.status='ready'
  })
  this.flushQueued()
 }
 dispose(){this.disposed=true;if(this.interval)clearInterval(this.interval);if(this.onStorage&&typeof window!=='undefined')window.removeEventListener('storage',this.onStorage);this.listeners.clear()}
}

