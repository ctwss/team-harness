import {useChatHistory} from './useChatHistory'
import {MessageActions} from './MessageActions'
import { Button } from '@deepseek-ai/dsh-client-ui-primitives'
import { useEffect,useRef,useState,type ReactNode } from 'react'
import { conversationChapters,timelineSummaries,type ConversationContent,type ConversationTimeline,type presentConversation } from '../../../../../packages/demo/conversation/presentation'
import { text as t } from '../../../../../packages/demo/i18n'
import type { ChatNavigationState } from '../../../../../packages/demo/web-ui'
import { copyBrowserText,followChatTranscript } from '../../../../../packages/demo/web-ui'
import type {Task} from '../../../../../packages/demo/model'
import { Icon } from '../../ui/Icon'
import {referenceLabel,type ContextReference} from '../../../../../packages/demo/conversation/context'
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
  const chapters=conversationChapters(timeline)
  const turnIds=timeline.map(item=>item.id).join('|')
  useEffect(()=>controller.current?.refresh(),[turnIds])
  const renderItem=(item:ConversationTimeline[number])=>{
        if(item.kind==='message'){
          const human=item.author.kind==='human'&&item.author.id==='member'
          return <section key={item.id} data-turn-id={item.id} className={css.turn}><article className={human?css.user:css.assistant} data-message-id={item.id}>
            <header className={human?css.visuallyHidden:undefined}>{item.author.id!=='member'&&<span className={css.avatar}>{item.author.name[0]}</span>}<strong>{item.author.name}</strong>{item.message.recipient&&<small> → {item.message.recipient.name}</small>}</header>
            {human?<div className={css.userBubble} data-testid="human-message-bubble"><MessageText text={item.message.content} resources={{attachments:item.message.attachments,references:item.message.references}} onResource={(resource,trigger)=>resource.kind==='attachment'?openAttachment(resource.file,trigger):onReference(resource.reference)}/><ReferenceList presentation="message" references={item.message.references??[]} onOpen={onReference}/></div>:<><MessageText text={item.message.content} resources={{attachments:item.message.attachments,references:item.message.references}} onResource={(resource,trigger)=>resource.kind==='attachment'?openAttachment(resource.file,trigger):onReference(resource.reference)}/><ReferenceList presentation="message" references={item.message.references??[]} onOpen={onReference}/></>}
            <AttachmentList files={item.message.attachments??[]} onPreview={openAttachment}/>
            <div className={css.messageActions}>{human&&<time className={css.messageTime} dateTime={new Date(item.message.created).toISOString()}>{completionTimeFormat.format(item.message.created)}</time>}<CopyButton value={item.message.content} label={t('copyPrompt')} notify={notify}/></div>
          </article></section>
        }
        const {task,bot,response,busy,statusLabel,activity,sources,followups}=item.turn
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
            {task.milestone&&<header className={css.milestone} data-testid="project-milestone"><h3>{task.milestone.title}</h3><p>{task.milestone.summary}</p>{task.milestone.plan&&<details><summary data-chat-disclosure>{t('projectStagePlan')} · v{task.milestone.plan.revision}</summary><ol>{task.milestone.plan.items.map(value=><li key={value}>{value}</li>)}</ol></details>}</header>}
            <article data-user-message className={handoff?css.handoff:css.user} data-initiator={task.initiator?.kind}>
              <header className={handoff?undefined:css.visuallyHidden}>
                <strong>{task.initiator?.name??t('member')}</strong>{task.initiator&&<small> → {bot?.name}</small>}
                {task.attempt > 1 && <span>{t('attempt')} {task.attempt}</span>}
              </header>
              {handoff ? <><MessageText text={task.prompt} resources={{attachments:task.attachments,references:task.references}} onResource={(resource,trigger)=>resource.kind==='attachment'?openAttachment(resource.file,trigger):onReference(resource.reference)}/><ReferenceList presentation="message" references={task.references??[]} onOpen={onReference}/></> : <div className={css.userBubble} data-testid="user-bubble"><MessageText text={task.prompt} resources={{attachments:task.attachments,references:task.references}} onResource={(resource,trigger)=>resource.kind==='attachment'?openAttachment(resource.file,trigger):onReference(resource.reference)}/><ReferenceList presentation="message" references={task.references??[]} onOpen={onReference}/></div>}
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
            <article data-assistant-message className={css.assistant}>
              <header>
                <span className={css.avatar} style={{ color: bot?.color }}>
                  <Icon name="sparkles" size={18} />
                </span>
                <strong>{handoff?bot?.name:t('assistantName')}</strong>

                {task.attempt > 1 && <span className={css.attempt}>{t('attempt')} {task.attempt}</span>}
              </header>
              <TurnContent turn={item.turn} dark={dark} onDetails={()=>onDetails(task.id)} onTool={id=>onTool(task.id,id)} onNavigate={id=>controller.current?.navigateToTurn(id)} onPreview={openAttachment} onReference={onReference} renderContent={renderContent}/>
              {(activity.state==='stopped'||activity.state==='waiting'&&activity.summary!=='waitingAnswer'||activity.state==='failed')&&<div className={css.turnStatus} data-testid={activity.state==='failed'?'turn-failure-hint':activity.state==='stopped'?'turn-stop-hint':'turn-wait-hint'}>
                <span className={css.turnStatusIcon} data-testid="turn-stop-hint-icon"><Icon name="info" size={16}/></span>
                <span className={css.turnStatusText} data-testid={activity.state==='failed'?'turn-failure-hint-text':activity.state==='stopped'?'turn-stop-hint-text':'turn-wait-hint-text'}>{t(activity.state==='failed'?'turnFailedHint':activity.state==='stopped'?'turnStoppedHint':'turnWaitingHint')}</span>
                {item.turn.isLatest&&activity.state==='stopped'&&<Button className={css.turnStatusAction} data-testid="turn-continue" onClick={onContinue}>{t('turnContinue')}</Button>}
              </div>}
              {item.turn.recovery&&<button className={css.recoveryLink} onClick={()=>controller.current?.navigateToTurn(item.turn.recovery!.id)}>{t('recoveryContinued')} →</button>}
              <div className={css.messageActions} data-response-actions data-latest={item.turn.isLatest||undefined}>
                {response && item.turn.resultActions && <CopyButton value={response} label={t('copyAnswer')} notify={notify} />}
                {complete&&response&&<MessageActions reaction={task.reaction} onReact={reaction=>onReact(task.id,reaction)} onFork={item.turn.resultActions?()=>onFork(task.id,response):undefined} onStartAgent={task.chatOnly&&item.turn.isLatest&&item.turn.resultActions?()=>onStartAgent(task.id,response):undefined}/>}
                {complete&&item.turn.isLatest&&!activity.visible&&<span className={css.completion} role="status" data-testid="turn-completion">{t('chatCompletedShort')}{activity.durationSeconds!==undefined?` · ${activity.durationSeconds}s`:''}</span>}
                {(task.status==='failed'||task.status==='cancelled'||task.pausedAt!==undefined)&&<span className={css.attention} role="status">{t(statusLabel)}{completedAt?` · ${completedAt}`:''}</span>}
              </div>
              {item.turn.showSources&&<details className={css.turnSources} data-testid="turn-sources"><summary aria-label={t('chatSourcesCount')+' · '+sources.length}><Icon name="paperclip" size={14}/><span>{t('chatSourcesCount')}</span><small>{sources.length}</small><Icon name="down" size={12}/></summary><ul>{sources.map(reference=><li key={reference.id}><button onClick={()=>onReference(reference)} title={reference.summary}><span>{referenceLabel(reference)}</span><Icon name="chevron" size={13}/></button></li>)}</ul></details>}
              {item.turn.showFollowups&&<section className={css.followups} data-testid="turn-followups" role="group"><button key={followups[0]?.id} data-followup-id={followups[0]?.id} data-followup-prompt={followups[0]?.prompt} onClick={()=>applySuggestion(followups[0]!.id,followups[0]!.prompt)}><span data-testid="suggestion-text">{followups[0]?.prompt}</span><span className={css.suggestionArrow} data-testid="suggestion-arrow"><Icon name="forward" size={16}/></span></button>{followups.slice(1,2).map(item=><button key={item.id} data-followup-id={item.id} data-followup-prompt={item.prompt} onClick={()=>applySuggestion(item.id,item.prompt)}><span data-testid="suggestion-text">{item.prompt}</span><span className={css.suggestionArrow} data-testid="suggestion-arrow"><Icon name="forward" size={16}/></span></button>)}{followups.length>2&&<details className={css.moreSuggestions}><summary data-chat-disclosure>{t('moreSuggestions')}</summary>{followups.slice(2).map(item=><button type="button" key={item.id} data-followup-id={item.id} data-followup-prompt={item.prompt} onClick={()=>applySuggestion(item.id,item.prompt)}><span data-testid="suggestion-text">{item.prompt}</span><Icon name="forward" size={16}/></button>)}</details>}</section>}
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
