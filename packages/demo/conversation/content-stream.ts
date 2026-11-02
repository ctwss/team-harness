import type {ChatAttachment} from '../attachments'
import type {JobTraceItem,WorkTraceGroup,WorkTraceItem} from '../model'
import type {TaskQuestion} from './question'
import type {MediaGenerationEvent} from './media-generation'
import type {MemoryUpdateEvent} from './memory-update'
import {visibleSchedule} from './scheduled-task'
import type {PaymentRequestEvent} from './payment-request'
import type {WorkflowConfirmationEvent,WorkflowDeliveryEvent} from './workflow'
import type {InteractionRequestEvent} from './interaction-request'
import type {ServiceNoticeEvent} from './service-notice'
import type {ClientAuthorizationEvent} from './client-authorization'
import type {MeetingRecordEvent} from './meeting-record'
import type {VideoRequestEvent} from './video-approval'
import type {SessionEvent} from './session-events'
import type {ConfigSuggestionEvent} from './config-suggestion'
import {qualityAdviceVisible} from './quality-advice'
import type {BrowserSuggestionEvent} from './browser-suggestion'
import type {MarketingModeEvent} from './marketing-mode'
import type {SearchSources} from './search-sources'
import type {CreditNotice} from './credit-notice'
import {text} from '../i18n'

/** Public demo content in its recorded order, scoped to one task attempt. */
export type ContentEvent=WorkTraceItem
 | {id:string;type:'thought';text:string;streaming?:boolean}
 | {id:string;type:'question';question:TaskQuestion}
 | {id:string;type:'resource';file:ChatAttachment;preventAutoCollapse?:boolean}
 | {id:string;type:'artifact';artifactId:string}
 | {id:string;type:'queue-cancelled'}
 | {id:string;type:'new-task-suggestion';title:string;prompt:string;reason:string;decision?:'accepted'|'dismissed'}
 | MemoryUpdateEvent
 | PaymentRequestEvent
 | WorkflowConfirmationEvent
 | WorkflowDeliveryEvent
 | InteractionRequestEvent
 | ServiceNoticeEvent
 | ClientAuthorizationEvent
 | MeetingRecordEvent
 | VideoRequestEvent
 | SessionEvent
 | ConfigSuggestionEvent
 | BrowserSuggestionEvent
 | MarketingModeEvent
 | {id:string;type:'data-level-changed';level:string;source?:string}
 | {id:string;type:'session-forked';sourceSessionId:string;title?:string}
 | {id:string;type:'answer';isBuildWebsiteSuggestion?:boolean;readOnly?:boolean;searchSources?:SearchSources;creditNotice?:CreditNotice;errorType?:string}
export interface ContentStream {schema:1;items:ContentEvent[]}
/** Only files actually recorded in this attempt are available to its readers. */
export function contentFiles(stream?:ContentStream):ChatAttachment[]{return stream?.items.flatMap(item=>item.type==='resource'?[item.file]:item.type==='media-generation'&&item.file?[item.file]:item.type==='image-generation'?item.images.flatMap(image=>image.file?[image.file]:[]):item.type==='social-search'?item.results.flatMap(result=>result.media?[result.media]:[]):item.type==='social-post'?item.media:[])??[]}
export {jobStatusWord} from './job-status'
function sameRecordedValue(left:unknown,right:unknown):boolean {
 if(Object.is(left,right))return true
 if(!left||!right||typeof left!=='object'||typeof right!=='object')return false
 if(Array.isArray(left)||Array.isArray(right))return Array.isArray(left)&&Array.isArray(right)&&left.length===right.length&&left.every((value,index)=>sameRecordedValue(value,right[index]))
 const a=Object.keys(left).sort(),b=Object.keys(right).sort()
 return a.length===b.length&&a.every((key,index)=>key===b[index]&&sameRecordedValue((left as Record<string,unknown>)[key],(right as Record<string,unknown>)[key]))
}

export function isWorkEvent(item:ContentEvent):item is WorkTraceItem {
 return item.type==='chat'||item.type==='status-update'||item.type==='tool'||item.type==='card'||item.type==='feature-plan'||item.type==='project-integration'||item.type==='shopify-delete'||item.type==='browser-choice'||item.type==='quality-advice'||item.type==='social-search'||item.type==='social-post'||item.type==='marketing'||item.type==='wide-research'||item.type==='job'||item.type==='job-group'||item.type==='job-summary'||item.type==='connector-inspection'||item.type==='resource-access'||item.type==='media-generation'||item.type==='image-generation'||item.type==='email-drafts'||item.type==='calendar-cards'||item.type==='calendar-search'
}

function preserveJobActivity(previous:JobTraceItem,next:JobTraceItem):void {
 if(!previous.activity)return
 if(!next.activity||previous.activity.some((event,index)=>next.activity?.[index]?.id!==event.id))throw new Error('Content event identity changed child activity')
 const history:ContentStream={schema:1,items:[...previous.activity]}
 for(const event of next.activity.slice(0,previous.activity.length))updateContentEvent(history,event)
}

/** Update an existing item without moving it; new identities append in source order. */
export function updateContentEvent(stream:ContentStream,item:ContentEvent):void {
 const index=stream.items.findIndex(current=>current.id===item.id)
 if(index<0){stream.items.push(item);return}
 const previous=stream.items[index]
 if(previous.type!==item.type)throw new Error('Content event identity changed type')
 if((item.type==='job'||item.type==='job-summary')&&(previous.type==='job'||previous.type==='job-summary')&&item.jobId!==previous.jobId)throw new Error('Content event identity changed job')
 if(item.type==='job'&&previous.type==='job')preserveJobActivity(previous,item)
 if(item.type==='job-group'&&previous.type==='job-group'&&previous.jobs.some((job,index)=>item.jobs[index]?.id!==job.id||item.jobs[index]?.jobId!==job.jobId))throw new Error('Content event identity changed child job')
 if(item.type==='job-group'&&previous.type==='job-group'&&previous.identity&&(item.identity?.parentJobId!==previous.identity.parentJobId||item.identity.groupKey!==previous.identity.groupKey))throw new Error('Content event identity changed job group')
 if(item.type==='job-group'&&previous.type==='job-group')previous.jobs.forEach((job,index)=>preserveJobActivity(job,item.jobs[index]))
 if(item.type==='tool'&&previous.type==='tool'&&previous.skill&&(item.tool!=='file'||!item.skill||item.skill.name!==previous.skill.name||item.skill.owner!==previous.skill.owner||item.skill.duplicateName!==previous.skill.duplicateName))throw new Error('Content event identity changed skill')
 if(item.type==='tool'&&previous.type==='tool'&&previous.presentation&&(item.presentation?.source!==previous.presentation.source||previous.presentation.operation!==undefined&&item.presentation?.operation!==previous.presentation.operation||previous.presentation.fromOwnBrowser!==undefined&&item.presentation?.fromOwnBrowser!==previous.presentation.fromOwnBrowser))throw new Error('Content event identity changed recorded tool source')
 if(item.type==='tool'&&previous.type==='tool'&&previous.output?.kind==='integration'&&(item.tool!=='integration'||item.output?.kind!=='integration'||item.output.provider!==previous.output.provider||item.output.operation!==previous.output.operation||previous.output.results.some((result,index)=>item.output?.kind!=='integration'||item.output.results[index]?.id!==result.id)))throw new Error('Content event identity changed integration result')
 if(item.type==='tool'&&previous.type==='tool'&&previous.output?.kind==='slides'&&(item.tool!=='slides'||item.output?.kind!=='slides'||item.output.mode!==previous.output.mode||previous.output.pages.some((page,index)=>item.output?.kind!=='slides'||item.output.pages[index]?.id!==page.id)))throw new Error('Content event identity changed slide page')
 if(item.type==='tool'&&previous.type==='tool'&&previous.output?.kind==='file'&&previous.output.presentation==='markdown-write'&&(item.output?.kind!=='file'||item.output.presentation!=='markdown-write'||previous.output.path!==undefined&&item.output.path!==previous.output.path))throw new Error('Content event identity changed Markdown file')
 if(item.type==='tool'&&previous.type==='tool'&&previous.output?.kind==='plan'&&(item.tool!=='plan'||item.output?.kind!=='plan'||item.output.path!==previous.output.path))throw new Error('Content event identity changed plan')
 if(item.type==='tool'&&previous.type==='tool'&&previous.output?.kind==='schedule'&&(item.tool!=='schedule'||item.output?.kind!=='schedule'||item.output.uid!==previous.output.uid||item.output.placement!==previous.output.placement))throw new Error('Content event identity changed schedule')
 if(item.type==='tool'&&previous.type==='tool'&&previous.output?.kind==='automation'&&(item.tool!=='automation'||item.output?.kind!=='automation'||item.output.uid!==previous.output.uid||item.output.placement!==previous.output.placement))throw new Error('Content event identity changed automation')
 if(item.type==='tool'&&previous.type==='tool'&&previous.output?.kind==='addon'&&(item.tool!=='addon'||item.output?.kind!=='addon'||item.output.addonId!==previous.output.addonId||item.output.placement!==previous.output.placement||previous.output.widget&&(item.output.widget?.id!==previous.output.widget.id||item.output.widget?.addonId!==previous.output.widget.addonId||previous.output.widget.resourceId!==undefined&&item.output.widget?.resourceId!==previous.output.widget.resourceId)||previous.output.resource&&(item.output.resource?.id!==previous.output.resource.id||item.output.resource?.addonId!==previous.output.resource.addonId)))throw new Error('Content event identity changed addon resource')
 if(item.type==='connector-inspection'&&previous.type==='connector-inspection'&&previous.connectors.some((connector,index)=>item.connectors[index]?.id!==connector.id))throw new Error('Content event identity changed connector')
 if(item.type==='resource-access'&&previous.type==='resource-access'&&(item.resourceType!==previous.resourceType||previous.resources.some((resource,index)=>item.resources[index]?.id!==resource.id)))throw new Error('Content event identity changed resource')
 if(item.type==='media-generation'&&previous.type==='media-generation'&&(item.generationId!==previous.generationId||item.mediaType!==previous.mediaType||previous.file&&item.file?.id!==previous.file.id||previous.canvas&&item.canvas?.imageEventId!==previous.canvas.imageEventId))throw new Error('Content event identity changed generation')
 if(item.type==='image-generation'&&previous.type==='image-generation'&&previous.images.some((image,index)=>item.images[index]?.id!==image.id||image.file&&item.images[index]?.file?.id!==image.file.id))throw new Error('Content event identity changed image')
 if(item.type==='email-drafts'&&previous.type==='email-drafts'&&(item.provider!==previous.provider||previous.drafts.some((draft,index)=>item.drafts[index]?.id!==draft.id)))throw new Error('Content event identity changed email draft')
 if(item.type==='calendar-cards'&&previous.type==='calendar-cards'&&(item.provider!==previous.provider||item.operation!==previous.operation||previous.cards.some((card,index)=>item.cards[index]?.id!==card.id)))throw new Error('Content event identity changed calendar card')
 if(item.type==='new-task-suggestion'&&previous.type==='new-task-suggestion'&&(item.title!==previous.title||item.prompt!==previous.prompt||item.reason!==previous.reason))throw new Error('Content event identity changed suggestion')
 if(item.type==='session-forked'&&previous.type==='session-forked'&&item.sourceSessionId!==previous.sourceSessionId)throw new Error('Content event identity changed fork source')
 if(item.type==='payment-request'&&previous.type==='payment-request'&&item.requestId!==previous.requestId)throw new Error('Content event identity changed payment request')
 if((item.type==='workflow-confirmation'&&previous.type==='workflow-confirmation'&&item.jobId!==previous.jobId)||(item.type==='workflow-delivery'&&previous.type==='workflow-delivery'&&(item.jobId!==previous.jobId||item.kind!==previous.kind)))throw new Error('Content event identity changed workflow job')
 if(item.type==='interaction-request'&&previous.type==='interaction-request'&&(item.requestId!==previous.requestId||item.kind!==previous.kind))throw new Error('Content event identity changed interaction request')
 if(item.type==='service-notice'&&previous.type==='service-notice'&&(item.kind!==previous.kind||item.kind==='connector-expired'&&previous.kind==='connector-expired'&&item.connector.uid!==previous.connector.uid))throw new Error('Content event identity changed service notice')
 if(item.type==='client-authorization'&&previous.type==='client-authorization'&&(item.requestId!==previous.requestId||item.targetDevice!==previous.targetDevice))throw new Error('Content event identity changed authorization request')
 if(item.type==='meeting-record'&&previous.type==='meeting-record'&&item.sessionId!==previous.sessionId)throw new Error('Content event identity changed meeting session')
 if(item.type==='project-integration'&&previous.type==='project-integration'&&(item.integrationId!==previous.integrationId||item.provider!==previous.provider||item.shopifySource!==previous.shopifySource))throw new Error('Content event identity changed project integration')
 if(item.type==='wide-research'&&previous.type==='wide-research'&&(item.actionId!==previous.actionId||previous.tasks.some((task,index)=>item.tasks[index]?.id!==task.id||item.tasks[index]?.index!==task.index||task.sessionId!==undefined&&item.tasks[index]?.sessionId!==task.sessionId)))throw new Error('Content event identity changed wide research task')
 if(item.type==='shopify-delete'&&previous.type==='shopify-delete'&&(item.actionId!==previous.actionId||item.operation!==previous.operation))throw new Error('Content event identity changed store operation')
 if((item.type==='video-offer'&&previous.type==='video-offer'||item.type==='video-approval'&&previous.type==='video-approval')&&item.generationId!==previous.generationId)throw new Error('Content event identity changed video generation')
 if(item.type==='mcp-authorization'&&previous.type==='mcp-authorization'&&item.connectorId!==previous.connectorId||item.type==='schedule-mode-notice'&&previous.type==='schedule-mode-notice'&&item.scheduleId!==previous.scheduleId||item.type==='addon-notice'&&previous.type==='addon-notice'&&item.addonId!==previous.addonId||item.type==='collaboration-invite'&&previous.type==='collaboration-invite'&&(item.inviter!==previous.inviter||item.invitee!==previous.invitee||item.inviteeKind!==previous.inviteeKind))throw new Error('Content event identity changed session event')
 if(item.type==='config-suggestion'&&previous.type==='config-suggestion'&&(item.proposalId!==previous.proposalId||item.sessionType!==previous.sessionType||previous.connectors.some((connector,index)=>item.connectors[index]?.uid!==connector.uid||connector.accounts.some((account,accountIndex)=>item.connectors[index]?.accounts[accountIndex]?.id!==account.id))||previous.changes.some((change,index)=>item.changes[index]?.id!==change.id)))throw new Error('Content event identity changed configuration proposal')
 if(item.type==='config-suggestion'&&previous.type==='config-suggestion'){
  const before=previous.reference,after=item.reference
  if(!!before!==!!after||before&&after&&(before.sourceTaskId!==after.sourceTaskId||before.sourceAttempt!==after.sourceAttempt||before.sourceEventId!==after.sourceEventId||before.sourceRevision!==after.sourceRevision||before.update&&(!after.update||after.update.revision<before.update.revision||after.update.revision===before.update.revision&&!sameRecordedValue(before.update,after.update))||before.receipt&&!after.receipt))throw new Error('Content event identity changed configuration reference')
 }
 if(item.type==='browser-choice'&&previous.type==='browser-choice'&&item.requestId!==previous.requestId)throw new Error('Content event identity changed browser request')
 if(item.type==='quality-advice'&&previous.type==='quality-advice'&&(item.suggestionId!==previous.suggestionId||item.source!==previous.source))throw new Error('Content event identity changed quality suggestion')
 if(item.type==='browser-suggestion'&&previous.type==='browser-suggestion'&&item.suggestionId!==previous.suggestionId)throw new Error('Content event identity changed browser suggestion')
 if(item.type==='social-search'&&previous.type==='social-search'&&(item.source!==previous.source||item.query!==previous.query||previous.results.some((result,index)=>item.results[index]?.id!==result.id||result.media&&item.results[index]?.media?.id!==result.media.id)))throw new Error('Content event identity changed social search')
 if(item.type==='social-post'&&previous.type==='social-post'&&(item.actionId!==previous.actionId||item.postType!==previous.postType||previous.media.some((file,index)=>item.media[index]?.id!==file.id)))throw new Error('Content event identity changed social draft')
 if(item.type==='marketing'&&previous.type==='marketing'&&(item.actionId!==previous.actionId||item.action!==previous.action||previous.selection?.accounts.some((account,index)=>item.selection?.accounts[index]?.id!==account.id)||previous.results.some((result,index)=>item.results[index]?.id!==result.id)))throw new Error('Content event identity changed marketing operation')
 if(item.type==='marketing-mode'&&previous.type==='marketing-mode'&&(item.requestId!==previous.requestId||item.createdAt!==previous.createdAt))throw new Error('Content event identity changed marketing mode')
 if(item.type==='card'&&previous.type==='card'&&(item.kind!==previous.kind||previous.project&&(item.project?.id!==previous.project.id||item.project?.platform!==previous.project.platform||previous.project.targetArtifactId!==undefined&&item.project?.targetArtifactId!==previous.project.targetArtifactId)))throw new Error('Content event identity changed project')
 stream.items[index]=item
}

/** Later provider updates keep the first visible event's position and identity. */
export function updateMediaGeneration(stream:ContentStream,item:MediaGenerationEvent):void {
 const first=stream.items.find((event):event is MediaGenerationEvent=>event.type==='media-generation'&&event.mediaType===item.mediaType&&event.generationId===item.generationId)
 if(!first){updateContentEvent(stream,item);return}
 const retained=first.canvas&&!item.canvas?(()=>{const {phase,...placement}=first.canvas;return item.status==='running'?{...placement,...(phase?{phase}:{})}:placement})():undefined
 updateContentEvent(stream,{...item,id:first.id,...(retained?{canvas:retained}:{})})
}

/** A question, resource or answer separates consecutive process groups. */
export function contentWorkGroups(stream:ContentStream,settled=false):WorkTraceGroup[] {
 const groups:WorkTraceGroup[]=[]
 let current:WorkTraceGroup|undefined
 for(const item of stream.items){
  if(item.type==='shopify-delete'&&item.readOnly)continue
  if(item.type==='quality-advice'&&!qualityAdviceVisible(item))continue
  if(item.type==='tool'&&item.output?.kind==='addon'){
   if(item.output.hidden)continue
   if(item.output.placement==='reply'){current=undefined;groups.push({id:'content-work:'+item.id,title:text('assistantProgress'),items:[item]});continue}
  }
  if(item.type==='tool'&&item.output?.kind==='schedule'){
   if(item.output.placement==='reply'){
    current=undefined
    if(visibleSchedule(item.status,item.output))groups.push({id:'content-work:'+item.id,title:text('assistantProgress'),items:[item]})
    continue
   }
   if(!visibleSchedule(item.status,item.output))continue
  }
  if(item.type==='tool'&&item.output?.kind==='automation'&&item.output.placement==='reply'){current=undefined;groups.push({id:'content-work:'+item.id,title:text('assistantProgress'),items:[item]});continue}
  if(settled&&(item.type==='queue-cancelled'||item.type==='new-task-suggestion'))continue
  if(item.type==='question'&&(item.question.queue||item.question.terminalConfirmation)&&item.question.response)continue
  if(item.type==='image-generation'&&!item.images.length)continue
  if(!isWorkEvent(item)){current=undefined;continue}
  if(!current){current={id:'content-work:'+item.id,title:text('assistantProgress'),items:[]};groups.push(current)}
  current.items.push(item)
 }
 return groups
}
