import {ChatMarkdown} from './ChatMarkdown'
import {bindConversationTools,requestConversationLocate,replayConversationLocate} from '../../../../../packages/demo/browser/conversation-tools'
import {conversationSearchDocuments} from '../../../../../packages/demo/conversation/search'
import {taskAtAttempt} from '../../../../../packages/demo/conversation/attempts'
import {useChatHistory} from './useChatHistory'
import {MessageActions} from './MessageActions'
import { Button } from '@deepseek-ai/dsh-client-ui-primitives'
import { useEffect,useLayoutEffect,useRef,useState,type ReactNode } from 'react'
import { conversationChapters,timelineSummaries,type ConversationContent,type ConversationTimeline,type presentConversation } from '../../../../../packages/demo/conversation/presentation'
import { text as t } from '../../../../../packages/demo/i18n'
import type { ChatNavigationState } from '../../../../../packages/demo/web-ui'
import { copyBrowserText,followChatTranscript } from '../../../../../packages/demo/web-ui'
import type {Task} from '../../../../../packages/demo/model'
import { Icon } from '../../ui/Icon'
import {messageReference,referenceLabel,type ContextReference} from '../../../../../packages/demo/conversation/context'
import {ReferenceList} from './ReferenceList'
import { AttachmentList } from './AttachmentList'
import css from './Chat.module.css'
import {MessageText} from './MessageText'
import {AttachmentPreview} from './AttachmentPreview'
import {TurnContent} from './TurnContent'
import {applySuggestion} from '../../../../../packages/demo/composer-suggestion'
import type {ChatAttachment} from '../../../../../packages/demo/attachments'
import { TurnNavigator } from './TurnNavigator'
import {ConversationOutline} from './ConversationOutline'



const completionTimeFormat=new Intl.DateTimeFormat('zh-CN',{hour:'2-digit',minute:'2-digit',hour12:false})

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
export function ChatTranscript({
  turns,
  timeline,
  scope,
  dark,
  onEdit,
  notify,
  renderContent,
  onReference,
  onQuote,
  onBranch,
  onFollowup,
  onFork,
  onReact,
  onStartAgent,
  onDetails,
  onTool,
  onContinue,
}: {
  turns: ReturnType<typeof presentConversation>['turns']
  timeline:ConversationTimeline
  scope:string
  dark:boolean
  onEdit: (task: Task) => void
  notify: (value: string) => void
  onBranch:(taskId:string)=>void
  onQuote:(reference:ContextReference)=>void
  onReference:(reference:ContextReference)=>void
  onFollowup:(prompt:string)=>void
  onFork:(taskId:string,response:string)=>void
  onReact:(taskId:string,reaction:'up'|'down')=>void
  onStartAgent:(taskId:string,response:string)=>void
  onTool:(taskId:string,itemId:string)=>void
  onDetails:(taskId:string)=>void
  onContinue:()=>void
  renderContent: (content:ConversationContent,taskId:string)=>ReactNode
}) {
  const root = useRef<HTMLDivElement>(null),
    controller = useRef<ReturnType<typeof followChatTranscript>>()
  const [navigation,setNavigation]=useState<ChatNavigationState>()
  const [latest, setLatest] = useState(false)
  const [attachment,setAttachment]=useState<ChatAttachment|null>(null)
  const attachmentTrigger=useRef<HTMLElement|null>(null)
  const openAttachment=(file:ChatAttachment,trigger?:HTMLElement)=>{attachmentTrigger.current=trigger??(document.activeElement as HTMLElement|null);setAttachment(file)}
  const {entries,range,history}=useChatHistory(timeline,scope+':'+(turns.at(-1)?.task.id??'messages'))
  useEffect(() => {
    const node = root.current
    if (!node) return
    controller.current = followChatTranscript(node, (following) => setLatest(!following),setNavigation,history)
    return () => controller.current?.dispose()
  }, [history])
  const live=useRef({timeline,onQuote,notify});useLayoutEffect(()=>{live.current={timeline,onQuote,notify}},[timeline,onQuote,notify])
  useEffect(()=>{if(!root.current||!controller.current)return;return bindConversationTools(root.current,{scope,controller:controller.current,documents:()=>conversationSearchDocuments(live.current.timeline),notice:message=>live.current.notify(message),quote:(document,range)=>{const item=live.current.timeline.find(item=>item.id===document.turnId);if(item?.kind!=='turn')return;const task=taskAtAttempt(item.turn.task,document.attempt);if(task)live.current.onQuote(messageReference(scope,task,document.role,range))}})},[scope,history])
  const chapters=conversationChapters(timeline)
  const turnIds=timeline.map(item=>item.id).join('|')
  useEffect(()=>{controller.current?.refresh();replayConversationLocate(scope)},[turnIds,scope])
  const renderItem=(item:ConversationTimeline[number])=>{
        if(item.kind==='message'){
          const human=item.author.kind==='human'&&item.author.id==='member'
          return <section key={item.id} data-turn-id={item.id} className={css.turn}><article className={human?css.user:css.assistant} data-message-id={item.id}>
            <header className={human?css.visuallyHidden:undefined}>{item.author.id!=='member'&&<span className={css.avatar}>{item.author.name[0]}</span>}<strong>{item.author.name}</strong>{item.message.recipient&&<small> → {item.message.recipient.name}</small>}</header>
            {human?<div className={css.userBubble} data-testid="human-message-bubble"><MessageText role="user" attempt={0} text={item.message.content} resources={{attachments:item.message.attachments,references:item.message.references}} onResource={(resource,trigger)=>resource.kind==='attachment'?openAttachment(resource.file,trigger):onReference(resource.reference)}/><ReferenceList presentation="message" references={item.message.references??[]} onOpen={onReference}/></div>:<><MessageText role="user" attempt={0} text={item.message.content} resources={{attachments:item.message.attachments,references:item.message.references}} onResource={(resource,trigger)=>resource.kind==='attachment'?openAttachment(resource.file,trigger):onReference(resource.reference)}/><ReferenceList presentation="message" references={item.message.references??[]} onOpen={onReference}/></>}
            <AttachmentList files={item.message.attachments??[]} onPreview={openAttachment}/>
            <div className={css.messageActions}>{human&&<time className={css.messageTime} dateTime={new Date(item.message.created).toISOString()}>{completionTimeFormat.format(item.message.created)}</time>}<CopyButton value={item.message.content} label={t('copyPrompt')} notify={notify}/></div>
          </article></section>
        }
        const {task,bot,response,busy,activity,sources,followups}=item.turn
        const complete=task.status==='succeeded'||task.status==='approved'
        const completedAt=activity.completedAt?completionTimeFormat.format(activity.completedAt):''
        const handoff=task.initiator?.kind==='bot'
        const promptTime=task.started?completionTimeFormat.format(task.started):''
        return (
          <section
            className={css.turn}
            key={task.id}
            data-turn-id={task.id}
            data-state={activity.paused ? 'paused' : busy ? 'streaming' : task.status}
            data-latest={item.turn.isLatest?'true':undefined}
          >
            {task.branch&&<div className="th-branch-origin"><span>{t('branchContext')} · {t('branchCount').replace('{count}',String(task.branch.turns.length))}</span><button type="button" onClick={()=>{requestConversationLocate({scope:task.branch!.conversationId,turnId:task.branch!.taskId,role:'user',attempt:task.branch!.turns.at(-1)!.attempt});onBranch(task.branch!.taskId)}}>{task.branch.title} ↗</button></div>}
            {task.milestone&&<header className={css.milestone} data-testid="project-milestone"><h3>{task.milestone.title}</h3><p>{task.milestone.summary}</p>{task.milestone.plan&&<details><summary data-chat-disclosure>{t('projectStagePlan')} · v{task.milestone.plan.revision}</summary><ol>{task.milestone.plan.items.map(value=><li key={value}>{value}</li>)}</ol></details>}</header>}
            <article data-user-message className={handoff?css.handoff:css.user} data-initiator={task.initiator?.kind}>
              <header className={handoff?undefined:css.visuallyHidden}>
                <strong>{task.initiator?.name??t('member')}</strong>{task.initiator&&<small> → {bot?.name}</small>}
                {task.attempt > 1 && <span>{t('attempt')} {task.attempt}</span>}
              </header>
              {handoff ? <><MessageText role="user" attempt={task.attempt} text={task.prompt} resources={{attachments:task.attachments,references:task.references}} onResource={(resource,trigger)=>resource.kind==='attachment'?openAttachment(resource.file,trigger):onReference(resource.reference)}/><ReferenceList presentation="message" references={task.references??[]} onOpen={onReference}/></> : <div className={css.userBubble} data-testid="user-bubble"><MessageText role="user" attempt={task.attempt} text={task.prompt} resources={{attachments:task.attachments,references:task.references}} onResource={(resource,trigger)=>resource.kind==='attachment'?openAttachment(resource.file,trigger):onReference(resource.reference)}/><ReferenceList presentation="message" references={task.references??[]} onOpen={onReference}/></div>}
              <AttachmentList files={task.attachments ?? []} onPreview={openAttachment}/>
              <div className={css.messageActions}>
                {!handoff&&promptTime&&<time className={css.messageTime} dateTime={new Date(task.started!).toISOString()}>{promptTime}</time>}
                <CopyButton value={task.prompt} label={t('copyPrompt')} notify={notify} />
                {!task.initiator&&<Button
                  className={css.iconButton}
                  aria-label={t('editResend')}
                  title={t('editResend')}
                  onClick={() => onEdit(task)}
                >
                  <Icon name="edit" size={15} />
                </Button>}
              </div>
            </article>
            {item.turn.attempts.length>0&&<details className="th-attempt-history" data-testid="attempt-history"><summary data-chat-disclosure>{t('previousAttempts')} · {item.turn.attempts.length}</summary>{item.turn.attempts.map(attempt=><details key={attempt.attempt} data-attempt-history={attempt.attempt}><summary data-chat-disclosure>{t('attemptResult').replace('{count}',String(attempt.attempt))} · {t(attempt.status)}</summary><MessageText role="user" attempt={attempt.attempt} text={task.prompt}/><div data-message-role="assistant" data-message-attempt={attempt.attempt}><ChatMarkdown text={attempt.answer} incomplete={attempt.status!=='succeeded'&&attempt.status!=='approved'}/></div><AttachmentList files={attempt.files} onPreview={openAttachment}/>{attempt.trace.map(trace=><details key={trace.id}><summary data-chat-disclosure>{trace.title}{trace.status?' · '+t(trace.status):''}</summary><pre>{trace.output}</pre></details>)}{attempt.artifact&&<button type="button" onClick={()=>onReference(attempt.reference!)}>{attempt.artifact.title} · v{attempt.artifact.version}</button>}</details>)}</details>}
            <article data-assistant-message className={css.assistant}>
              <header>
                <span className={css.avatar} style={{ color: bot?.color }}>
                  <Icon name="sparkles" size={18} />
                </span>
                <strong>{handoff?bot?.name:t('assistantName')}</strong>

                {task.attempt > 1 && <span className={css.attempt}>{t('attempt')} {task.attempt}</span>}
              </header>
              <TurnContent turn={item.turn} dark={dark} onDetails={()=>onDetails(task.id)} onTool={id=>onTool(task.id,id)} onNavigate={id=>controller.current?.navigateToTurn(id)} onPreview={openAttachment} onReference={onReference} renderContent={renderContent} renderAfter={settled=><>
              {(activity.state==='stopped'||activity.state==='waiting'&&activity.summary!=='waitingAnswer'&&task.pausedAt===undefined||activity.state==='failed'&&!item.turn.isLatest)&&<div className={css.turnStatus} data-testid={activity.state==='failed'?'turn-failure-hint':activity.state==='stopped'?'turn-stop-hint':'turn-wait-hint'}>
                <span className={css.turnStatusIcon} data-testid="turn-stop-hint-icon"><Icon name="info" size={16}/></span>
                <span className={css.turnStatusText} data-testid={activity.state==='failed'?'turn-failure-hint-text':activity.state==='stopped'?'turn-stop-hint-text':'turn-wait-hint-text'}>{t(activity.state==='failed'?'turnFailedHint':activity.state==='stopped'?'turnStoppedHint':'turnWaitingHint')}</span>
                {item.turn.isLatest&&activity.state==='stopped'&&<Button className={css.turnStatusAction} data-testid="turn-continue" onClick={onContinue}>{t('turnContinue')}</Button>}
              </div>}
              {item.turn.recovery&&<button className={css.recoveryLink} onClick={()=>controller.current?.navigateToTurn(item.turn.recovery!.id)}>{t('recoveryContinued')} →</button>}
              <div className={css.messageActions} data-response-actions data-latest={item.turn.isLatest||undefined}>
                {complete&&settled&&item.turn.isLatest&&item.turn.delivery.hasFinalMessage&&<span className={css.completion} role="status" data-testid="turn-completion"><Icon name="check" size={14}/>{t(activity.visible?'taskExecutionComplete':'answerComplete')}</span>}
                {response&&item.turn.resultActions&&<CopyButton value={response} label={t('copyAnswer')} notify={notify}/>}
                {complete&&settled&&response&&<MessageActions reaction={task.reaction} onReact={reaction=>onReact(task.id,reaction)} onFork={item.turn.resultActions?()=>onFork(task.id,response):undefined} onStartAgent={task.chatOnly&&item.turn.isLatest&&item.turn.resultActions?()=>onStartAgent(task.id,response):undefined}/>}
                {complete&&settled&&completedAt&&<time className={css.messageTime} dateTime={new Date(activity.completedAt!).toISOString()}>{completedAt}</time>}
              </div>
              {item.turn.showSources&&<details className={css.turnSources} data-testid="turn-sources"><summary aria-label={t('chatSourcesCount')+' · '+sources.length}><Icon name="paperclip" size={14}/><span>{t('chatSourcesCount')}</span><small>{sources.length}</small><Icon name="down" size={12}/></summary><ul>{sources.map(reference=><li key={reference.id}><button onClick={()=>onReference(reference)} title={reference.summary}><span>{referenceLabel(reference)}</span><Icon name="chevron" size={13}/></button></li>)}</ul></details>}
              {item.turn.showFollowups&&settled&&<section className={css.followups} data-testid="turn-followups" role="group">{followups.slice(0,3).map(suggestion=><button type="button" key={suggestion.id} data-followup-id={suggestion.id} data-followup-prompt={suggestion.prompt} onClick={()=>applySuggestion(suggestion.id,suggestion.prompt)}><Icon name="activity" size={16}/><span data-testid="suggestion-text">{suggestion.prompt}</span><span className={css.suggestionArrow} data-testid="suggestion-arrow"><Icon name="forward" size={16}/></span></button>)}</section>}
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
      <div data-conversation-tools/>
      {chapters.length>0&&<ConversationOutline chapters={chapters} activeId={navigation?.activeId} onNavigate={id=>controller.current?.navigateToTurn(id)}/>}
      <TurnNavigator scope={scope} items={timelineSummaries(timeline)} state={navigation} onNavigate={id=>controller.current?.navigateToTurn(id)} onLatest={()=>controller.current?.jump()}/>
      {range.start>0&&<button type="button" className={css.historyLoad} data-history-load="earlier" onClick={()=>void controller.current?.load('earlier')}>{t('chatEarlier')}</button>}
      {entries.map(entry=>entry.kind==='group'?<div key={entry.id} className={css.contributionGroup} data-testid="collaboration-group" data-owner-id={entry.ownerId}>
       <div className={css.contributionLinks}><strong>{t('collaborationResult')}</strong>{entry.members.map(item=><button key={item.id} onClick={()=>controller.current?.navigateToTurn(item.id)}>{item.turn.bot?.name} · {item.turn.task.title}</button>)}</div>
       <details data-chat-group open={entry.expanded||undefined}><summary data-chat-disclosure>{t('collaborationProcess')} · {entry.members.length}</summary>{entry.members.map(renderItem)}</details>
      </div>:renderItem(entry))}
      {range.end<history.entries().length&&<button type="button" className={css.historyLoad} data-history-load="later" onClick={()=>void controller.current?.load('later')}>{t('chatLater')}</button>}
      <AttachmentPreview file={attachment} onClose={()=>{setAttachment(null);requestAnimationFrame(()=>attachmentTrigger.current?.focus())}}/>
      {latest && (
        <Button className={css.latest} data-testid="chat-latest" onClick={() => controller.current?.jump()}>
          <Icon name="down" size={15} />
          {t('chatLatest')}
        </Button>
      )}
    </div>
  )
}
