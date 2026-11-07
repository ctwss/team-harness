import {canReactToSurvey} from '../../../../../packages/demo/conversation/response-survey'
import {ChatMarkdown} from './ChatMarkdown'
import {bindConversationTools,requestConversationLocate,replayConversationLocate} from '../../../../../packages/demo/browser/conversation-tools'
import {conversationSearchDocuments} from '../../../../../packages/demo/conversation/search'
import {taskAtAttempt} from '../../../../../packages/demo/conversation/attempts'
import {questionFollowup} from '../../../../../packages/demo/conversation/question'
import {timelineClock,timelineFullTime,timelineTimeDividers,timelineTimeLabel} from '../../../../../packages/demo/conversation/timeline-time'
import {observeTimelineTooltips} from '../../../../../packages/demo/browser/time-tooltip'
import '../../../../../packages/demo/visual/time-tooltip.css'
import {useChatHistory} from './useChatHistory'
import {createChatReadingStorage} from './chat-reading-state'
import {MessageActions} from './MessageActions'
import {ReplyCreate} from './ReplyCreate'
import {WebsiteSuggestion} from './WebsiteSuggestion'
import { Button } from '@deepseek-ai/dsh-client-ui-primitives'
import { useEffect,useLayoutEffect,useRef,useState,type ReactNode } from 'react'
import { conversationChapters,timelineSummaries,type ConversationContent,type ConversationTimeline,type presentConversation } from '../../../../../packages/demo/conversation/presentation'
import { text as t } from '../../../../../packages/demo/i18n'
import type { ChatNavigationState } from '../../../../../packages/demo/web-ui'
import { copyBrowserText,followChatTranscript } from '../../../../../packages/demo/web-ui'
import type {Task} from '../../../../../packages/demo/model'
import { Icon } from '../../ui/Icon'
import {messageReference,referenceLabel,type ContextReference} from '../../../../../packages/demo/conversation/context'
import {visibleMessageReferences} from '../../../../../packages/demo/conversation/message-inline-render'
import {ReferenceList} from './ReferenceList'
import { AttachmentList } from './AttachmentList'
import { MessageAttachments } from './MessageAttachments'
import {UserPlanAttachments} from './UserPlanAttachments'
import {UserTaskReferences} from './UserTaskReferences'
import {ProjectInstructionHistory} from './ProjectInstructionHistory'
import type {ProjectInstructionHistory as InstructionHistory} from '../../../../../packages/demo/conversation/project-instructions'
import css from './Chat.module.css'
import {MessageText} from './MessageText'
import {CreditNotice} from './CreditNotice'
import {AttachmentPreview} from './AttachmentPreview'
import {TurnContent} from './TurnContent'
import {applySuggestion} from '../../../../../packages/demo/composer-suggestion'
import {BranchOrigin} from './BranchOrigin'
import {showBranchOrigin} from '../../../../../packages/demo/conversation/branch'
import {meetingRecord} from '../../../../../packages/demo/conversation/meeting-record'
import {MeetingRecord} from './MeetingRecord'
import type {ChatAttachment} from '../../../../../packages/demo/attachments'
import type {ProjectFileSaveState} from '../../../../../packages/demo/conversation/project-files'
import { TurnNavigator } from './TurnNavigator'
import {ConversationOutline} from './ConversationOutline'
import type {ResponseFeedback} from '../../../../../packages/demo/conversation/response-feedback'
import type {SurveyCommand} from '../../../../../packages/demo/conversation/response-survey'
import {ResponseSurvey} from './ResponseSurvey'
import {SearchSourcesTrigger} from './SearchSources'



function CopyButton({
  value,
  label,
  notify,
}: {
  value: string
  label: string
  notify: (value: string) => void
}) {
  const [copied, setCopied] = useState(false),
    timer = useRef<ReturnType<typeof setTimeout>>(),
    alive = useRef(true)
  useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
      clearTimeout(timer.current)
    }
  }, [])
  return (
    <Button
      className={css.iconButton}
      aria-label={copied ? t('chatCopied') : label}
      title={copied ? t('chatCopied') : label}
      onClick={async () => {
        if (copied) return
        const ok = await copyBrowserText(value)
        if (!alive.current) return
        if (!ok) {
          notify(t('copyFailed'))
          return
        }
        setCopied(true)
        timer.current = setTimeout(() => setCopied(false), 1200)
      }}
    >
      <Icon name={copied ? 'check' : 'copy'} size={16} />
    </Button>
  )
}
/* Reference TeamAvatar: a filled circle whose colour comes from an 8-entry palette indexed by the
   first character of the display name (`name.charCodeAt(0) % palette.length`), white 90% initials
   at half the avatar size. Taken from the recovered module instead of being guessed. */
const memberAvatarPalette=['#FF454B','#FF8F50','#FAC819','#47C279','#14B8A6','#3B82F6','#8B5CF6','#EC4899']
function memberAvatarTone(name:string){
 const code=name?name.charCodeAt(0):NaN
 return Number.isFinite(code)?memberAvatarPalette[code%memberAvatarPalette.length]:'transparent'
}

export function ChatTranscript({
  turns,
  timeline,
  scope,
  dark,
  instructionHistory,
  onRestoreInstruction,
  onEdit,
  notify,
  renderContent,
  onReference,
  onQuote,
  onQuoteFile,
  onShareFile,
  canShareFile,
  onSaveFile,
  saveFileState,
  onBranch,
  onFollowup,
  onCreateReply,
  onFork,
  onWebsiteSettings,
  onReact,
  onResponseFeedback,
  onResponseSurvey,
  onStartAgent,
  onDetails,
  onFiles,
  onSearchSources,
  onLinkOpen,
  onTrySkill,
  onTool,
  onWorkCard,
  onContinue,
  onOpenAttachment,
}: {
  turns: ReturnType<typeof presentConversation>['turns']
  timeline:ConversationTimeline
  scope:string
  dark:boolean
  instructionHistory?:InstructionHistory
  onRestoreInstruction:(projectId:string,versionId:string,head:string)=>Promise<boolean|undefined>
  onEdit: (task: Task) => void
  notify: (value: string) => void
  onBranch:(taskId:string)=>void
  onQuote:(reference:ContextReference)=>void
  onQuoteFile:(taskId:string,attempt:number,file:ChatAttachment,prompt?:string)=>void
  onShareFile:(taskId:string,attempt:number,file:ChatAttachment)=>void
  canShareFile:(taskId:string,attempt:number,file:ChatAttachment)=>boolean
  onSaveFile:(taskId:string,attempt:number,file:ChatAttachment)=>Promise<boolean|undefined>
  saveFileState:(taskId:string,attempt:number,file:ChatAttachment)=>ProjectFileSaveState
  onReference:(reference:ContextReference)=>void
  onFollowup:(prompt:string)=>void
  onCreateReply:(taskId:string,prompt:string,forceAgent:boolean)=>Promise<unknown>
  onFork:(taskId:string,response:string,strategy?:import('../../../../../packages/demo/conversation/fork-workspace').ForkWorkspaceStrategy)=>void
  onWebsiteSettings:(website:NonNullable<ReturnType<typeof presentConversation>['turns'][number]['forkWebsite']>)=>void
  onReact:(taskId:string,reaction:'up'|'down')=>Promise<boolean|undefined>
  onResponseFeedback:(taskId:string,feedback:ResponseFeedback)=>Promise<boolean|undefined>
  onResponseSurvey:(taskId:string,attempt:number,command:SurveyCommand)=>Promise<boolean|undefined>
  onStartAgent:(taskId:string,response:string)=>void
  onTool:(taskId:string,itemId:string,jobPanel?:'list')=>void
  onWorkCard:(taskId:string,attempt:number,eventId:string,action:import('../../../../../packages/demo/conversation/work-card-action').WorkCardAction)=>Promise<boolean|undefined>
  onDetails:(taskId:string)=>void
  onFiles:(taskId:string)=>void
  onSearchSources:(taskId:string,attempt:number,eventId:string)=>void
  onLinkOpen:(taskId:string,attempt:number,blockId:string,trigger:HTMLElement)=>void
  onTrySkill:(skill:import('../../../../../packages/demo/conversation/answer-skill').AnswerSkill)=>void
  onContinue:()=>void
  onOpenAttachment:(taskId:string,attempt:number,file:ChatAttachment,origin?:'upload'|'reply')=>boolean
  renderContent: (content:ConversationContent,taskId:string)=>ReactNode
}) {
  const root = useRef<HTMLDivElement>(null),
    controller = useRef<ReturnType<typeof followChatTranscript>>()
  const [readingStorage]=useState(createChatReadingStorage)
  const [navigation,setNavigation]=useState<ChatNavigationState>()
  const [latest, setLatest] = useState(false)
  const [attachment,setAttachment]=useState<ChatAttachment|null>(null)
  const attachmentTrigger=useRef<HTMLElement|null>(null)
  const openAttachment=(file:ChatAttachment,trigger?:HTMLElement)=>{attachmentTrigger.current=trigger??(document.activeElement as HTMLElement|null);setAttachment(file)}
  const openTurnAttachment=(taskId:string,attempt:number,file:ChatAttachment,trigger?:HTMLElement,origin?:'upload'|'reply')=>{if(!onOpenAttachment(taskId,attempt,file,origin))openAttachment(file,trigger)}
  const {entries,range,history}=useChatHistory(timeline,scope+':'+(turns.at(-1)?.task.id??'messages'),readingStorage)
  useEffect(() => {
    const node = root.current
    if (!node) return
    controller.current = followChatTranscript(node, (following) => setLatest(!following),setNavigation,history,readingStorage)
    return () => controller.current?.dispose()
  }, [history,readingStorage])
  useEffect(()=>root.current?observeTimelineTooltips(root.current):undefined,[])
  const live=useRef({timeline,onQuote,notify});useLayoutEffect(()=>{live.current={timeline,onQuote,notify}},[timeline,onQuote,notify])
  useEffect(()=>{if(!root.current||!controller.current)return;return bindConversationTools(root.current,{scope,controller:controller.current,documents:()=>conversationSearchDocuments(live.current.timeline),notice:message=>live.current.notify(message),quote:(document,range)=>{const item=live.current.timeline.find(item=>item.id===document.turnId);if(item?.kind!=='turn')return;const task=taskAtAttempt(item.turn.task,document.attempt);if(task)live.current.onQuote(messageReference(scope,task,document.role,range))}})},[scope,history])
  const chapters=conversationChapters(timeline)
  const dividers=timelineTimeDividers(timeline)
  const turnIds=timeline.map(item=>item.id).join('|')
  useEffect(()=>{controller.current?.refresh();replayConversationLocate(scope)},[turnIds,scope])
  const renderItem=(item:ConversationTimeline[number])=>{
        const divider=dividers[item.id]
        const timeDivider=divider!==undefined?<time className={css.timeDivider} data-testid="turn-time-divider" dateTime={new Date(divider).toISOString()}>{timelineTimeLabel(divider)}</time>:null
        if(item.kind==='message'){
          const human=item.author.kind==='human'&&item.author.id==='member'
          return <section key={item.id} data-turn-id={item.id} className={css.turn}>{timeDivider}<article className={human?css.user:css.assistant} data-message-id={item.id}>
            <header className={human?css.visuallyHidden:undefined}>{item.author.id!=='member'&&<span className={css.avatar+' '+css.memberAvatar} data-testid="member-avatar" style={{background:memberAvatarTone(item.author.name)}}>{(item.author.name[0]??'').toUpperCase()}</span>}<strong>{item.author.name}</strong>{item.message.recipient&&<small> → {item.message.recipient.name}</small>}</header>
            <CreditNotice notice={item.message.creditNotice}/>
            {human&&<UserPlanAttachments files={item.message.attachments??[]} created={item.message.created} onPreview={openAttachment}/>}
            {item.author.kind==='human'&&<UserTaskReferences items={item.message.taskReferences} onOpen={onBranch}/>}
            {human?<div className={css.userBubble} data-testid="human-message-bubble"><MessageText role="user" attempt={0} text={item.message.content} gameTemplate={item.message.gameTemplate} inlineContents={item.message.inlineContents} onSession={onBranch} videoSettings={item.message.videoSettings} targetRequest={item.message.executionTargetRequest} resources={{attachments:item.message.attachments,references:item.message.references}} onResource={(resource,trigger)=>resource.kind==='attachment'?openAttachment(resource.file,trigger):onReference(resource.reference)}/><ReferenceList presentation="message" references={visibleMessageReferences(item.message.content,item.message.inlineContents,item.message.references??[])} onOpen={onReference}/></div>:<><MessageText role="user" attempt={0} text={item.message.content} resources={{attachments:item.message.attachments,references:item.message.references}} onResource={(resource,trigger)=>resource.kind==='attachment'?openAttachment(resource.file,trigger):onReference(resource.reference)}/><ReferenceList presentation="message" references={item.message.references??[]} onOpen={onReference}/></>}
            <MessageAttachments files={item.message.attachments??[]} alignEnd={human} separatePlans={human} onPreview={openAttachment}/>
            <div className={css.messageActions}><CopyButton value={item.message.content} label={t('copyPrompt')} notify={notify}/>{human&&instructionHistory&&<ProjectInstructionHistory history={instructionHistory} at={item.message.created>0?item.message.created:undefined} onRestore={onRestoreInstruction}/>}{human&&item.message.created>0&&<time className={css.messageTime} dateTime={new Date(item.message.created).toISOString()} tabIndex={0} data-timeline-tooltip={timelineFullTime(item.message.created)} aria-label={timelineFullTime(item.message.created)}>{timelineClock(item.message.created)}</time>}</div>
          </article></section>
        }
        const {task,bot,response,busy,activity,sources,followups}=item.turn
        const parent=item.turn.isLatest&&task.parentTaskId?turns.find(turn=>turn.task.id===task.parentTaskId)?.task:undefined
        const questionContinuation=parent?.contentStream.items.some(event=>event.type==='question'&&questionFollowup({tasks:turns.map(turn=>turn.task)},parent.id,event.question.id)?.id===task.id)
        const complete=task.status==='succeeded'||task.status==='approved'
        const completedAt=activity.completedAt?timelineClock(activity.completedAt):''
        const handoff=task.initiator?.kind==='bot'
        const meeting=handoff?undefined:meetingRecord(task.contentStream)
        const promptAt=task.recordedPromptAt??item.created,promptTime=promptAt>0?timelineClock(promptAt):''
        return (
          <section
            className={css.turn}
            key={task.id}
            data-turn-id={task.id}
            data-state={activity.paused ? 'paused' : busy ? 'streaming' : task.status}
            data-latest={item.turn.isLatest?'true':undefined}
            data-question-continuation={questionContinuation?'true':undefined}
          >
            {timeDivider}
            {task.branch&&showBranchOrigin(task)&&<BranchOrigin title={task.branch.title} ariaLabel={t('branchContinuedFrom')+' '+task.branch.title+' · '+t('branchCount').replace('{count}',String(task.branch.turns.length))} onOpen={()=>{requestConversationLocate({scope:task.branch!.conversationId,turnId:task.branch!.taskId,role:'user',attempt:task.branch!.turns.at(-1)!.attempt});onBranch(task.branch!.taskId)}}/>}
            <article data-user-message className={handoff?css.handoff:css.user} data-initiator={task.initiator?.kind}>
              <header className={handoff?undefined:css.visuallyHidden}>
                <strong>{task.initiator?.name??t('member')}</strong>{task.initiator&&<small> → {bot?.name}</small>}
                {task.attempt > 1 && <span>{t('attempt')} {task.attempt}</span>}
              </header>
              <CreditNotice notice={task.creditNotice}/>
              {!handoff&&<UserPlanAttachments files={task.attachments??[]} created={promptAt} onPreview={(file,trigger)=>openTurnAttachment(task.id,task.attempt,file,trigger,'upload')}/>}
              {!handoff&&<UserTaskReferences items={task.taskReferences} onOpen={onBranch}/>}
              {!handoff&&item.turn.messageFeature&&<div className={css.messageFeature} data-testid="message-feature"><Icon name={item.turn.messageFeature==='website'?'browser':'build'} size={16}/>{t(item.turn.messageFeature==='website'?'buildTypeWebsite':'messageFeatureMobileApp')}</div>}
              {meeting?<MeetingRecord event={meeting} onAction={item.turn.isLatest&&!['failed','cancelled'].includes(task.status)?(eventId,action)=>onWorkCard(task.id,task.attempt,eventId,action):undefined}/>:handoff ? <><MessageText role="user" attempt={task.attempt} text={task.prompt} resources={{attachments:task.attachments,references:task.references}} onResource={(resource,trigger)=>resource.kind==='attachment'?openTurnAttachment(task.id,task.attempt,resource.file,trigger,'upload'):onReference(resource.reference)}/><ReferenceList presentation="message" references={task.references??[]} onOpen={onReference}/></> : <div className={css.userBubble} data-testid="user-bubble"><MessageText role="user" attempt={task.attempt} text={task.prompt} gameTemplate={task.gameTemplate} inlineContents={task.inlineContents} onSession={onBranch} videoSettings={task.videoSettings} targetRequest={task.executionTargetRequest} resources={{attachments:task.attachments,references:task.references}} onResource={(resource,trigger)=>resource.kind==='attachment'?openTurnAttachment(task.id,task.attempt,resource.file,trigger,'upload'):onReference(resource.reference)}/><ReferenceList presentation="message" references={visibleMessageReferences(task.prompt,task.inlineContents,task.references??[])} onOpen={onReference}/></div>}
              <MessageAttachments files={task.attachments ?? []} alignEnd={!handoff} separatePlans={!handoff} onPreview={(file,trigger)=>openTurnAttachment(task.id,task.attempt,file,trigger,'upload')}/>
              <div className={css.messageActions}>
                <CopyButton value={task.prompt} label={t('copyPrompt')} notify={notify} />
                {!handoff&&instructionHistory&&<ProjectInstructionHistory history={instructionHistory} at={promptAt>0?promptAt:undefined} onRestore={onRestoreInstruction}/>}
                {!task.initiator&&<Button
                  className={css.iconButton}
                  aria-label={t('editResend')}
                  title={t('editResend')}
                  onClick={() => onEdit(task)}
                >
                  <Icon name="edit" size={15} />
                </Button>}
                {!handoff&&promptTime&&<time className={css.messageTime} dateTime={new Date(promptAt).toISOString()} tabIndex={0} data-timeline-tooltip={timelineFullTime(promptAt)} aria-label={timelineFullTime(promptAt)}>{promptTime}</time>}
              </div>
            </article>
            {item.turn.attempts.length>0&&<details className="th-attempt-history" data-testid="attempt-history"><summary data-chat-disclosure>{t('previousAttempts')} · {item.turn.attempts.length}</summary>{item.turn.attempts.map(attempt=><details key={attempt.attempt} data-attempt-history={attempt.attempt}><summary data-chat-disclosure>{t('attemptResult').replace('{count}',String(attempt.attempt))} · {t(attempt.status)}</summary><CreditNotice notice={task.creditNotice}/><MessageText role="user" attempt={attempt.attempt} text={task.prompt} gameTemplate={task.gameTemplate} inlineContents={task.inlineContents} onSession={onBranch} videoSettings={task.videoSettings} targetRequest={task.executionTargetRequest}/><div data-message-role="assistant" data-message-attempt={attempt.attempt}><CreditNotice notice={attempt.answerCreditNotice}/><ChatMarkdown text={attempt.answer} incomplete={attempt.status!=='succeeded'&&attempt.status!=='approved'}/></div>{attempt.searchSources&&<SearchSourcesTrigger metadata={attempt.searchSources.metadata} onOpen={()=>onSearchSources(task.id,attempt.attempt,attempt.searchSources!.eventId)}/>}<AttachmentList files={attempt.files} onPreview={(file,trigger)=>openTurnAttachment(task.id,attempt.attempt,file,trigger,'reply')}/>{attempt.trace.map(trace=><details key={trace.id}><summary data-chat-disclosure>{trace.title}{trace.status?' · '+t(trace.status):''}</summary><CreditNotice notice={trace.creditNotice}/><pre>{trace.output}</pre></details>)}{attempt.artifact&&<button type="button" onClick={()=>onReference(attempt.reference!)}>{attempt.artifact.title} · v{attempt.artifact.version}</button>}</details>)}</details>}
            <article data-assistant-message className={css.assistant}>
              <header>
                <span className={css.avatar} style={{ color: bot?.color }}>
                  <Icon name="sparkles" size={18} />
                </span>
                <strong>{handoff?bot?.name:t('assistantName')}</strong>

                {task.attempt > 1 && <span className={css.attempt}>{t('attempt')} {task.attempt}</span>}
              </header>
              <TurnContent turn={item.turn} dark={dark} onDetails={()=>onDetails(task.id)} onFiles={()=>onFiles(task.id)} onTool={(id,jobPanel)=>onTool(task.id,id,jobPanel)} onWorkCard={(eventId,action)=>onWorkCard(task.id,task.attempt,eventId,action)} onNavigate={id=>controller.current?.navigateToTurn(id)} onBranch={onBranch} onPreview={(file,trigger)=>openTurnAttachment(task.id,task.attempt,file,trigger,'reply')} onReference={onReference} onFollowup={onFollowup} onLinkOpen={(blockId,trigger)=>onLinkOpen(task.id,task.attempt,blockId,trigger)} onTrySkill={onTrySkill} onQuoteFile={(file,prompt)=>onQuoteFile(task.id,task.attempt,file,prompt)} onShareFile={file=>onShareFile(task.id,task.attempt,file)} canShareFile={file=>canShareFile(task.id,task.attempt,file)} onSaveFile={file=>onSaveFile(task.id,task.attempt,file)} saveFileState={file=>saveFileState(task.id,task.attempt,file)} renderContent={renderContent} renderAfter={settled=><>
              {settled&&item.turn.showWebsiteSuggestion&&<WebsiteSuggestion onCreate={prompt=>onCreateReply(task.id,prompt,false)}/>}
              {(activity.state==='stopped'||activity.state==='waiting'&&activity.summary!=='waitingAnswer'&&task.pausedAt===undefined||activity.state==='failed'&&!item.turn.isLatest)&&<div className={css.turnStatus} data-testid={activity.state==='failed'?'turn-failure-hint':activity.state==='stopped'?'turn-stop-hint':'turn-wait-hint'}>
                <span className={css.turnStatusIcon} data-testid="turn-stop-hint-icon"><Icon name="info" size={16}/></span>
                <span className={css.turnStatusText} data-testid={activity.state==='failed'?'turn-failure-hint-text':activity.state==='stopped'?'turn-stop-hint-text':'turn-wait-hint-text'}>{t(activity.state==='failed'?'turnFailedHint':activity.state==='stopped'?'turnStoppedHint':'turnWaitingHint')}</span>
                {item.turn.isLatest&&activity.state==='stopped'&&<Button className={css.turnStatusAction} data-testid="turn-continue" onClick={onContinue}>{t('turnContinue')}</Button>}
              </div>}
              {item.turn.recovery&&<button className={css.recoveryLink} onClick={()=>controller.current?.navigateToTurn(item.turn.recovery!.id)}>{t('recoveryContinued')} →</button>}
              <div className={css.messageActions} data-response-actions data-latest={item.turn.isLatest||undefined}>
                {item.turn.isLatest&&complete&&settled&&item.turn.delivery.hasFinalMessage&&<span className={css.completion} role="status" data-testid="turn-completion"><Icon name="check" size={14}/>{t('taskExecutionComplete')}</span>}
                {response&&item.turn.resultActions&&<CopyButton value={response} label={t('copyAnswer')} notify={notify}/>}
                {complete&&settled&&response&&<MessageActions key={task.id+':'+task.attempt} attempt={task.attempt} reaction={task.reaction} feedback={task.responseFeedback} canReact={canReactToSurvey(task.responseSurvey)} onReact={reaction=>onReact(task.id,reaction)} onFeedback={feedback=>onResponseFeedback(task.id,feedback)} forkWorkspace={task.forkWorkspace} onFork={item.turn.resultActions?strategy=>onFork(task.id,response,strategy):undefined} onWebsiteSettings={item.turn.resultActions&&item.turn.forkWebsite?()=>onWebsiteSettings(item.turn.forkWebsite!):undefined} onStartAgent={item.turn.showReplyCreate&&item.turn.resultActions?()=>onStartAgent(task.id,response):undefined}/>}
                {settled&&item.turn.showReplyCreate&&<ReplyCreate onCreate={prompt=>onCreateReply(task.id,prompt,true)}/>}
                {complete&&settled&&completedAt&&<time className={css.messageTime} dateTime={new Date(activity.completedAt!).toISOString()} tabIndex={0} data-timeline-tooltip={timelineFullTime(activity.completedAt!)} aria-label={timelineFullTime(activity.completedAt!)}>{completedAt}</time>}
              </div>
              {settled&&item.turn.showResponseSurvey&&task.responseSurvey&&<ResponseSurvey key={task.id+':survey:'+task.attempt} survey={task.responseSurvey} onAction={command=>onResponseSurvey(task.id,task.attempt,command)}/>}
              {item.turn.searchSources&&<SearchSourcesTrigger metadata={item.turn.searchSources.metadata} onOpen={()=>onSearchSources(task.id,task.attempt,item.turn.searchSources!.eventId)}/>}
              {item.turn.showSources&&<details className={css.turnSources} data-testid="turn-sources"><summary aria-label={t('contextReferences')+' · '+sources.length}><Icon name="paperclip" size={14}/><span>{t('contextReferences')}</span><small>{sources.length}</small><Icon name="down" size={12}/></summary><ul>{sources.map(reference=><li key={reference.id}><button onClick={()=>onReference(reference)} title={reference.summary}><span>{referenceLabel(reference)}</span><Icon name="chevron" size={13}/></button></li>)}</ul></details>}
              {item.turn.showFollowups&&settled&&<section className={css.followups} data-testid="turn-followups" role="group">{followups.slice(0,3).map(suggestion=><button type="button" key={suggestion.id} data-followup-id={suggestion.id} data-followup-prompt={suggestion.prompt} onClick={()=>applySuggestion(suggestion.id,suggestion.prompt)}><Icon name={suggestion.commandType==='slides'?'briefcase':'activity'} size={16}/><span data-testid="suggestion-text">{suggestion.prompt}</span><span className={css.suggestionArrow} data-testid="suggestion-arrow"><Icon name="forward" size={16}/></span></button>)}</section>}
              </>}/>
            </article>
          </section>
        )

  }
  return (
    <div
      ref={root}
      className={css.transcript}
      role="region"
      aria-label={t('chat')}
      data-testid="chat-transcript"
      data-reading-scope={scope+':'+(turns.at(-1)?.task.id??'messages')}
    >
      {chapters.length>0&&<ConversationOutline chapters={chapters} activeId={navigation?.activeId} onNavigate={id=>controller.current?.navigateToTurn(id)}/>}
      <TurnNavigator scope={scope} items={timelineSummaries(timeline)} state={navigation} onNavigate={id=>controller.current?.navigateToTurn(id)} onLatest={()=>controller.current?.jump()}/>
      {range.start>0&&<button type="button" className={css.historyLoad} data-history-load="earlier" onClick={()=>void controller.current?.load('earlier')}>{t('chatEarlier')}</button>}
      {entries.map(entry=>entry.kind==='group'?<div key={entry.id} className={css.contributionGroup} data-testid="collaboration-group" data-owner-id={entry.ownerId}>
       <div className={css.contributionLinks}><strong>{t('collaborationResult')}</strong>{entry.members.map(item=><button key={item.id} onClick={()=>controller.current?.navigateToTurn(item.id)}>{item.turn.bot?.name} · {item.turn.task.title}</button>)}</div>
       <details data-chat-group open={entry.expanded||undefined}><summary data-chat-disclosure>{t('collaborationProcess')} · {entry.members.length}</summary>{entry.members.map(renderItem)}</details>
      </div>:renderItem(entry))}
      {range.end<history.entries().length&&<button type="button" className={css.historyLoad} data-history-load="later" onClick={()=>void controller.current?.load('later')}>{t('chatLater')}</button>}
      <AttachmentPreview file={attachment} onClose={()=>{setAttachment(null);requestAnimationFrame(()=>{if(attachmentTrigger.current?.isConnected)attachmentTrigger.current.focus({preventScroll:true})})}}/>
      {latest && (
        <Button className={css.latest} data-testid="chat-latest" aria-label={t('chatLatest')} title={t('chatLatest')} onClick={() => controller.current?.jump()}>
          <Icon name="down" size={15} />
        </Button>
      )}
    </div>
  )
}
