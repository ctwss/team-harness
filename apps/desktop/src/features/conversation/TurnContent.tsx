import {useCallback,useMemo,type ReactNode} from 'react'
import type {ContextReference} from '../../../../../packages/demo/conversation/context'
import {taskMarkdownResources,type MarkdownResource} from '../../../../../packages/demo/conversation/markdown-resources'
import {activityForContent,projectCardArtifact,type presentConversation,type ConversationContent} from '../../../../../packages/demo/conversation/presentation'
import {text as t} from '../../../../../packages/demo/i18n'
import {sameAttachment,type ChatAttachment} from '../../../../../packages/demo/attachments'
import {taskAttachmentDetail} from '../../../../../packages/demo/conversation/attachment-reader'
import type {ProjectFileSaveState} from '../../../../../packages/demo/conversation/project-files'
import {useStreamingText} from './useStreamingText'
import {TaskActivity} from './TaskActivity'
import {AnswerContent} from './AnswerContent'
import {ChatMarkdown} from './ChatMarkdown'
import {Thinking} from './Thinking'
import {CreditNotice} from './CreditNotice'
import {AutomationTrigger} from './AutomationTrigger'
import {toolCanOpen} from '../../../../../packages/demo/conversation/tool-presentation'
import {ThoughtProcess} from './ThoughtProcess'
import {BranchOrigin} from './BranchOrigin'
import {ScheduledTask} from './ScheduledTask'
import {PaymentRequest} from './PaymentRequest'
import {WorkflowConfirmation,WorkflowDelivery} from './WorkflowCards'
import {InteractionRequest} from './InteractionRequest'
import {ServiceNotice} from './ServiceNotice'
import {ClientAuthorization} from './ClientAuthorization'
import {VideoRequest} from './VideoRequest'
import {SessionEvent} from './SessionEvent'
import {ConfigSuggestion} from './ConfigSuggestion'
import {configSuggestionRenderKey} from '../../../../../packages/demo/conversation/config-suggestion'
import {AddonCard} from './AddonCard'
import {BrowserSuggestion} from './BrowserSuggestion'
import {MarketingMode} from './MarketingMode'
import css from './Chat.module.css'
import type {WorkCardHandler} from '../../../../../packages/demo/conversation/work-card-action'
import type {AnswerSkill} from '../../../../../packages/demo/conversation/answer-skill'

export function TurnContent({turn,dark,onDetails,onFiles,onTool,onWorkCard,onNavigate,onBranch,onPreview,onReference,onFollowup,onLinkOpen,onTrySkill,onQuoteFile,onShareFile,canShareFile,onSaveFile,saveFileState,renderContent,renderAfter}:{turn:ReturnType<typeof presentConversation>['turns'][number];dark:boolean;onDetails:()=>void;onFiles:()=>void;onTool:(id:string)=>void;onWorkCard:WorkCardHandler;onNavigate:(id:string)=>void;onBranch:(id:string)=>void;onPreview:(file:ChatAttachment,trigger?:HTMLElement)=>void;onReference:(reference:ContextReference)=>void;onFollowup:(prompt:string)=>void;onLinkOpen:(id:string,trigger:HTMLElement)=>void;onTrySkill:(skill:AnswerSkill)=>void;onQuoteFile:(file:ChatAttachment,prompt?:string)=>void;onShareFile:(file:ChatAttachment)=>void;canShareFile:(file:ChatAttachment)=>boolean;onSaveFile:(file:ChatAttachment)=>Promise<boolean|undefined>;saveFileState:(file:ChatAttachment)=>ProjectFileSaveState;renderContent:(content:ConversationContent,taskId:string)=>ReactNode;renderAfter:(settled:boolean)=>ReactNode}){
 const {task,activity,delivery,generating,response,answerContents}=turn
 const resources=useMemo(()=>taskMarkdownResources(task,turn.sources),[task,turn.sources])
 const openResource=useCallback((resource:MarkdownResource,trigger:HTMLElement)=>{if(resource.kind==='attachment')onPreview(resource.file,trigger);else onReference(resource.reference)},[onPreview,onReference])
 const display=useStreamingText(delivery.key,response,generating)
 const shownActivity={...activity,defaultExpanded:activity.defaultExpanded||delivery.canCollapse&&!display.settled}
 const projectArtifact=projectCardArtifact(turn)
 const project=projectArtifact&&turn.contents.find(content=>content.kind==='artifact'&&content.artifact.id===projectArtifact.id)
 const projectReference=projectArtifact?.id===turn.projectTarget?.id?turn.projectReference:project?.kind==='artifact'?project.reference:undefined
 const openProject=projectReference?()=>onReference(projectReference):undefined
 const canActOnAnswer=(eventId:string|undefined)=>!!eventId&&turn.isLatest&&!['failed','cancelled'].includes(task.status)&&!task.contentStream?.items.some(event=>event.id===eventId&&event.type==='answer'&&event.readOnly)
 const canQuoteFile=(eventId:string|undefined,file:ChatAttachment)=>{const detail=taskAttachmentDetail(task,{taskId:task.id,attempt:task.attempt,fileId:file.id,origin:'reply'});return !!detail&&sameAttachment(detail.file,file)&&!task.contentStream?.items.some(event=>event.id===eventId&&event.type==='answer'&&event.readOnly)}
 return <>{turn.contents.map(content=><div key={content.id} data-content-id={content.id}>
  {content.kind==='activity'?<TaskActivity cacheKey={delivery.key+(content.segment?':'+content.segment:'')} key={content.id} onDetails={onDetails} onTool={onTool} onWorkCard={turn.isLatest&&!['failed','cancelled'].includes(task.status)?onWorkCard:undefined} groups={content.groups??turn.workTrace} contributions={turn.contributions} dependencies={turn.dependencies} onNavigate={onNavigate} activity={activityForContent(shownActivity,content)} live={!!task.contentStream&&!!content.wholeTurn&&activity.state==='running'} machine={turn.machine} provider={turn.provider} dark={dark} collaboration={turn.collaboration} collaborationStatus={turn.collaborationStatus} resources={resources} onResource={openResource} onProject={openProject}/>
   :content.kind==='thought'?<ThoughtProcess key={content.id+':'+task.attempt} eventKey={content.id+':'+task.attempt} text={content.text} active={content.active}/>
   :content.kind==='queue-cancelled'?<p className="th-queue-cancelled" data-testid="queue-cancelled" data-message-role="assistant">{t('mockQueueCancelled')}</p>
   :content.kind==='session-forked'?<BranchOrigin eventId={content.eventId} title={content.title} onOpen={content.sourceTaskId?()=>onBranch(content.sourceTaskId!):undefined}/>
   :content.kind==='scheduled-task'?<ScheduledTask eventId={content.eventId} output={content.output} onOpen={()=>onTool(content.eventId)} onAction={turn.isLatest&&!['failed','cancelled'].includes(task.status)?onWorkCard:undefined}/>
   :content.kind==='automation-trigger'?<AutomationTrigger output={content.output} onOpen={toolCanOpen(content.item)?()=>onTool(content.eventId):undefined}/>
   :content.kind==='payment-request'?<PaymentRequest event={content.event} onAction={turn.isLatest&&!['failed','cancelled'].includes(task.status)?onWorkCard:undefined}/>
   :content.kind==='workflow-confirmation'?<WorkflowConfirmation event={content.event} onAction={turn.isLatest&&!['failed','cancelled'].includes(task.status)?onWorkCard:undefined}/>
   :content.kind==='workflow-delivery'?<WorkflowDelivery id={content.eventId} brief={content.brief} status={content.jobStatus} onOpen={content.targetId?()=>onTool(content.targetId!):undefined}/>
   :content.kind==='interaction-request'?<InteractionRequest event={content.event} onAction={turn.isLatest&&!['failed','cancelled'].includes(task.status)?onWorkCard:undefined}/>
   :content.kind==='service-notice'?<ServiceNotice event={content.event} actionable={content.actionable} onAction={turn.isLatest&&!['failed','cancelled'].includes(task.status)?onWorkCard:undefined}/>
   :content.kind==='client-authorization'?<ClientAuthorization event={content.event} actionable={content.actionable} onAction={turn.isLatest&&task.status!=='cancelled'?onWorkCard:undefined}/>
   :content.kind==='video-request'?<VideoRequest event={content.event} onAction={turn.isLatest&&!['failed','cancelled'].includes(task.status)?onWorkCard:undefined}/>
   :content.kind==='session-event'?<SessionEvent event={content.event} onAction={turn.isLatest&&!['failed','cancelled'].includes(task.status)?onWorkCard:undefined}/>
   :content.kind==='session-event-group'?<div className="th-session-event-group" data-testid="session-event-group">{content.events.map(event=><SessionEvent key={event.id} event={event}/>)}</div>
   :content.kind==='config-suggestion'?<ConfigSuggestion key={configSuggestionRenderKey(content.event)} event={content.event} task={task} actionable={content.actionable} onPreview={onPreview} onAction={turn.isLatest&&!['failed','cancelled'].includes(task.status)?onWorkCard:undefined}/>
   :content.kind==='addon-reply'?<AddonCard item={content.item} state={activity.state} onOpen={()=>onTool(content.eventId)}/>
   :content.kind==='browser-suggestion'?<BrowserSuggestion event={content.event} onAction={turn.isLatest&&!['failed','cancelled'].includes(task.status)?onWorkCard:undefined}/>
   :content.kind==='marketing-mode'?<MarketingMode event={content.event} onAction={turn.isLatest&&!['failed','cancelled'].includes(task.status)?onWorkCard:undefined}/>
   :content.kind==='resource'?<div className={css.answerAttachment} data-testid="content-resource"><button type="button" className="th-inline-resource" onClick={event=>onPreview(content.file,event.currentTarget)}>{content.file.name}</button></div>
   :content.kind==='text'?<div className={css.answer} aria-busy={!display.settled} data-testid="ai-answer" data-message-role="assistant" data-message-attempt={task.attempt} data-streaming={!display.settled&&!!display.text||undefined} data-display-settled={display.settled}>
    <CreditNotice notice={content.creditNotice}/>
    {answerContents?<AnswerContent blocks={answerContents.blocks} resources={resources} onResource={openResource} onFiles={onFiles} onFollowup={onFollowup} onLinkOpen={onLinkOpen} onTrySkill={onTrySkill} onQuoteFile={onQuoteFile} canQuoteFile={file=>canQuoteFile(content.eventId,file)} onShareFile={onShareFile} canShareFile={canShareFile} onSaveFile={onSaveFile} saveFileState={saveFileState} onLinkAction={canActOnAnswer(content.eventId)?(id,command)=>onWorkCard(content.eventId!,{kind:'answer-link',childId:id,command}):undefined} onSkillAction={canActOnAnswer(content.eventId)?(id,scope)=>onWorkCard(content.eventId!,{kind:'answer-skill',childId:id,scope}):undefined}/>:display.text?<ChatMarkdown text={display.text} streaming={!display.settled} incomplete={['waiting','stopped','failed'].includes(activity.state)} resources={resources} onResource={openResource}/>:<div className="th-response-wait" data-testid="response-wait" role="status">{generating&&<Thinking dark={dark}/>}<span>{t(generating?'chatThinking':turn.statusLabel)}</span></div>}
   </div>:renderContent(content,task.id)}
 </div>)}{renderAfter(display.settled)}</>
}
