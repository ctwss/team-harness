import {activeQuestion,waitingForAnswer,validateQuestion,questionResponse} from './conversation/question'
import {validConnectorInspection,type ConnectorInspectionEvent} from './conversation/connector-inspection'
import {validResourceAccess,type ResourceAccessEvent} from './conversation/resource-access'
import {validMediaGeneration,type MediaGenerationEvent} from './conversation/media-generation'
import {applyImageGenerationCommand,validImageGeneration,type ImageGenerationEvent} from './conversation/image-generation'
import {createCanvasVideoSimulation} from './conversation/canvas-video-generation'
import {integrationResultId,validIntegrationRead,type IntegrationReadOutput} from './conversation/integration-read'
import {applyEmailDraftCommand,validEmailDraftEvent,type EmailDraftEvent} from './conversation/email-drafts'
import {applyCalendarCommand,validCalendarCardEvent,validCalendarSearchEvent,type CalendarCardEvent,type CalendarSearchEvent} from './conversation/calendar-cards'
import {validMemoryUpdate} from './conversation/memory-update'
import {validCreditNotice,type CreditNotice} from './conversation/credit-notice'
import {validSlidesOutput,type SlidesOutput} from './conversation/slides'
import {applySlideEdit} from './conversation/slide-edit'
import {validGameTemplate,type GameTemplateReference} from './conversation/game-template'
import {validMessageInlineContents,type MessageInlineContents} from './conversation/message-inline'
import {validUserTaskReferences,type UserTaskReference} from './conversation/task-references'
import {appendInlinePrompt,materializeCanvasMarks,validCanvasDraftMarks,type CanvasDraftMark} from './conversation/canvas-mark'
import {validExecutionTargetRequest,type ExecutionTargetRequest} from './conversation/execution-target'
import {validVideoSettings,type VideoSettings} from './conversation/video-settings'
import {validProjectInstructionHistories,restoreInstructionVersion,type ProjectInstructionHistory} from './conversation/project-instructions'
import {saveProjectFileCopy,validProjectFileCopies,type ProjectFileCopy} from './conversation/project-files'
import {applyFileShareCommand,validFileShares,type FileShareCommand,type FileShareRecord} from './conversation/file-share'
import {toggleFileFavorite,validFileFavorites,type FileFavoriteRecord} from './conversation/file-favorite'
import {applyFileHistoryCommand,validFileHistories,type FileHistoryCommand,type FileHistoryRecord} from './conversation/file-history'
import {validFileBriefs,type FileBriefRecord} from './conversation/file-brief'
import type {AttachmentSelection} from './conversation/attachment-reader'
import {validForkWorkspace,type ForkWorkspace} from './conversation/fork-workspace'
import {applyPlanCommand,validPlanOutput,type PlanOutput} from './conversation/plan-card'
import {applyScheduleCommand,validScheduleOutput,type ScheduleOutput} from './conversation/scheduled-task'
import {validAutomationTrigger,type AutomationTriggerOutput} from './conversation/automation-trigger'
import {applyPaymentCommand,paymentVisible,validPaymentRequest} from './conversation/payment-request'
import {applyFeaturePlanCommand,validFeaturePlan,type FeaturePlanEvent} from './conversation/feature-plan'
import {applyWorkflowCommand,validWorkflowConfirmation,validWorkflowDelivery,workflowConfirmationPlacement} from './conversation/workflow'
import {applyInteractionCommand,interactionVisible,validInteractionRequest} from './conversation/interaction-request'
import {applyServiceNoticeCommand,serviceNoticeActionable,validServiceNotice} from './conversation/service-notice'
import {applyClientAuthorizationCommand,canRecoverAuthorization,validClientAuthorization} from './conversation/client-authorization'
import {applyMeetingRecordCommand,validMeetingRecord} from './conversation/meeting-record'
import {applyShopifyDeleteCommand,validShopifyDelete,type ShopifyDeleteEvent} from './conversation/shopify-delete'
import {applyVideoRequestCommand,validVideoRequest,videoRequestVisible} from './conversation/video-approval'
import {applySessionEventCommand,validSessionEvent} from './conversation/session-events'
import {applyConfigSuggestionCommand,submitConfigSuggestionReference,validConfigSuggestion} from './conversation/config-suggestion'
import {applyBrowserChoiceCommand,validBrowserChoice,type BrowserChoiceEvent} from './conversation/browser-choice'
import {validAddonOutput,type AddonOutput} from './conversation/addon-card'
import {applyQualityAdviceCommand,validQualityAdvice,type QualityAdviceEvent} from './conversation/quality-advice'
import {applyBrowserSuggestionCommand,validBrowserSuggestion} from './conversation/browser-suggestion'
import {validSocialSearch,type SocialSearchEvent} from './conversation/social-search'
import {applySocialPostCommand,validSocialPost,type SocialPostEvent} from './conversation/social-post'
import {applyMarketingCommand,marketingActionable,validMarketing,type MarketingEvent} from './conversation/marketing'
import {applyMarketingModeCommand,marketingModeVisible,validMarketingMode} from './conversation/marketing-mode'
import {validProjectCodeWorkspace,type ProjectCodeWorkspace} from './conversation/project-code'
import {validProjectCard,type ProjectCardData} from './conversation/project-card'
import {validLocalImageData} from './local-image'
import {applyProjectIntegrationCommand,validProjectIntegration,type ProjectIntegrationEvent} from './conversation/project-integration'
import {applyProjectDeliveryCommand,validLocalProjects,validProjectDeliveries,type LocalProject,type ProjectDeliveryCommand,type ProjectDelivery} from './conversation/project-delivery'
import {applyWideResearchCommand,validWideResearch,type WideResearchEvent} from './conversation/wide-research'
import {validToolPresentation,type ToolPresentation} from './conversation/tool-presentation'
import {validResponseFeedback,type ResponseFeedback,type ResponseReaction} from './conversation/response-feedback'
import {applySurveyCommand,surveyActionable,validResponseSurvey,type ResponseSurvey,type SurveyCommand} from './conversation/response-survey'
import type {WorkCardAction} from './conversation/work-card-action'
import {mockQuestion} from './mock/question'
import {resolveBranch,validBranch,type BranchContext} from './conversation/branch'
import {archiveAttempt,taskAtAttempt,validAttemptHistory,type TaskAttempt} from './conversation/attempts'
import {validSearchSources} from './conversation/search-sources'
import {applyAnswerLinkCommand,validAnswerLink,type AnswerLink} from './conversation/answer-link'
import {answerBlockText} from './conversation/answer-text'
import {applyAnswerSkillCommand,validAnswerSkill,type AnswerSkill} from './conversation/answer-skill'
import {validateBotConfiguration,type BotConfiguration} from './capabilities'
import {seed} from './seed'
export {seed} from './seed'
import {referencePrompt,validReferences,resolveReferences,cloneReference,isArtifactReference,type ContextReference,type ConversationIntent} from './conversation/context'
import {conversationScope,conversationScopes,conversationTask,conversationInfo,recoverySuccessor,resolveRecipient,draftDelegations,latestTask,type Conversation,type Author,type Delegation} from './collaboration'
import {validateConnectorInput,validAppConnections,validConnectorUses,enabledConnections,connectorDefinitions,type AppConnection,type ConnectorInput,type ConnectorUse} from './connectors'
import {validateAttachments,validateReadyAttachments,type ChatAttachment} from './attachments'
import {mockAnswer,mockReferenceContext,streamedAnswer} from './mock/replies'
import {plainSummary} from './turn-navigation'
import {syncMockContent} from './mock/work-trace'
import {FOCUS_LISTS_STORAGE_KEY} from './artifacts/focus-list'
import {EXPENSE_DEMOS_STORAGE_KEY} from './artifacts/expense-demo'
import {isWorkEvent,updateContentEvent,type ContentStream} from './conversation/content-stream'
import {jobGroupCanStop,jobIsActive} from './conversation/job-status'
import {conversationTasks} from './conversation/queries'
import {isCurrentArtifact,developmentDecisionTask} from './artifacts/queries'
import { text, type Word } from './i18n'
import {expenseReference,showcaseReferences} from './showcase-catalog'
import {appendExamples} from './showcases/assemble'
import {showcaseBodies} from './showcases'
import {advanceExpenseReplay,expenseReplayFor,expenseReplayNeedsTick,expenseReplayTurn,validExpenseReplay,type ExpenseReplay} from './mock/expense-replay'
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
export type MessageFeature='website'|'mobile-app'
export interface QueuedTurn {id:string;scope:string;parentTaskId:string;prompt:string;draft?:string;canvasMarks?:CanvasDraftMark[];inlineContents?:MessageInlineContents;botId:string;machineId:string;attachments:ChatAttachment[];connectorIds?:string[];references?:ContextReference[];mode?:ConversationMode;created:number;paused?:boolean}
function marksBelongToScope(marks:CanvasDraftMark[]|undefined,scope:string|undefined):boolean{
 if(!marks?.length)return true
 if(!scope||!validCanvasDraftMarks(marks))return false
 return marks.every(mark=>{try{const parts:unknown=JSON.parse(mark.canvasScope);return Array.isArray(parts)&&parts[0]===scope}catch{return false}})
}
function validQueuedMarks(item:QueuedTurn):boolean{
 if(item.canvasMarks===undefined&&item.inlineContents===undefined)return true
 if(!item.canvasMarks?.length||!item.draft||!marksBelongToScope(item.canvasMarks,item.scope)||!validMessageInlineContents(item.inlineContents,item.prompt))return false
 try{const raw=materializeCanvasMarks(item.draft,item.canvasMarks),expanded=referencePrompt(raw.prompt,item.references??[]);return expanded===item.prompt&&JSON.stringify(appendInlinePrompt(raw.inlineContents,raw.prompt,expanded))===JSON.stringify(item.inlineContents)}catch{return false}
}
export interface ProjectMilestone {title:string;summary:string;plan?:NonNullable<ConversationWork['plan']>}
export type AnswerBlock = {id:string;type:'text'|'tag';value:string}|{id:string;type:'attachment';attachment:ChatAttachment;presentation?:'document'}|{id:string;type:'link';link:AnswerLink}|{id:string;type:'skill';skill:AnswerSkill}
export interface AnswerContents {schema:1;blocks:AnswerBlock[]}
/** One answer per task attempt; its identity is the task ID and attempt number. */
export interface TaskAnswer {text:string;deliveryKind?:AnswerDeliveryKind;contents?:AnswerContents}
export function answerContentsText(contents:AnswerContents):string {return contents.blocks.map(answerBlockText).join('\n\n')}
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
  else if(item.type==='attachment'){if(!item.attachment||item.presentation!==undefined&&item.presentation!=='document'||item.presentation==='document'&&(!item.attachment.excerpt||item.attachment.type!=='text/markdown'))throw new Error(text('schemaError'));validateReadyAttachments([item.attachment])}
  else if(item.type==='link'){if(!validAnswerLink(item.link))throw new Error(text('schemaError'))}
  else if(item.type==='skill'){if(!validAnswerSkill(item.skill))throw new Error(text('schemaError'))}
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
export type ToolOutput={kind:'file';operation:'read'|'write';content:string;before?:string;path?:string;presentation?:'markdown-write'}|{kind:'terminal';command:string;output:string}|{kind:'browser';title:string;summary:string;url?:string;query?:string;results?:{title:string;url:string;summary:string}[]}|{kind:'team';summary:string}|IntegrationReadOutput|SlidesOutput|PlanOutput|ScheduleOutput|AutomationTriggerOutput|AddonOutput
export type JobStatus='pending'|'queued'|'running'|'paused'|'succeeded'|'failed'|'stopped'
export type RecordedTraceDetail={kind:'terminal';command:string;output:string;prompt:string;endPrompt:string}|{kind:'file';path:string;content:string;workspace?:ProjectCodeWorkspace;workspaceVersion?:number}|{kind:'search';query:string;results:{title:string;url:string;summary:string}[]}
export interface RecordedTraceAction {title:string;icon:'terminal'|'browser'|'search'|'file'|'diagnostics';file?:{name:string;added:number};detail?:RecordedTraceDetail}
export interface SkillTrace {name:string;duplicateName?:boolean;owner?:'user'|'team'|'official'|'project'}
export type ChatTraceItem={id:string;type:'chat';text:string;creditNotice?:CreditNotice}
export type StatusTraceItem={id:string;type:'status-update';severity:'info'|'warning'|'error';description:string}
export type ToolTraceItem={id:string;type:'tool';tool:'terminal'|'file'|'browser'|'team'|'integration'|'slides'|'plan'|'schedule'|'automation'|'addon';title:string;status:'running'|'succeeded'|'failed';skill?:SkillTrace;presentation?:ToolPresentation;summaryOnly?:true;observedActions?:RecordedTraceAction[];output?:ToolOutput;resources?:{attachmentIds?:string[];artifactIds?:string[]}}
export type JobActivityEvent=ChatTraceItem|StatusTraceItem|ToolTraceItem
export type JobTraceItem={id:string;type:'job';jobId:string;kind:'agent'|'exec'|'workflow';title:string;agent:string;status:JobStatus;detail:string;stopAllowed?:boolean;steps?:string[];activity?:JobActivityEvent[];durationSeconds?:number;error?:string;completionMarkdown?:string;resultSchema?:string;resultPreview?:string;resultPreviewTruncated?:boolean}
export type JobGroupTraceItem={id:string;type:'job-group';title:string;jobs:JobTraceItem[];parentStatus?:JobStatus;pageSize?:number;loadState?:'loading'|'error';identity?:{parentJobId:string;groupKey:string};stopAllowed?:boolean}
export type WorkTraceItem = JobActivityEvent|{id:string;type:'card';kind:'project'|'blueprint';title:string;summary:string;action?:string;items?:string[];project?:ProjectCardData}|FeaturePlanEvent|ProjectIntegrationEvent|ShopifyDeleteEvent|BrowserChoiceEvent|QualityAdviceEvent|SocialSearchEvent|SocialPostEvent|MarketingEvent|WideResearchEvent|JobTraceItem|JobGroupTraceItem|ConnectorInspectionEvent|ResourceAccessEvent|MediaGenerationEvent|ImageGenerationEvent|EmailDraftEvent|CalendarCardEvent|CalendarSearchEvent|{id:string;type:'job-summary';jobId:string;agent:string;content:string}
export interface WorkTraceGroup {id:string;title:string;items:WorkTraceItem[]}
export interface WorkTrace {schema:1;groups:WorkTraceGroup[]}
function validateWorkTrace(value:unknown):void {
 if(!value||typeof value!=='object')throw new Error(text('schemaError'))
 const trace=value as Partial<WorkTrace>,groups=trace.groups
 if(trace.schema!==1||!Array.isArray(groups))throw new Error(text('schemaError'))
 const groupIds=new Set<string>(),itemIds=new Set<string>(),observedIds=new Set<string>(),generations=new Set<string>()
 const bounded=(value:unknown,max:number)=>typeof value==='string'&&value.length>0&&value.length<=max
 const validJobActivity=(value:unknown)=>{if(!Array.isArray(value)||value.length>500||value.some(item=>!item||!['chat','status-update','tool'].includes(item.type)))return false;try{validateWorkTrace({schema:1,groups:[{id:'child-activity',title:'child',items:value}]});return true}catch{return false}}
 const validJob=(item:JobTraceItem)=>bounded(item.jobId,200)&&bounded(item.agent,200)&&['agent','exec','workflow'].includes(item.kind)&&bounded(item.title,200)&&['pending','queued','running','paused','succeeded','failed','stopped'].includes(item.status)&&bounded(item.detail,2000)&&(item.stopAllowed===undefined||typeof item.stopAllowed==='boolean')&&(item.steps===undefined||Array.isArray(item.steps)&&item.steps.length<=50&&item.steps.every(step=>bounded(step,2000)))&&(item.activity===undefined||item.steps===undefined&&validJobActivity(item.activity))&&(item.durationSeconds===undefined||Number.isInteger(item.durationSeconds)&&item.durationSeconds>=0&&item.durationSeconds<=604800)&&(item.error===undefined||typeof item.error==='string'&&item.error.length<=20000)&&(item.completionMarkdown===undefined||typeof item.completionMarkdown==='string'&&item.completionMarkdown.length<=20000)&&(item.resultSchema===undefined||typeof item.resultSchema==='string'&&item.resultSchema.length<=10000)&&(item.resultPreview===undefined||typeof item.resultPreview==='string'&&item.resultPreview.length<=20000)&&(item.resultPreviewTruncated===undefined||typeof item.resultPreviewTruncated==='boolean')
 for(const group of groups){
  if(!group||typeof group!=='object'||typeof group.id!=='string'||!group.id||groupIds.has(group.id)||typeof group.title!=='string'||!Array.isArray(group.items))throw new Error(text('schemaError'))
  groupIds.add(group.id)
  for(const item of group.items){
   if(!item||typeof item!=='object'||typeof item.id!=='string'||!item.id||itemIds.has(item.id))throw new Error(text('schemaError'))
   itemIds.add(item.id)
   if(item.type==='chat'){if(typeof item.text!=='string'||item.creditNotice!==undefined&&!validCreditNotice(item.creditNotice))throw new Error(text('schemaError'))}
   else if(item.type==='status-update'){if(!['info','warning','error'].includes(item.severity)||typeof item.description!=='string'||!item.description.trim()||item.description.length>4000)throw new Error(text('schemaError'))}
   else if(item.type==='connector-inspection'){if(!validConnectorInspection(item))throw new Error(text('schemaError'))}
   else if(item.type==='resource-access'){if(!validResourceAccess(item))throw new Error(text('schemaError'))}
   else if(item.type==='media-generation'){const key=JSON.stringify([item.mediaType,item.generationId]);if(!validMediaGeneration(item)||generations.has(key))throw new Error(text('schemaError'));generations.add(key)}
   else if(item.type==='image-generation'){if(!validImageGeneration(item))throw new Error(text('schemaError'))}
   else if(item.type==='email-drafts'){if(!validEmailDraftEvent(item))throw new Error(text('schemaError'))}
   else if(item.type==='calendar-cards'){if(!validCalendarCardEvent(item))throw new Error(text('schemaError'))}
   else if(item.type==='calendar-search'){if(!validCalendarSearchEvent(item))throw new Error(text('schemaError'))}
   else if(item.type==='feature-plan'){if(!validFeaturePlan(item))throw new Error(text('schemaError'))}
   else if(item.type==='project-integration'){if(!validProjectIntegration(item))throw new Error(text('schemaError'))}
   else if(item.type==='wide-research'){if(!validWideResearch(item))throw new Error(text('schemaError'))}
   else if(item.type==='shopify-delete'){if(!validShopifyDelete(item))throw new Error(text('schemaError'))}
   else if(item.type==='browser-choice'){if(!validBrowserChoice(item))throw new Error(text('schemaError'))}
   else if(item.type==='quality-advice'){if(!validQualityAdvice(item))throw new Error(text('schemaError'))}
   else if(item.type==='social-search'){if(!validSocialSearch(item))throw new Error(text('schemaError'))}
   else if(item.type==='social-post'){if(!validSocialPost(item))throw new Error(text('schemaError'))}
   else if(item.type==='marketing'){if(!validMarketing(item))throw new Error(text('schemaError'))}
   else if(item.type==='card'){if(!['project','blueprint'].includes(item.kind)||typeof item.title!=='string'||!item.title||item.title.length>200||typeof item.summary!=='string'||item.summary.length>2000||item.action!==undefined&&(item.kind!=='project'||typeof item.action!=='string'||!item.action.trim()||item.action.length>200)||item.items!==undefined&&(!Array.isArray(item.items)||item.items.length>30||item.items.some(value=>typeof value!=='string'||value.length>500))||item.project!==undefined&&(item.kind!=='project'||!validProjectCard(item.project)))throw new Error(text('schemaError'))}
   else if(item.type==='job-group'){
    if(!bounded(item.title,200)||!Array.isArray(item.jobs)||item.jobs.length>100||item.parentStatus!==undefined&&!['pending','queued','running','paused','succeeded','failed','stopped'].includes(item.parentStatus)||item.pageSize!==undefined&&(!Number.isInteger(item.pageSize)||item.pageSize<1||item.pageSize>50)||item.loadState!==undefined&&!['loading','error'].includes(item.loadState)||item.identity!==undefined&&(!item.identity||typeof item.identity!=='object'||!bounded(item.identity.parentJobId,200)||!bounded(item.identity.groupKey,200))||item.stopAllowed!==undefined&&typeof item.stopAllowed!=='boolean'||item.stopAllowed===true&&!item.identity)throw new Error(text('schemaError'))
    for(const job of item.jobs){if(!job||typeof job!=='object'||job.type!=='job'||typeof job.id!=='string'||!job.id||itemIds.has(job.id)||!validJob(job))throw new Error(text('schemaError'));itemIds.add(job.id)}
   }
   else if(item.type==='job'||item.type==='job-summary'){
    if(!bounded(item.jobId,200)||!bounded(item.agent,200))throw new Error(text('schemaError'))
    if(item.type==='job'&&!validJob(item))throw new Error(text('schemaError'))
    if(item.type==='job-summary'&&!bounded(item.content,32000))throw new Error(text('schemaError'))
   }
   else if(item.type==='tool'){
    if(!['terminal','file','browser','team','integration','slides','plan','schedule','automation','addon'].includes(item.tool)||typeof item.title!=='string'||!['running','succeeded','failed'].includes(item.status))throw new Error(text('schemaError'))
    if(item.presentation!==undefined&&!validToolPresentation(item.presentation))throw new Error(text('schemaError'))
    if(item.tool==='integration'&&(item.output?.kind!=='integration'||item.summaryOnly||item.resources!==undefined))throw new Error(text('schemaError'))
    if(item.tool==='automation'&&(item.output?.kind!=='automation'||item.summaryOnly||item.resources!==undefined))throw new Error(text('schemaError'))
    if(item.tool==='addon'&&(item.output?.kind!=='addon'||item.summaryOnly||item.resources!==undefined))throw new Error(text('schemaError'))
    if(item.skill!==undefined&&(!item.skill||typeof item.skill!=='object'||item.tool!=='file'||item.summaryOnly||!bounded(item.skill.name,200)||!item.skill.name.trim()||item.skill.duplicateName!==undefined&&typeof item.skill.duplicateName!=='boolean'||item.skill.owner!==undefined&&!['user','team','official','project'].includes(item.skill.owner)||item.output!==undefined&&(item.output.kind!=='file'||item.output.operation!=='read')))throw new Error(text('schemaError'))
    if(item.summaryOnly!==undefined&&(item.summaryOnly!==true||!item.title.trim()||item.title.length>500||item.output!==undefined||item.resources!==undefined))throw new Error(text('schemaError'))
    if(item.observedActions!==undefined&&(!item.summaryOnly||!Array.isArray(item.observedActions)||item.observedActions.length>50||item.observedActions.some(action=>!action||typeof action.title!=='string'||!action.title.trim()||action.title.length>500||!['terminal','browser','search','file','diagnostics'].includes(action.icon)||action.file!==undefined&&(!action.file||action.icon!=='file'||typeof action.file.name!=='string'||!action.file.name.trim()||action.file.name.length>200||!Number.isSafeInteger(action.file.added)||action.file.added<0))))throw new Error(text('schemaError'))
    for(const [index,action] of (item.observedActions??[]).entries())if(action.detail!==undefined){
     const d=action.detail,bounded=(value:unknown,max:number)=>typeof value==='string'&&value.length<=max
     const webUrl=(value:unknown)=>{if(typeof value!=='string'||value.length>2048)return false;try{const url=new URL(value);return ['http:','https:'].includes(url.protocol)&&!!url.hostname&&!url.username&&!url.password}catch{return false}}
     if(!d||typeof d!=='object'||d.kind==='terminal'&&(!bounded(d.command,32000)||!bounded(d.output,32000)||!bounded(d.prompt,500)||!bounded(d.endPrompt,500))||d.kind==='file'&&(!bounded(d.path,500)||!bounded(d.content,32000)||d.workspace!==undefined&&!validProjectCodeWorkspace(d.workspace)||d.workspaceVersion!==undefined&&(!d.workspace||!Number.isSafeInteger(d.workspaceVersion)||d.workspaceVersion<1))||d.kind==='search'&&(!bounded(d.query,2000)||!Array.isArray(d.results)||d.results.length>50||d.results.some(result=>!result||!bounded(result.title,1000)||!bounded(result.summary,2000)||!webUrl(result.url)))||!['terminal','file','search'].includes(d.kind))throw new Error(text('schemaError'))
     const id=recordedActionId(item.id,index);if(observedIds.has(id))throw new Error(text('schemaError'));observedIds.add(id)
    }
    if(item.output!==undefined){
     const output=item.output
     if(!output||typeof output!=='object'||output.kind!==item.tool)throw new Error(text('schemaError'))
     const bounded=(value:unknown)=>typeof value==='string'&&value.length<=32000
     if(output.kind==='file'&&(!['read','write'].includes(output.operation)||!bounded(output.content)||output.path!==undefined&&(typeof output.path!=='string'||output.path.length>2000))||output.kind==='terminal'&&(!bounded(output.command)||!bounded(output.output))||output.kind==='browser'&&(!bounded(output.title)||!bounded(output.summary))||output.kind==='team'&&!bounded(output.summary))throw new Error(text('schemaError'))
     const webUrl=(value:unknown)=>{if(typeof value!=='string'||value.length>2048)return false;try{const url=new URL(value);return ['http:','https:'].includes(url.protocol)&&!!url.hostname&&!url.username&&!url.password}catch{return false}}
     if(output.kind==='file'&&output.before!==undefined&&(output.operation!=='write'||!bounded(output.before)))throw new Error(text('schemaError'))
     if(output.kind==='file'&&output.presentation!==undefined&&(output.presentation!=='markdown-write'||output.operation!=='write'))throw new Error(text('schemaError'))
     if(output.kind==='browser'&&(output.url!==undefined&&!webUrl(output.url)||output.query!==undefined&&!bounded(output.query)||output.results!==undefined&&(!Array.isArray(output.results)||output.results.length>50||output.results.some(result=>!result||!bounded(result.title)||!webUrl(result.url)||!bounded(result.summary)))))throw new Error(text('schemaError'))
     if(output.kind==='integration'){if(!validIntegrationRead(output))throw new Error(text('schemaError'));for(const result of output.results){const id=integrationResultId(item.id,result.id);if(observedIds.has(id))throw new Error(text('schemaError'));observedIds.add(id)}}
     if(output.kind==='slides'&&!validSlidesOutput(output))throw new Error(text('schemaError'))
     if(output.kind==='plan'&&!validPlanOutput(output))throw new Error(text('schemaError'))
     if(output.kind==='schedule'&&!validScheduleOutput(output))throw new Error(text('schemaError'))
     if(output.kind==='automation'&&!validAutomationTrigger(output))throw new Error(text('schemaError'))
     if(output.kind==='addon'&&!validAddonOutput(output))throw new Error(text('schemaError'))
    }
    if(item.resources!==undefined){if(!item.resources||typeof item.resources!=='object')throw new Error(text('schemaError'));for(const ids of [item.resources.attachmentIds,item.resources.artifactIds])if(ids!==undefined&&(!Array.isArray(ids)||ids.length>128||ids.some(id=>typeof id!=='string'||!id||id.length>200)||new Set(ids).size!==ids.length))throw new Error(text('schemaError'))}
   }
   else throw new Error(text('schemaError'))
  }
 }
 if([...observedIds].some(id=>itemIds.has(id)))throw new Error(text('schemaError'))
}
/** A recorded child is identified within its immutable parent and attempt. */
export function recordedActionId(itemId:string,index:number):string{return itemId+':observed:'+index}
function validateContentStream(value:unknown):void {
 if(!value||typeof value!=='object')throw new Error(text('schemaError'))
 const stream=value as Partial<ContentStream>
 if(stream.schema!==1||!Array.isArray(stream.items))throw new Error(text('schemaError'))
 const ids=new Set<string>(),work:WorkTraceItem[]=[]
 let unanswered=0,answers=0,meetings=0
 for(const item of stream.items){
  if(!item||typeof item!=='object'||typeof item.id!=='string'||!item.id||ids.has(item.id))throw new Error(text('schemaError'))
  ids.add(item.id)
  if(isWorkEvent(item)){work.push(item);continue}
  if(item.type==='thought'){if(typeof item.text!=='string'||item.streaming!==undefined&&typeof item.streaming!=='boolean')throw new Error(text('schemaError'))}
  else if(item.type==='question'){validateQuestion(item.question);if(item.question.id!==item.id)throw new Error(text('schemaError'));if(!item.question.response)unanswered++}
  else if(item.type==='resource'){validateReadyAttachments([item.file]);if(item.preventAutoCollapse!==undefined&&typeof item.preventAutoCollapse!=='boolean')throw new Error(text('schemaError'))}
  else if(item.type==='artifact'){if(typeof item.artifactId!=='string'||!item.artifactId)throw new Error(text('schemaError'))}
  else if(item.type==='queue-cancelled'){}
  else if(item.type==='memory-update'){if(!validMemoryUpdate(item))throw new Error(text('schemaError'))}
  else if(item.type==='payment-request'){if(!validPaymentRequest(item))throw new Error(text('schemaError'))}
  else if(item.type==='workflow-confirmation'){if(!validWorkflowConfirmation(item))throw new Error(text('schemaError'))}
  else if(item.type==='workflow-delivery'){if(!validWorkflowDelivery(item))throw new Error(text('schemaError'))}
  else if(item.type==='interaction-request'){if(!validInteractionRequest(item))throw new Error(text('schemaError'))}
  else if(item.type==='service-notice'){if(!validServiceNotice(item))throw new Error(text('schemaError'))}
  else if(item.type==='client-authorization'){if(!validClientAuthorization(item))throw new Error(text('schemaError'))}
  else if(item.type==='meeting-record'){if(!validMeetingRecord(item))throw new Error(text('schemaError'));meetings++}
  else if(item.type==='video-offer'||item.type==='video-approval'){if(!validVideoRequest(item))throw new Error(text('schemaError'))}
  else if(item.type==='mcp-authorization'||item.type==='schedule-mode-notice'||item.type==='collaboration-invite'||item.type==='addon-notice'){if(!validSessionEvent(item))throw new Error(text('schemaError'))}
  else if(item.type==='config-suggestion'){if(!validConfigSuggestion(item))throw new Error(text('schemaError'))}
  else if(item.type==='browser-suggestion'){if(!validBrowserSuggestion(item))throw new Error(text('schemaError'))}
  else if(item.type==='marketing-mode'){if(!validMarketingMode(item))throw new Error(text('schemaError'))}
  else if(item.type==='data-level-changed'){if(typeof item.level!=='string'||!item.level.trim()||item.level.length>200||item.source!==undefined&&(typeof item.source!=='string'||item.source.length>200))throw new Error(text('schemaError'))}
  else if(item.type==='session-forked'){if(typeof item.sourceSessionId!=='string'||!item.sourceSessionId.trim()||item.sourceSessionId.length>200||item.title!==undefined&&(typeof item.title!=='string'||item.title.length>240))throw new Error(text('schemaError'))}
  else if(item.type==='new-task-suggestion'){if(typeof item.title!=='string'||!item.title.trim()||item.title.length>200||typeof item.prompt!=='string'||!item.prompt.trim()||item.prompt.length>2000||typeof item.reason!=='string'||item.reason.length>2000||item.decision!==undefined&&!['accepted','dismissed'].includes(item.decision))throw new Error(text('schemaError'))}
  else if(item.type==='answer'){if(item.isBuildWebsiteSuggestion!==undefined&&typeof item.isBuildWebsiteSuggestion!=='boolean'||item.readOnly!==undefined&&typeof item.readOnly!=='boolean'||item.searchSources!==undefined&&!validSearchSources(item.searchSources)||item.creditNotice!==undefined&&!validCreditNotice(item.creditNotice)||item.errorType!==undefined&&(typeof item.errorType!=='string'||!item.errorType.trim()||item.errorType.length>200))throw new Error(text('schemaError'));answers++}
  else throw new Error(text('schemaError'))
 }
 if(unanswered>1||answers>1||meetings>1)throw new Error(text('schemaError'))
 const eventPositions=new Map(stream.items.map((event,index)=>[event.id,{index,event}]))
 for(const [index,item] of stream.items.entries())if(item.type==='question'&&item.question.terminalConfirmation){
  const target=eventPositions.get(item.question.terminalConfirmation.toolEventId),tool=target?.event
  if(!target||target.index>=index||tool?.type!=='tool'||tool.tool!=='terminal'||tool.output?.kind!=='terminal'||item.question.approval?.kind!=='terminal'||tool.output.command!==item.question.approval.target||!item.question.response&&tool.status!=='running')throw new Error(text('schemaError'))
 }
 for(const item of work)if(item.type==='job-group'&&item.jobs.some(job=>ids.has(job.id)))throw new Error(text('schemaError'))
 validateWorkTrace({schema:1,groups:[{id:'content',title:'',items:work}]})
}
export interface Task { replay?:ExpenseReplay; recordedDurationSeconds?:number; creditNotice?:CreditNotice;forkWorkspace?:ForkWorkspace;mode?:ConversationMode; branch?:BranchContext;attemptHistory?:TaskAttempt[]; contentStream:ContentStream; messageFeature?:MessageFeature; gameTemplate?:GameTemplateReference; inlineContents?:MessageInlineContents; taskReferences?:UserTaskReference[]; executionTargetRequest?:ExecutionTargetRequest; videoSettings?:VideoSettings; recoveryOf?:string; initiator?:Author;dependsOn?:string[];milestone?:ProjectMilestone; references?:ContextReference[]; conversationId?:string; delegations?:Delegation[]; connectors?:ConnectorUse[]; output?:'document'|'website'; reviewRequired?:boolean; development?:DevelopmentTurn; id:string; title:string; prompt:string; botId:string; machineId:string; runtimeId?:string; status:Status; executionStartedAt?:number; recordedPromptAt?:number; started:number; step:number; attempt:number; failFirst:boolean; chatOnly?:boolean; events?:{status:ChatEventStatus;at:number}[]; artifactId?:string; parentTaskId?:string; previousArtifactId?:string; feedbackIds?:string[]; pausedAt?:number; answer:TaskAnswer; suggestion?:TaskSuggestion; attachments?:ChatAttachment[];reaction?:ResponseReaction;responseFeedback?:ResponseFeedback;responseSurvey?:ResponseSurvey }
export interface ConversationWork {rootTaskId:string;goal?:{title:string;status:'active'|'paused'|'complete'};plan?:{revision:number;summary:string;items:string[]};todos:{title:string;status:'active'|'done'}[]}
export interface Artifact { projectCode?:ProjectCodeWorkspace; references?:ContextReference[]; kind?:'document'|'website'; reviewRequired?:boolean; development?:DevelopmentTurn; projectThumbnail?:string; id:string; taskId:string; title:string; version:number; approved:boolean; content:string; created:number; previousArtifactId?:string; presentation?:{headline:string;action:string;summary:string} }
export interface Feedback {anchor?:DevelopmentAnchor; id:string; artifactId:string; target:FeedbackTarget; content:string; status:'open'|'submitted'|'resolved'; created:number; revisionTaskId?:string}
export type FeedbackTarget = 'hero'|'action'|'layout'|'code'
export const feedbackTargets:FeedbackTarget[]=['hero','action','layout','code']
export interface Share { id:string; artifact:Artifact; revoked:boolean;created?:number;views?:number;lastOpenedAt?:number }
export interface Message { creditNotice?:CreditNotice;references?:ContextReference[]; gameTemplate?:GameTemplateReference; inlineContents?:MessageInlineContents; taskReferences?:UserTaskReference[]; executionTargetRequest?:ExecutionTargetRequest; videoSettings?:VideoSettings; conversationId?:string; authorRef?:Author; recipient?:Author; attachments?:ChatAttachment[]; id:string; author:string; content:string; created:number; taskId?:string }
export interface Resource { id:string; name:string; kind:string; region:string; status:'ready'|'preparing'; load:number; acceptedAt?:number }
/** Seeded teammates; they are members of every conversation but never become Tasks. */
export interface TeamMember { id:string; name:string }
export interface Snapshot { members?:TeamMember[]; projects?:LocalProject[]; fileShares?:FileShareRecord[]; fileFavorites?:FileFavoriteRecord[]; fileHistories?:FileHistoryRecord[]; fileBriefs?:FileBriefRecord[]; projectFileCopies?:ProjectFileCopy[]; projectInstructions?:ProjectInstructionHistory[]; projectDeliveries?:ProjectDelivery[]; queuedTurns?:QueuedTurn[]; conversations:Conversation[]; appConnections:AppConnection[]; schema:6; revision:number; bots:Bot[]; machines:Machine[]; runtimes:Runtime[]; tasks:Task[]; conversationWork:ConversationWork[]; artifacts:Artifact[]; resources:Resource[]; messages:Message[]; shares:Share[]; feedback:Feedback[]; theme:'light'|'dark'; notice:string }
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
 return data.tasks.filter(task=>(waitingForAnswer(task)||task.status==='failed'&&!recoverySuccessor(data,task.id)||safelyNeedsReview(data,task)&&task.status==='succeeded'&&!data.tasks.some(child=>child.previousArtifactId===task.artifactId&&task.artifactId)))
}
/** Screenshots remain local; a portable link keeps the original artifact fields. */
export function serializePortableArtifact(artifact:Artifact):string {
 const {projectThumbnail:_,...portable}=artifact
 return JSON.stringify(portable)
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
 const projectThumbnail='projectThumbnail' in value?value.projectThumbnail:undefined
 if(projectThumbnail!==undefined&&!validLocalImageData(projectThumbnail))return undefined
 const presentation='presentation' in value?value.presentation:undefined
 if(presentation!==undefined&&(!presentation||typeof presentation!=='object'||!['headline','action','summary'].every(k=>typeof Reflect.get(presentation,k)==='string')))return undefined
 return {...(references?{references}:{}),...(projectThumbnail?{projectThumbnail}:{}),kind:kind as Artifact['kind'],reviewRequired:reviewRequired as boolean|undefined,development:development as DevelopmentTurn|undefined,presentation:presentation as Artifact['presentation'],id:value.id,taskId:value.taskId,title:value.title,content:value.content,version:value.version,approved:value.approved,created:value.created}
}

function validTeamMembers(value:unknown):value is TeamMember[] {
 if(!Array.isArray(value)||value.length>50)return false
 const named=(item:unknown)=>!!item&&typeof item==='object'&&typeof Reflect.get(item,'id')==='string'&&!!Reflect.get(item,'id').trim()&&(Reflect.get(item,'id') as string).length<=120&&Reflect.get(item,'id')!=='member'&&typeof Reflect.get(item,'name')==='string'&&!!Reflect.get(item,'name').trim()&&(Reflect.get(item,'name') as string).length<=120
 if(!value.every(named))return false
 return new Set(value.map(item=>(item as TeamMember).id)).size===value.length&&new Set(value.map(item=>(item as TeamMember).name)).size===value.length
}
function isSnapshot(value:unknown):value is Snapshot {
 if(!value || typeof value!=='object')return false
 return 'schema' in value && value.schema===6 && 'revision' in value && typeof value.revision==='number' &&
 ['bots','machines','tasks','artifacts','resources','messages','shares'].every(key=>key in value && Array.isArray(Reflect.get(value,key))) &&
 'theme' in value && (value.theme==='light'||value.theme==='dark')
}
function stopTask(state:Snapshot,task:Task,now:number){
 if(!['queued','running'].includes(task.status))return
 task.status='cancelled';task.events?.push({status:'cancelled',at:now})
 const items=task.contentStream.items
 for(const item of items){
  if(item.type==='job'&&jobIsActive(item.status))item.status='stopped'
  if(item.type==='media-generation'&&item.status==='running'){item.status='stopped';if(item.canvas)delete item.canvas.phase}
  if(item.type==='job-group'){if(item.parentStatus&&jobIsActive(item.parentStatus))item.parentStatus='stopped';for(const job of item.jobs)if(jobIsActive(job.status))job.status='stopped'}
  if(item.type==='wide-research'&&['need_accept','running','paused'].includes(item.status))item.status='interrupted'
  if(item.type==='image-generation')for(const image of item.images)if(image.status==='running'){image.status='stopped';delete image.canvasPhase}
 }
 if(task.answer.text&&task.answer.text!==text('waitingAnswer')&&!activeQuestion(task)&&!task.contentStream.items.some(item=>item.type==='answer'))updateContentEvent(task.contentStream,{id:task.id+':'+task.attempt+':answer',type:'answer'})
 const scope=conversationScope(state,task.id);for(const item of state.queuedTurns??[])if(item.scope===scope)item.paused=true
}
type CreateTaskContext={branch?:BranchContext;references?:ContextReference[];coordinatorId?:string;conversationId?:string;parentTaskId?:string;previousArtifactId?:string;development?:DevelopmentTurn;chatOnly?:boolean;mode?:ConversationMode;messageFeature?:MessageFeature;feedbackIds?:string[];consumeQueuedId?:string;inlineContents?:MessageInlineContents}
export class DemoModel {
 private state:Snapshot
 private listeners=new Set<()=>void>()
 private interval:ReturnType<typeof setInterval>|undefined
 private onStorage:((event:StorageEvent)=>void)|undefined
 private disposed=false
 /** Serialize one queue item; a rejected persistence retry stays queued. */
 private queueSending=new Set<string>()
 constructor(private storage:StoragePort,private now:()=>number=Date.now,auto=true,private includeReference=true){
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
 private initial():Snapshot {
  const data=seed()
  if(this.includeReference)appendExamples(data,this.now(),showcaseReferences,showcaseBodies)
  return data
 }
 private load():Snapshot {
  const restored=this.read()
  if(restored)return restored
  const fresh=this.initial();this.storage.setItem(STORAGE_KEY,JSON.stringify(fresh));return fresh
 }
 private read():Snapshot|undefined{
  const value=this.storage.getItem(STORAGE_KEY)
  if(!value)return undefined
  let parsed:unknown
  try{parsed=JSON.parse(value)}catch{throw new Error(text('storageError'))}
  // Previous demo snapshots are intentionally discarded; this is not a production data migration.
  if(parsed&&typeof parsed==='object'&&[1,2,3,4,5].includes(Reflect.get(parsed,'schema'))){
   const fresh=this.initial()
   this.storage.setItem(FOCUS_LISTS_STORAGE_KEY,'{}');this.storage.setItem(EXPENSE_DEMOS_STORAGE_KEY,'{}')
   this.storage.setItem(STORAGE_KEY,JSON.stringify(fresh));return fresh
  }
  if(!isSnapshot(parsed))throw new Error(text('schemaError'))
  const restored=parsed
  const defaults=seed()
  restored.conversations??=[]
  if(!Array.isArray(restored.conversations)||restored.conversations.some(c=>!c||typeof c.id!=='string'||!c.id||typeof c.title!=='string'||typeof c.coordinatorId!=='string'||c.pinned!==undefined&&typeof c.pinned!=='boolean'||c.favorite!==undefined&&typeof c.favorite!=='boolean'||c.archived!==undefined&&typeof c.archived!=='boolean'||c.done!==undefined&&typeof c.done!=='boolean'||c.unread!==undefined&&typeof c.unread!=='boolean'||c.projectId!==undefined&&(typeof c.projectId!=='string'||!c.projectId.trim()||c.projectId.length>240))||new Set(restored.conversations.map(c=>c.id)).size!==restored.conversations.length)throw new Error(text('schemaError'))
  if(restored.projectInstructions!==undefined&&!validProjectInstructionHistories(restored.projectInstructions))throw new Error(text('schemaError'))
  if(restored.projectFileCopies!==undefined&&!validProjectFileCopies(restored.projectFileCopies))throw new Error(text('schemaError'))
  if(restored.members!==undefined&&!validTeamMembers(restored.members))throw new Error(text('schemaError'))
  if(restored.fileShares!==undefined&&!validFileShares(restored.fileShares))throw new Error(text('schemaError'))
  if(restored.fileFavorites!==undefined&&!validFileFavorites(restored.fileFavorites))throw new Error(text('schemaError'))
  if(restored.fileHistories!==undefined&&!validFileHistories(restored.fileHistories))throw new Error(text('schemaError'))
  if(restored.fileBriefs!==undefined&&!validFileBriefs(restored.fileBriefs))throw new Error(text('schemaError'))
  const validAuthor=(a:unknown):boolean=>!!a&&typeof a==='object'&&['human','bot'].includes(Reflect.get(a,'kind'))&&typeof Reflect.get(a,'id')==='string'&&typeof Reflect.get(a,'name')==='string'
  for(const message of restored.messages){
   if(!message||typeof message.id!=='string'||typeof message.author!=='string'||typeof message.content!=='string'||!Number.isFinite(message.created)||message.taskId!==undefined&&typeof message.taskId!=='string'||message.conversationId!==undefined&&typeof message.conversationId!=='string'||message.authorRef!==undefined&&!validAuthor(message.authorRef)||message.recipient!==undefined&&!validAuthor(message.recipient))throw new Error(text('schemaError'))
   if(message.creditNotice!==undefined&&!validCreditNotice(message.creditNotice))throw new Error(text('schemaError'))
   if(message.references!==undefined&&!validReferences(message.references))throw new Error(text('schemaError'))
   if(message.gameTemplate!==undefined&&!validGameTemplate(message.gameTemplate))throw new Error(text('schemaError'))
   if(message.inlineContents!==undefined&&!validMessageInlineContents(message.inlineContents,message.content))throw new Error(text('schemaError'))
   if(message.taskReferences!==undefined&&!validUserTaskReferences(message.taskReferences))throw new Error(text('schemaError'))
   if(message.executionTargetRequest!==undefined&&!validExecutionTargetRequest(message.executionTargetRequest))throw new Error(text('schemaError'))
   if(message.videoSettings!==undefined&&!validVideoSettings(message.videoSettings))throw new Error(text('schemaError'))
   if(message.attachments!==undefined)validateAttachments(message.attachments)
  }
  restored.appConnections??=[]
  if(!validAppConnections(restored.appConnections))throw new Error(text('schemaError'))
  if(restored.queuedTurns!==undefined){if(!Array.isArray(restored.queuedTurns)||new Set(restored.queuedTurns.map((item:QueuedTurn)=>item?.id)).size!==restored.queuedTurns.length||restored.queuedTurns.some((item:QueuedTurn)=>!item||typeof item.id!=='string'||!item.id||typeof item.scope!=='string'||!item.scope||typeof item.parentTaskId!=='string'||!item.parentTaskId||typeof item.prompt!=='string'||!item.prompt.trim()||item.prompt.length>2000||item.draft!==undefined&&(typeof item.draft!=='string'||item.draft.length>2000)||typeof item.botId!=='string'||typeof item.machineId!=='string'||!Number.isFinite(item.created)||item.paused!==undefined&&typeof item.paused!=='boolean'||item.mode!==undefined&&!['auto','agent','chat'].includes(item.mode)||item.connectorIds!==undefined&&(!Array.isArray(item.connectorIds)||item.connectorIds.some((id:unknown)=>typeof id!=='string'))))throw new Error(text('schemaError'));for(const item of restored.queuedTurns){validateReadyAttachments(item.attachments);if(item.references!==undefined&&!validReferences(item.references)||!validQueuedMarks(item))throw new Error(text('schemaError'));if(!restored.tasks.some((task:Task)=>task.id===item.parentTaskId))throw new Error(text('schemaError'))}}
  restored.bots=restored.bots.map(bot=>({...defaults.bots.find(b=>b.id===bot.id),...bot}))
  restored.machines=restored.machines.map(machine=>({...machine,host:machine.host??defaults.machines.find(m=>m.id===machine.id)?.host??machine.id,link:machine.link??defaults.machines.find(m=>m.id===machine.id)?.link??'remote',connectionError:machine.connectionError??false,control:machine.control??'idle'}))
  restored.runtimes??=defaults.runtimes.filter(runtime=>restored.machines.some(machine=>machine.id===runtime.machineId))
  if(!Array.isArray(restored.runtimes)||restored.runtimes.some(r=>!r||typeof r.id!=='string'||typeof r.version!=='string'||!restored.machines.some(m=>m.id===r.machineId)||!engines.includes(r.provider)||!['ready','login-required','not-installed'].includes(r.state)))throw new Error(text('schemaError'))
  if(new Set(restored.runtimes.map(r=>r.id)).size!==restored.runtimes.length||new Set(restored.runtimes.map(r=>r.machineId+'|'+r.provider)).size!==restored.runtimes.length)throw new Error(text('schemaError'))
  for(const bot of restored.bots)Object.assign(bot,validateBotConfiguration({role:bot.role,responsibility:bot.responsibility,defaultMachineId:bot.defaultMachineId},restored,bot.id,'runtimeMissing'))
  for(const task of restored.tasks)task.runtimeId??=runtimeFor(restored,task.botId,task.machineId)?.id
  for(const task of restored.tasks){if(!validAttemptHistory(task)||task.branch!==undefined&&!validBranch(task.branch)||task.forkWorkspace!==undefined&&!validForkWorkspace(task.forkWorkspace))throw new Error(text('schemaError'))}
  for(const task of restored.tasks.flatMap(task=>[task,...(task.attemptHistory??[]).map(attempt=>taskAtAttempt(task,attempt.attempt)!)])){
   if(task.conversationId!==undefined&&typeof task.conversationId!=='string'||task.delegations!==undefined&&(!Array.isArray(task.delegations)||task.delegations.some(d=>!d||typeof d.botId!=='string'||typeof d.assignment!=='string')))throw new Error(text('schemaError'))
   if(task.initiator!==undefined&&!validAuthor(task.initiator)||task.dependsOn!==undefined&&(!Array.isArray(task.dependsOn)||new Set(task.dependsOn).size!==task.dependsOn.length||task.dependsOn.some(id=>typeof id!=='string'||id===task.id||!restored.tasks.some(source=>source.id===id&&conversationScope(restored,source.id)===conversationScope(restored,task.id)))))throw new Error(text('schemaError'))
   if(task.recoveryOf!==undefined&&(typeof task.recoveryOf!=='string'||!conversationTasks(restored,task.id).some(source=>source.id===task.recoveryOf&&source.id!==task.id)))throw new Error(text('schemaError'))
   if(task.milestone!==undefined&&!validMilestone(task.milestone))throw new Error(text('schemaError'))
   if(task.development!==undefined&&!isDevelopmentTurn(task.development))throw new Error(text('schemaError'))
   if(task.replay!==undefined&&!validExpenseReplay(task.replay,task.prompt))throw new Error(text('schemaError'))
   if(task.recordedDurationSeconds!==undefined&&(typeof task.recordedDurationSeconds!=='number'||!Number.isFinite(task.recordedDurationSeconds)||task.recordedDurationSeconds<0||task.recordedDurationSeconds>604800))throw new Error(text('schemaError'))
   if(!task.answer||typeof task.answer!=='object'||Array.isArray(task.answer)||Object.keys(task.answer).some(key=>!['text','contents','deliveryKind'].includes(key))||typeof task.answer.text!=='string'||'answerContents' in task||'answerDeliveryKind' in task)throw new Error(text('schemaError'))
   if(task.answer.contents!==undefined)validateAnswerContents(task.answer.contents)
   if(task.answer.deliveryKind!==undefined&&!['opening','progress','provisional','result'].includes(task.answer.deliveryKind))throw new Error(text('schemaError'))
   validateContentStream(task.contentStream)
   if(task.messageFeature!==undefined&&task.messageFeature!=='website'&&task.messageFeature!=='mobile-app')throw new Error(text('schemaError'))
   if(task.creditNotice!==undefined&&!validCreditNotice(task.creditNotice))throw new Error(text('schemaError'))
   if(task.gameTemplate!==undefined&&!validGameTemplate(task.gameTemplate))throw new Error(text('schemaError'))
   if(task.inlineContents!==undefined&&!validMessageInlineContents(task.inlineContents,task.prompt))throw new Error(text('schemaError'))
   if(task.taskReferences!==undefined&&!validUserTaskReferences(task.taskReferences))throw new Error(text('schemaError'))
   if(task.executionTargetRequest!==undefined&&!validExecutionTargetRequest(task.executionTargetRequest))throw new Error(text('schemaError'))
   if(task.videoSettings!==undefined&&!validVideoSettings(task.videoSettings))throw new Error(text('schemaError'))
   if(task.executionStartedAt!==undefined&&!Number.isFinite(task.executionStartedAt))throw new Error(text('schemaError'))
   if(task.recordedPromptAt!==undefined&&(!Number.isSafeInteger(task.recordedPromptAt)||task.recordedPromptAt<=0||task.recordedPromptAt>8640000000000000))throw new Error(text('schemaError'))
   if(task.suggestion!==undefined)validateSuggestion(task.suggestion)
   if(task.output!==undefined&&!['document','website'].includes(task.output)||task.reviewRequired!==undefined&&typeof task.reviewRequired!=='boolean')throw new Error(text('schemaError'))
   if(task.chatOnly!==undefined&&typeof task.chatOnly!=='boolean'||task.reaction!==undefined&&task.reaction!=='up'&&task.reaction!=='down')throw new Error(text('schemaError'))
   if(task.responseFeedback!==undefined&&!validResponseFeedback(task.responseFeedback,task.attempt,task.reaction))throw new Error(text('schemaError'))
   if(task.responseSurvey!==undefined&&!validResponseSurvey(task.responseSurvey,task.attempt))throw new Error(text('schemaError'))
   if(task.events!==undefined&&(!Array.isArray(task.events)||task.events.some(event=>!event||!['queued','running','succeeded','failed','cancelled','approved','waitingControl','waitingAnswer'].includes(event.status)||typeof event.at!=='number')))throw new Error(text('schemaError'))
   if(task.references!==undefined&&!validReferences(task.references))throw new Error(text('schemaError'))
   if(task.attachments!==undefined)validateAttachments(task.attachments)
   if(task.connectors!==undefined&&!validConnectorUses(task.connectors))throw new Error(text('schemaError'))
  }
  for(const task of restored.tasks.flatMap(task=>[task,...(task.attemptHistory??[]).map(attempt=>taskAtAttempt(task,attempt.attempt)!)])){
   if(task.artifactId!==undefined&&!restored.artifacts.some(artifact=>artifact.id===task.artifactId&&artifact.taskId===task.id))throw new Error(text('schemaError'))
   for(const event of task.contentStream?.items??[])if(event.type==='artifact'&&!restored.artifacts.some(artifact=>artifact.id===event.artifactId&&artifact.taskId===task.id))throw new Error(text('schemaError'))
  }
  const complete=new Set<string>(),visiting=new Set<string>(),taskMap=new Map(restored.tasks.map(task=>[task.id,task]))
  const visitDependency=(id:string):boolean=>{if(complete.has(id))return true;if(visiting.has(id))return false;visiting.add(id);if(!(taskMap.get(id)?.dependsOn??[]).every(visitDependency))return false;visiting.delete(id);complete.add(id);return true}
  if(!restored.tasks.every(task=>visitDependency(task.id)))throw new Error(text('schemaError'))
  if(restored.projects!==undefined&&!validLocalProjects(restored.projects))throw new Error(text('schemaError'))
  if(!validProjectDeliveries(restored))throw new Error(text('schemaError'))
  for(const artifact of restored.artifacts)if(artifact.kind!==undefined&&!['document','website'].includes(artifact.kind)||artifact.reviewRequired!==undefined&&typeof artifact.reviewRequired!=='boolean')throw new Error(text('schemaError'))
  restored.feedback??=[]
  if(!Array.isArray(restored.conversationWork)||restored.conversationWork.some(work=>!work||typeof work.rootTaskId!=='string'||!Array.isArray(work.todos)||work.todos.some(todo=>typeof todo.title!=='string'||!['active','done'].includes(todo.status))||work.goal&& (typeof work.goal.title!=='string'||!['active','paused','complete'].includes(work.goal.status))||work.plan&&(typeof work.plan.revision!=='number'||typeof work.plan.summary!=='string'||!Array.isArray(work.plan.items)||work.plan.items.some(item=>typeof item!=='string'))))throw new Error(text('schemaError'))
  if(!Array.isArray(restored.feedback)||restored.feedback.some(f=>!f||typeof f.id!=='string'||typeof f.artifactId!=='string'||!feedbackTargets.includes(f.target)||typeof f.content!=='string'||!['open','submitted','resolved'].includes(f.status)))throw new Error(text('schemaError'))
  for(const share of restored.shares)if(!share||typeof share.id!=='string'||!share.id||typeof share.revoked!=='boolean'||share.created!==undefined&&!Number.isFinite(share.created)||share.views!==undefined&&(!Number.isSafeInteger(share.views)||share.views<0)||share.lastOpenedAt!==undefined&&!Number.isFinite(share.lastOpenedAt))throw new Error(text('schemaError'))
  for(const artifact of [...restored.artifacts,...restored.shares.map(share=>share.artifact)]){if(artifact.development!==undefined&&!isDevelopmentTurn(artifact.development)||artifact.references!==undefined&&!validReferences(artifact.references)||artifact.projectThumbnail!==undefined&&!validLocalImageData(artifact.projectThumbnail)||artifact.projectCode!==undefined&&!validProjectCodeWorkspace(artifact.projectCode))throw new Error(text('schemaError'))}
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
 private createInSnapshot(s:Snapshot,prompt:string,botId:string,machineId:string,failFirst:boolean,context:CreateTaskContext|undefined,attachments:ChatAttachment[],connectorIds:string[]|undefined):string {
  validateReadyAttachments(attachments)
  if(context?.messageFeature!==undefined&&(!['website','mobile-app'].includes(context.messageFeature)||context.mode==='chat'||!!context.parentTaskId))throw new Error(text('invalid'))
  const cleaned=prompt.trim()||(attachments.length?text('attachmentOnlyPrompt'):'')
  if(!cleaned||cleaned.length>2000)throw new Error(text('invalid'))
  if(context?.inlineContents!==undefined&&!validMessageInlineContents(context.inlineContents,cleaned))throw new Error(text('schemaError'))
  const title=plainSummary(cleaned).slice(0,60)||text('newTask')
   const references=context?.references??[]
   resolveReferences(s,context?.parentTaskId??context?.conversationId,references)
   if(context?.branch){if(context.parentTaskId)throw new Error(text('branchUnavailable'));resolveBranch(s,context.branch)}
   const blocked=executionBlock(s,botId,machineId);if(blocked)throw new Error(text(blocked))
   if(context?.coordinatorId&&!s.bots.some(bot=>bot.id===context.coordinatorId&&bot.enabled))throw new Error(text('botDisabled'))
   const selectedIds=connectorIds??enabledConnections(s.appConnections,s.tasks.find(t=>t.id===context?.parentTaskId)?.connectors?.map(c=>c.id)??[]).map(c=>c.id)
   if(!Array.isArray(selectedIds)||selectedIds.some(id=>typeof id!=='string'||!s.appConnections.some(c=>c.id===id)))throw new Error(text('connectorUnavailable'))
   if(s.appConnections.some(c=>selectedIds.includes(c.id)&&c.status==='error'))throw new Error(text('connectorUnavailable'))
   const connectors=enabledConnections(s.appConnections,selectedIds).map(({id,name})=>({id,name}))
   const {coordinatorId,consumeQueuedId:queuedConsumption,development:_contextDevelopment,...turnContext}=context??{}
   if(turnContext.branch)turnContext.branch=structuredClone(turnContext.branch)
   if(turnContext.inlineContents)turnContext.inlineContents=structuredClone(turnContext.inlineContents)
   const consumed=context?.consumeQueuedId?s.queuedTurns?.find(item=>item.id===context.consumeQueuedId):undefined
   const consumptionParent=context?.parentTaskId??''
   const consumptionHead=(s.queuedTurns??[]).find(item=>item.scope===consumed?.scope&&!item.paused)?.id
   if(context?.consumeQueuedId&&(!consumed||conversationScope(s,consumed.parentTaskId)!==consumed.scope||(consumed.parentTaskId!==consumptionParent&&!((consumptionHead===consumed.id||this.queueSending.has(consumed.id))&&conversationScope(s,consumptionParent)===consumed.scope))||consumed.prompt!==cleaned||consumed.botId!==botId||consumed.machineId!==machineId||JSON.stringify(consumed.attachments??[])!==JSON.stringify(attachments)||JSON.stringify(consumed.references??[])!==JSON.stringify(references)||JSON.stringify(consumed.inlineContents)!==JSON.stringify(context.inlineContents)||(consumed.mode??'auto')!==(context.mode??'auto')))throw new Error(text('queueRecoveryFailed'))
   const replay=!failFirst&&!attachments.length&&!references.length&&!context?.branch&&context?.mode!=='chat'&&(!context?.messageFeature||context.messageFeature==='mobile-app')&&(!context?.conversationId||!!context?.parentTaskId)?expenseReplayFor(cleaned,context?.parentTaskId?s.tasks.find(task=>task.id===context.parentTaskId):undefined):undefined
   const recordedTurn=replay?expenseReplayTurn(replay):undefined
   const messageFeature=context?.messageFeature??(replay?.turn===0?'mobile-app':undefined)
   const prior=s.tasks.find(t=>t.prompt===cleaned&&t.botId===botId&&t.machineId===machineId&&JSON.stringify(t.branch)===JSON.stringify(context?.branch)&&t.parentTaskId===context?.parentTaskId&&t.conversationId===context?.conversationId&&(context?.parentTaskId||context?.conversationId||conversationInfo(s,t.id)?.coordinatorId===(context?.coordinatorId??botId))&&JSON.stringify(t.attachments??[])===JSON.stringify(attachments)&&JSON.stringify(t.connectors??[])===JSON.stringify(connectors)&&JSON.stringify(t.references??[])===JSON.stringify(references)&&JSON.stringify(t.inlineContents)===JSON.stringify(context?.inlineContents)&&t.messageFeature===messageFeature&&['queued','running'].includes(t.status))
   if(prior){if(queuedConsumption)s.queuedTurns=(s.queuedTurns??[]).filter(item=>item.id!==queuedConsumption);return prior.id}
   if(references.some(isArtifactReference)&&!context?.chatOnly){const target=s.artifacts.find(a=>a.id===context?.previousArtifactId);if(!target||references.some(ref=>isArtifactReference(ref)&&ref.artifactId!==target.id)||target.approved||!isCurrentArtifact(s,target))throw new Error(text('referenceExpired'))}
   const id=this.id('task')
   const discussion=replay?!recordedTurn?.development:context?.mode==='chat'?true:messageFeature==='website'||messageFeature==='mobile-app'||context?.mode==='agent'?false:context?.chatOnly||discussionRequest(cleaned)
   const development=replay?recordedTurn?.development:context?.development??(!context?.parentTaskId&&!discussion?initialDevelopment(cleaned,messageFeature==='website'?'website':undefined):undefined)
   const previous=context?.previousArtifactId?s.artifacts.find(a=>a.id===context.previousArtifactId):undefined
   const output=development?'website':!discussion&&(/(?:生成|创建|输出|交付|制作|编写|写一|写个|导出).*(?:文档|文件|报告|方案|文章)|(?:文档|报告|文件).*(?:生成|交付|输出)/i.test(cleaned)||previous)?previous?.kind??(previous?.presentation?'website':'document'):undefined
   const reviewRequired=!!output&&(/(?:需要|提交|等待|要求|请).*(?:审核|审批)/.test(cleaned)||previous?.reviewRequired===true)
   const proposal=replay||discussion?undefined:development?{summary:development.name,items:developmentPlan(),todo:developmentPlan()[0]}:draftWork(cleaned)
   const delegations=replay||discussion?[]:draftDelegations(s,cleaned,botId)

   const taskTitle=replay?.turn===0?expenseReference.title:title
   if(coordinatorId)s.conversations.push({id,title:taskTitle,coordinatorId})
   const task:Task={...(replay?{replay}:{}),...(delegations.length?{delegations}:{}),connectors,id,title:taskTitle,prompt:cleaned,botId,machineId,runtimeId:runtimeFor(s,botId,machineId)!.id,status:'queued',started:this.now(),step:0,attempt:1,failFirst,output,reviewRequired,chatOnly:discussion||!output,contentStream:{schema:1,items:[]},events:[{status:'queued',at:this.now()}],answer:{text:'',deliveryKind:'progress'},...(attachments.length?{attachments}:{}),...turnContext,...(messageFeature?{messageFeature}:{}),...(development?{development}:{})}
   const question=replay?undefined:mockQuestion(cleaned,id)
   if(question){task.answer.text=text('waitingAnswer');task.events!.push({status:'waitingAnswer',at:this.now()});updateContentEvent(task.contentStream,{id:question.id,type:'question',question})}
   if(!replay)syncMockContent(task)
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
  return id
 }
 async create(prompt:string,botId='developer',machineId='workstation',failFirst=false,context?:CreateTaskContext,attachments:ChatAttachment[]=[],connectorIds?:string[]):Promise<string>{
  let id=''
  this.update(s=>{id=this.createInSnapshot(s,prompt,botId,machineId,failFirst,context,attachments,connectorIds)},text('toastCreated'))
  return id
 }
 /** The only composer submission path: humans produce messages, Bots produce execution turns. */
 async converse(scope:string|undefined,prompt:string,botId='developer',machineId='workstation',attachments:ChatAttachment[]=[],connectorIds?:string[],references:ContextReference[]=[],mode:ConversationMode='auto',branch?:BranchContext,messageFeature?:MessageFeature|null,canvasMarks?:CanvasDraftMark[]):Promise<string>{
  // uni-app x Web compiles omitted event arguments to null; both values mean no feature.
  if(messageFeature!=null&&(!['website','mobile-app'].includes(messageFeature)||!!scope||mode==='chat'))throw new Error(text('invalid'))
  if(branch){if(scope)throw new Error(text('branchUnavailable'));resolveBranch(this.state,branch)}
  const info=scope?conversationInfo(this.state,scope):undefined
  if(scope&&!info)throw new Error(text('missing'))
  if(!marksBelongToScope(canvasMarks,scope?conversationScope(this.state,scope):undefined))throw new Error(text('schemaError'))
  resolveReferences(this.state,scope,references)
  const materialized=materializeCanvasMarks(prompt,canvasMarks),expanded=referencePrompt(materialized.prompt,references)
  const inlineContents=appendInlinePrompt(materialized.inlineContents,materialized.prompt,expanded)
  prompt=expanded
  const recipient=resolveRecipient(this.state,prompt,info?.coordinatorId??botId)
  if(recipient.kind==='unknown')throw new Error(text('recipientUnknown'))
  if(recipient.kind==='human'){
   if(branch)throw new Error(text('branchBotRequired'))
   validateReadyAttachments(attachments)
   if(!prompt.trim()||prompt.length>2000)throw new Error(text('invalid'))
   let conversationId=info?.id??''
   this.update(s=>{
    if(!conversationId){conversationId=this.id('conversation');s.conversations.push({id:conversationId,title:plainSummary(prompt).slice(0,60)||text('newTask'),coordinatorId:botId})}
    s.messages.push({id:this.id('message'),author:text('member'),authorRef:{id:'member',kind:'human',name:text('member')},recipient,conversationId,...(references.length?{references}:{}),...(inlineContents?{inlineContents:structuredClone(inlineContents)}:{}),content:prompt.trim(),created:this.now(),...(attachments.length?{attachments}:{})})
   },text('toastSent'))
   return scope??conversationId
  }
  const scopes=scope?conversationScopes(this.state.tasks):undefined,root=scope?(scopes?.get(scope)??scope):undefined
  const parent=scope===root&&root?latestTask(this.state.tasks.filter(task=>scopes?.get(task.id)===root)):scope?conversationTask(this.state,scope):undefined
  if(parent)return this.followup(parent.id,prompt,attachments,connectorIds,recipient.id,references,mode,undefined,inlineContents)
  return this.create(prompt,recipient.id,recipient.id===botId?machineId:preferredMachine(this.state,recipient.id),false,{...(info?{conversationId:info.id}:recipient.id!==botId?{coordinatorId:botId}:{}),mode,...(branch?{branch}:{}),...(messageFeature?{messageFeature}:{}),...(inlineContents?{inlineContents}:{})},attachments,connectorIds)
 }
 async answerQuestion(id:string,questionId:string,selected:string[],note:string):Promise<boolean>{
  this.update(s=>{
   const task=s.tasks.find(item=>item.id===id),event=task?.contentStream.items.find(item=>item.type==='question'&&item.question.id===questionId),question=event?.type==='question'?event.question:undefined
   if(!task||!question||question.id!==questionId)throw new Error(text('questionExpired'))
   if(question.terminalConfirmation){const latest=latestTask(s.tasks.filter(item=>conversationScope(s,item.id)===conversationScope(s,id)));if(question.terminalConfirmation.readOnly||latest?.id!==id||activeQuestion(task)?.id!==questionId)throw new Error(text('questionExpired'))}
   const response=questionResponse(question,selected,note)
   if(question.response){if(JSON.stringify(response)===JSON.stringify({selected:question.response.selected,text:question.response.text}))return;throw new Error(text('questionExpired'))}
   if(question.secret?.stage==='pending')throw new Error(text('questionExpired'))
   if(!waitingForAnswer(task))throw new Error(text('questionExpired'))
   if(question.queue&&response.selected[0]==='cancel'){
    const eventId=question.id+':queue-cancelled';if(task.contentStream!.items.some(item=>item.id===eventId))throw new Error(text('schemaError'))
    question.response={...response,at:this.now()};stopTask(s,task,this.now());updateContentEvent(task.contentStream!,{id:eventId,type:'queue-cancelled'});return
   }
   const blocked=executionBlock(s,task.botId,task.machineId);if(blocked)throw new Error(text(blocked))
   if(task.replay){
    question.response={...response,at:this.now()};task.status='succeeded';task.events??=[];task.events.push({status:'succeeded',at:this.now()})
    const recorded=expenseReplayTurn(task.replay);if(recorded.duration!==undefined)task.recordedDurationSeconds=recorded.duration/1000
    if(task.replay.turn===0&&response.selected.length===1&&response.selected[0]==='continue'&&!response.text){
     const prompt=expenseReplayTurn({...task.replay,turn:1}).prompt
     this.createInSnapshot(s,prompt,task.botId,task.machineId,false,{conversationId:task.conversationId,parentTaskId:task.id,mode:'auto'},[],undefined)
    }
    else delete question.replyInNextTurn
    return
   }
   // Waiting does not consume execution time or change the original message order.
   question.response={...response,at:this.now()};task.executionStartedAt=this.now();task.step=0;task.answer.text='';task.events??=[];task.events.push({status:'queued',at:this.now()});syncMockContent(task)
  })
  return true
 }
 async resolveNewTaskSuggestion(taskId:string,eventId:string,decision:'accepted'|'dismissed'):Promise<boolean>{
  this.update(s=>{const task=s.tasks.find(item=>item.id===taskId),event=task?.contentStream?.items.find(item=>item.id===eventId);if(!event||event.type!=='new-task-suggestion'||event.decision==='dismissed'||!['accepted','dismissed'].includes(decision))throw new Error(text('questionExpired'));event.decision=decision})
  return true
 }
 async updateWorkCard(taskId:string,attempt:number,eventId:string,action:WorkCardAction):Promise<boolean>{
  this.update(s=>{
   const task=s.tasks.find(item=>item.id===taskId),items=task?.contentStream.items??[]
   const event=items.find(item=>item.id===eventId)??(action?.kind==='job-stop'?items.flatMap(item=>item.type==='job-group'?item.jobs:[]).find(item=>item.id===eventId):undefined)
   const scopes=conversationScopes(s.tasks),scope=scopes.get(taskId),latest=latestTask(s.tasks.filter(item=>scopes.get(item.id)===scope))
   const failedAuthorization=action?.kind==='client-auth'&&task?.status==='failed'
   if(!task||!scope||task.attempt!==attempt||['failed','cancelled'].includes(task.status)&&!failedAuthorization||latest?.id!==taskId||!event)throw new Error(text('questionExpired'))
   if(!action||typeof action!=='object')throw new Error(text('schemaError'))
   if(action.kind==='image-generation'&&event.type==='image-generation'&&action.childId===event.id)applyImageGenerationCommand(event,action.command)
   else if(action.kind==='canvas-video-generation'&&event.type==='image-generation'&&action.childId===event.id){const items=task.contentStream.items,next=createCanvasVideoSimulation(event,action.command);if(items.some(item=>item.id===next.id||item.type==='media-generation'&&item.mediaType==='video'&&item.generationId===next.generationId)||items.filter(item=>item.type==='media-generation'&&item.request?.simulated).length>=50)throw new Error(text('schemaError'));updateContentEvent(task.contentStream,next)}
   else if(action.kind==='answer-link'&&event.type==='answer'&&!event.readOnly){const block=task.answer.contents?.blocks.find(block=>block.id===action.childId);if(!block||block.type!=='link')throw new Error(text('questionExpired'));applyAnswerLinkCommand(block.link,action.command)}
   else if(action.kind==='answer-skill'&&event.type==='answer'&&!event.readOnly){const block=task.answer.contents?.blocks.find(block=>block.id===action.childId);if(!block||block.type!=='skill')throw new Error(text('questionExpired'));applyAnswerSkillCommand(block.skill,action.scope,action.enabled)}
   else if(action.kind==='email'&&event.type==='email-drafts')applyEmailDraftCommand(event,action.childId,action.command)
   else if(action.kind==='calendar'&&event.type==='calendar-cards')applyCalendarCommand(event,action.childId,action.command)
   else if(action.kind==='slide-edit'&&event.type==='tool'&&event.tool==='slides'&&event.status==='succeeded'&&event.output?.kind==='slides'&&action.childId===event.id)applySlideEdit(event.output,action.command)
   else if(action.kind==='plan'&&event.type==='tool'&&event.tool==='plan'&&event.status!=='failed'&&(event.status!=='running'||['queued','running'].includes(task.status))&&event.output?.kind==='plan'&&action.childId===event.id)applyPlanCommand(event.output,action.command)
   else if(action.kind==='schedule'&&event.type==='tool'&&event.tool==='schedule'&&event.status==='succeeded'&&event.output?.kind==='schedule'&&action.childId===event.id)applyScheduleCommand(event.output,action.command)
   else if(action.kind==='payment'&&event.type==='payment-request'&&action.childId===event.id&&paymentVisible(event,task.contentStream.items.slice(task.contentStream.items.indexOf(event)+1),false))applyPaymentCommand(event,action.command)
   else if(action.kind==='feature-plan'&&event.type==='feature-plan'&&action.childId===event.id)applyFeaturePlanCommand(event,action.command)
   else if(action.kind==='workflow'&&event.type==='workflow-confirmation'&&action.childId===event.id){const placement=workflowConfirmationPlacement(task.contentStream,event);if(placement==='hidden'||placement==='ambiguous')throw new Error(text('questionExpired'));applyWorkflowCommand(event,action.command,placement==='embedded')}
   else if(action.kind==='job-stop'&&event.type==='job'&&Object.keys(action).every(key=>['kind','childId','jobId'].includes(key))&&action.childId===event.id&&action.jobId===event.jobId&&event.stopAllowed===true&&jobIsActive(event.status))event.status='stopped'
   else if(action.kind==='job-group-stop'&&event.type==='job-group'&&Object.keys(action).every(key=>['kind','childId','parentJobId','groupKey'].includes(key))&&action.childId===event.id&&event.identity&&action.parentJobId===event.identity.parentJobId&&action.groupKey===event.identity.groupKey&&jobGroupCanStop(event)){for(const job of event.jobs)if(jobIsActive(job.status))job.status='stopped'}
   else if(action.kind==='interaction'&&event.type==='interaction-request'&&action.childId===event.id&&interactionVisible(event,task.contentStream.items.slice(task.contentStream.items.indexOf(event)+1),false))applyInteractionCommand(event,action.command)
   else if(action.kind==='service-notice'&&event.type==='service-notice'&&action.childId===event.id&&serviceNoticeActionable(event,task.contentStream.items.slice(task.contentStream.items.indexOf(event)+1),false))applyServiceNoticeCommand(event,action.command)
   else if(action.kind==='client-auth'&&event.type==='client-authorization'&&action.childId===event.id&&canRecoverAuthorization(event,task.contentStream.items.slice(task.contentStream.items.indexOf(event)+1),false))applyClientAuthorizationCommand(event,action.command)
   else if(action.kind==='meeting'&&event.type==='meeting-record'&&action.childId===event.id)applyMeetingRecordCommand(event,action.command)
   else if(action.kind==='project-integration'&&event.type==='project-integration'&&action.childId===event.id)applyProjectIntegrationCommand(event,action.command)
   else if(action.kind==='shopify-delete'&&event.type==='shopify-delete'&&action.childId===event.id)applyShopifyDeleteCommand(event,action.command)
   else if(action.kind==='video-request'&&(event.type==='video-offer'||event.type==='video-approval')&&action.childId===event.id&&videoRequestVisible(event,task.contentStream.items.slice(task.contentStream.items.indexOf(event)+1),false,false))applyVideoRequestCommand(event,action.command)
   else if(action.kind==='session-event'&&(event.type==='mcp-authorization'||event.type==='schedule-mode-notice')&&action.childId===event.id)applySessionEventCommand(event,action.command)
   else if(action.kind==='config-suggestion'&&event.type==='config-suggestion'&&action.childId===event.id){
    if(event.reference)submitConfigSuggestionReference(event,action.command,action.expectedReference,'config-submission-'+this.now().toString(36)+'-'+s.revision)
    else {if(action.expectedReference)throw new Error(text('questionExpired'));applyConfigSuggestionCommand(event,action.command)}
   }
   else if(action.kind==='browser-choice'&&event.type==='browser-choice'&&action.childId===event.id)applyBrowserChoiceCommand(event,action.command)
   else if(action.kind==='quality-advice'&&event.type==='quality-advice'&&action.childId===event.id)applyQualityAdviceCommand(event,action.command)
   else if(action.kind==='browser-suggestion'&&event.type==='browser-suggestion'&&action.childId===event.id)applyBrowserSuggestionCommand(event,action.command)
   else if(action.kind==='social-post'&&event.type==='social-post'&&action.childId===event.id)applySocialPostCommand(event,action.command)
   else if(action.kind==='marketing'&&event.type==='marketing'&&action.childId===event.id&&marketingActionable(event,task.contentStream.items.slice(task.contentStream.items.indexOf(event)+1)))applyMarketingCommand(event,action.command)
   else if(action.kind==='marketing-mode'&&event.type==='marketing-mode'&&action.childId===event.id&&marketingModeVisible(event,task.contentStream.items.slice(task.contentStream.items.indexOf(event)+1),false))applyMarketingModeCommand(event,action.command)
   else if(action.kind==='job-group'&&event.type==='job-group'&&action.childId===event.id&&event.loadState==='error'&&action.command==='retry')delete event.loadState
   else if(action.kind==='wide-research'&&event.type==='wide-research'&&action.childId===event.id)applyWideResearchCommand(event,action.command)
   else throw new Error(text('schemaError'))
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
   this.update(s=>{const task=s.tasks.find(t=>t.id===id);if(task)stopTask(s,task,this.now())},text('toastStopped'))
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
 async updateProjectDelivery(artifactId:string,command:ProjectDeliveryCommand){this.update(s=>applyProjectDeliveryCommand(s,artifactId,command),text('mobileProjectSaved'))}
 async updateFileShare(scope:string,selection:AttachmentSelection,command:FileShareCommand){this.update(s=>{try{applyFileShareCommand(s,scope,selection,command)}catch{throw new Error(text('fileShareUnavailable'))}},text('fileShareSaved'))}
 async updateFileFavorite(scope:string,selection:AttachmentSelection,expected:boolean){this.update(s=>{try{toggleFileFavorite(s,scope,selection,expected)}catch{throw new Error(text('fileFavoriteUnavailable'))}},text('fileFavoriteSaved'))}
 async updateFileHistory(scope:string,selection:AttachmentSelection,command:FileHistoryCommand){this.update(s=>{try{applyFileHistoryCommand(s,scope,selection,command,this.id('file-version'),this.now(),text('member'))}catch{throw new Error(text('fileHistoryUnavailable'))}},text('fileHistorySaved'))}
 async reactTask(id:string,reaction:'up'|'down'){
  this.update(s=>{const task=s.tasks.find(item=>item.id===id);if(!task)throw new Error(text('missing'));if(task.reaction===reaction)delete task.reaction;else task.reaction=reaction;delete task.responseFeedback},text('taskFeedbackSaved'))
 }
 async saveResponseFeedback(id:string,feedback:ResponseFeedback){
  this.update(s=>{const task=s.tasks.find(item=>item.id===id);if(!task||!['succeeded','approved'].includes(task.status)||!validResponseFeedback(feedback,task.attempt,task.reaction))throw new Error(text('questionExpired'));task.responseFeedback={...feedback,comment:feedback.comment.trim()}},text('taskFeedbackSaved'))
 }
 async updateResponseSurvey(id:string,attempt:number,command:SurveyCommand){
  this.update(s=>{const task=s.tasks.find(item=>item.id===id);if(!task||task.attempt!==attempt||!task.responseSurvey)throw new Error(text('questionExpired'))
   if(!surveyActionable(s,task))throw new Error(text('questionExpired'))
   applySurveyCommand(task.responseSurvey,command)
  },text('taskFeedbackSaved'))
 }
 async restoreProjectInstruction(scope:string,projectId:string,versionId:string,expectedHead:string){
  this.update(state=>{const conversation=state.conversations.find(item=>item.id===conversationScope(state,scope)),history=state.projectInstructions?.find(item=>item.projectId===projectId);if(!history||conversation?.projectId!==projectId)throw new Error(text('projectInstructionUnavailable'));try{restoreInstructionVersion(history,versionId,expectedHead,this.id('instruction'),this.now(),text('member'))}catch{throw new Error(text('projectInstructionUnavailable'))}},text('projectInstructionRestored'))
 }
 async saveProjectFile(scope:string,projectId:string,selection:AttachmentSelection){
  this.update(state=>{try{saveProjectFileCopy(state,scope,projectId,selection,this.now())}catch{throw new Error(text('projectFileUnavailable'))}},text('projectFileSaved'))
 }
 async retry(id:string){
  this.update(s=>{const task=s.tasks.find(t=>t.id===id);if(!task)throw new Error(text('missing'));if(['queued','running'].includes(task.status))return
   if(task.development&&s.tasks.some(child=>child.parentTaskId===id))throw new Error(text('devDecisionExpired'))
   const blocked=executionBlock(s,task.botId,task.machineId);if(blocked)throw new Error(text(blocked))
   task.attemptHistory??=[];task.attemptHistory.push(archiveAttempt(task))
   task.runtimeId=runtimeFor(s,task.botId,task.machineId)!.id;task.attempt++;task.started=this.now();task.status='queued';task.events=[{status:'queued',at:this.now()}];task.step=0;delete task.pausedAt;delete task.executionStartedAt;delete task.recordedDurationSeconds;delete task.artifactId;delete task.reaction;delete task.responseFeedback;delete task.responseSurvey;task.answer={text:'',deliveryKind:'progress'};delete task.suggestion;task.contentStream={schema:1,items:[]};if(task.replay)task.replay.cursor=0;const question=task.replay?undefined:mockQuestion(task.prompt,task.id+':'+task.attempt);if(question){task.events.push({status:'waitingAnswer',at:this.now()});updateContentEvent(task.contentStream,{id:question.id,type:'question',question})}if(!task.replay)syncMockContent(task)
  },text('toastCreated'))
 }
 async approve(id:string,artifactId?:string){this.update(s=>{const task=s.tasks.find(t=>t.id===id);const artifact=s.artifacts.find(a=>a.id===task?.artifactId);if(!task||!artifact||artifactId&&artifact.id!==artifactId)throw new Error(text('noArtifact'));if(!isCurrentArtifact(s,artifact))throw new Error(text('reviewReadonly'));if(s.feedback.some(f=>f.artifactId===artifact.id&&f.status!=='resolved'))throw new Error(text('reviewPending'));if(!artifact.approved){task.status='approved';task.events??=[];task.events.push({status:'approved',at:this.now()});artifact.approved=true}},text('toastApproved'))}
 async followup(id:string,prompt:string,attachments:ChatAttachment[]=[],connectorIds?:string[],botId?:string,references:ContextReference[]=[],mode:ConversationMode='auto',consumeQueuedId?:string,inlineContents?:MessageInlineContents):Promise<string>{
  const task=this.state.tasks.find(t=>t.id===id)
  if(!task)throw new Error(text('missing'))
  if(['queued','running'].includes(task.status))throw new Error(text('taskBusy'))
  const targets=resolveReferences(this.state,id,references)
  const artifactReferences=references.filter(isArtifactReference)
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
  return this.create(prompt,responder,machine,false,{...(references.length?{references}:{}),conversationId:task.conversationId,parentTaskId:id,previousArtifactId:discussion?undefined:modifying?artifact?.id:development?artifact?.id:[...conversationTasks(this.state,id)].reverse().find(t=>t.artifactId)?.artifactId,...(development?{development,feedbackIds:this.continuationFeedback(source)}:{}),...(discussion?{chatOnly:true}:{}),mode,...(consumeQueuedId?{consumeQueuedId}:{}),...(inlineContents?{inlineContents}:{})},attachments,connectorIds)
 }

 /** Persist a follow-up while the current conversation is running; advance() flushes it later. */
 async queue(scope:string|undefined,prompt:string,botId='developer',machineId='workstation',attachments:ChatAttachment[]=[],connectorIds?:string[],references:ContextReference[]=[],mode:ConversationMode='auto',canvasMarks?:CanvasDraftMark[]):Promise<string>{
  const parent=scope?conversationTask(this.state,scope):undefined
  if(!parent)throw new Error(text('missing'))
  if(!marksBelongToScope(canvasMarks,conversationScope(this.state,parent.id)))throw new Error(text('schemaError'))
  if(!['queued','running'].includes(parent.status))return this.converse(parent.id,prompt,botId,machineId,attachments,connectorIds,references,mode,undefined,undefined,canvasMarks)
  const materialized=materializeCanvasMarks(prompt,canvasMarks),expanded=referencePrompt(materialized.prompt,references)
  const cleaned=expanded.trim()||(attachments.length?text('attachmentOnlyPrompt'):'')
  const inlineContents=appendInlinePrompt(materialized.inlineContents,materialized.prompt,cleaned)
  if(!cleaned||cleaned.length>2000)throw new Error(text('invalid'))
  validateReadyAttachments(attachments)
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
   s.queuedTurns.push({id,scope:conversationScope(s,live.id),parentTaskId:live.id,prompt:cleaned,draft:prompt.trim(),...(inlineContents?{inlineContents,canvasMarks:structuredClone(canvasMarks)}:{}),botId:recipient.id,machineId:queuedMachine,attachments:attachments.map(item=>({...item})),...(connectorIds!==undefined?{connectorIds:selectedIds.slice()}:{}),...(references.length?{references:references.map(cloneReference)}:{}),mode,created:this.now()})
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
   await this.followup(latest?.id??queued.parentTaskId,queued.prompt,queued.attachments,queued.connectorIds,queued.botId,queued.references??[],queued.mode??'auto',id,queued.inlineContents)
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
   void this.followup(latest.id,item.prompt,item.attachments,item.connectorIds,item.botId,item.references??[],item.mode??'auto',item.id,item.inlineContents).catch(()=>{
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
   else if(action==='release'){item.control='idle';for(const task of s.tasks)if(task.machineId===id&&task.pausedAt!==undefined){if(task.executionStartedAt!==undefined)task.executionStartedAt+=this.now()-task.pausedAt;else if(!waitingForAnswer(task))task.started+=this.now()-task.pausedAt;delete task.pausedAt;task.events??=[];task.events.push({status:waitingForAnswer(task)?'waitingAnswer':task.status,at:this.now()})}}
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
   const revision:Task={conversationId:task.conversationId,output:artifact.kind??(artifact.development||artifact.presentation?'website':'document'),reviewRequired:artifact.reviewRequired===true,id,title:artifact.title+' · '+text('revisionLabel'),prompt,botId,machineId:task.machineId,runtimeId:runtimeFor(s,botId,task.machineId)!.id,status:'queued',started:this.now(),step:0,attempt:1,failFirst:false,answer:{text:'',deliveryKind:'progress'},contentStream:{schema:1,items:[]},parentTaskId:context.id,previousArtifactId:artifactId,feedbackIds:comments.map(f=>f.id),...(artifact.development?{development:revisedDevelopment(artifact.development,comments)}:{})}
   syncMockContent(revision);s.tasks.unshift(revision)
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
 async reset(empty=false){const next=empty?seed():this.initial();this.storage.setItem(STORAGE_KEY,JSON.stringify(next));this.storage.setItem(FOCUS_LISTS_STORAGE_KEY,'{}');this.storage.setItem(EXPENSE_DEMOS_STORAGE_KEY,'{}');this.state=next;this.emit()}
 advance(){
  if(this.disposed)return
  // One atomic tick uses one clock sample for every task and resource.
  const now=this.now()
  const latest=this.read()??this.state
  const taskChanges=latest.tasks.some(t=>['queued','running'].includes(t.status)&&t.pausedAt===undefined&&!waitingForAnswer(t)&&(t.replay?expenseReplayNeedsTick(t,now):Math.min(4,Math.floor((now-(t.executionStartedAt??t.started))/2000))!==t.step||t.answer.text!==streamedAnswer(latest,t,now)))
  const resources=latest.resources.some(r=>r.status==='preparing'&&now-(r.acceptedAt??0)>=4000)
  if(!taskChanges&&!resources){this.flushQueued();return}
  this.update(s=>{
   for(const task of s.tasks){
    if(!['queued','running'].includes(task.status)||task.pausedAt!==undefined||waitingForAnswer(task))continue
    if(task.replay){advanceExpenseReplay(s,task,now);continue}
    task.answer.text=streamedAnswer(s,task,now)
    task.step=Math.max(0,Math.min(4,Math.floor((now-(task.executionStartedAt??task.started))/2000)))
    const nextStatus=task.step===0?'queued':'running'
    if(task.status!==nextStatus){task.status=nextStatus;task.events??=[];task.events.push({status:nextStatus,at:now})}
    if(task.failFirst&&task.attempt===1&&task.step>=2){task.status='failed';task.events??=[];task.events.push({status:'failed',at:now});syncMockContent(task);continue}
    if(task.step===4){
     task.status='succeeded'
     task.answer.deliveryKind='result'
     syncMockContent(task)
     task.events??=[];task.events.push({status:'succeeded',at:now})
     const work=s.conversationWork.find(item=>item.rootTaskId===conversationScope(s,task.id)),chatOnly=task.chatOnly??(!task.artifactId&&!task.output&&!task.development)
     if(work&&(!chatOnly||(!discussionRequest(task.prompt)&&draftWork(task.prompt)))){if(task.development){work.todos=developmentTodos(task.development.stage,true);if(work.goal)work.goal.status=task.development.stage==='build'?'complete':'active'}else{if(work.goal)work.goal.status='complete';for(const todo of work.todos)todo.status='done'}}
     if(chatOnly){
      if(task.attachments?.length&&!task.answer.contents){
       const prefix=task.id+'·'+task.attempt
       task.answer.contents={schema:1,blocks:[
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
      s.artifacts.unshift({...(task.references?.length?{references:task.references}:{}),kind:task.output??(task.development?'website':'document'),reviewRequired:task.reviewRequired===true,id,taskId:task.id,title:previous?.title??task.development?.name??task.title,version:previous?previous.version+task.attempt:task.attempt,approved:false,content:task.prompt+'\n\n'+text('resultText'),created:now,previousArtifactId:previous?.id,...(task.development?{development:task.development}:{}),
       presentation:previous?.presentation?{headline:comments.some(f=>f.target==='hero')?text('revisedHeadline'):previous.presentation?.headline??previous.title,action:comments.some(f=>f.target==='action')?text('revisedAction'):previous.presentation?.action??text('previewAction'),summary:comments.some(f=>f.target==='layout'||f.target==='code')?text('revisedSummary'):previous.presentation?.summary??text('previewSub')}:undefined})
      for(const comment of comments)comment.status='resolved'
     }
     task.answer.text=mockAnswer(s,task)
     updateContentEvent(task.contentStream,{id:task.id+':'+task.attempt+':artifact',type:'artifact',artifactId:id})
    }
    else syncMockContent(task)
   }
   for(const resource of s.resources)if(resource.status==='preparing'&&now-(resource.acceptedAt??0)>=4000)resource.status='ready'
  })
  this.flushQueued()
 }
 dispose(){this.disposed=true;if(this.interval)clearInterval(this.interval);if(this.onStorage&&typeof window!=='undefined')window.removeEventListener('storage',this.onStorage);this.listeners.clear()}
}

