import { Button,MarkdownText } from '@deepseek-ai/dsh-client-ui-primitives'
import { useEffect,useRef,useState,type ReactNode } from 'react'
import { conversationChapters,conversationEntries,timelineSummaries,type ConversationContent,type ConversationTimeline,type presentConversation } from '../../../../../packages/demo/conversation/presentation'
import { text as t } from '../../../../../packages/demo/i18n'
import type { ChatNavigationState } from '../../../../../packages/demo/web-ui'
import { copyBrowserText,followChatTranscript } from '../../../../../packages/demo/web-ui'
import type {Task} from '../../../../../packages/demo/model'
import { Icon } from '../../ui/Icon'
import { markdownLabels } from '../../ui/markdown-labels'
import {referenceLabel,type ContextReference} from '../../../../../packages/demo/conversation/context'
import {ReferenceList} from './ReferenceList'
import { AttachmentList } from './AttachmentList'
import css from './Chat.module.css'
import {MessageText} from './MessageText'
import {AttachmentPreview} from './AttachmentPreview'
import type {ChatAttachment} from '../../../../../packages/demo/attachments'
import { TaskActivity } from './TaskActivity'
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
      <Icon name={copied ? 'check' : 'copy'} size={15} />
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
  renderContent: (content:ConversationContent,taskId:string)=>ReactNode
}) {
  const root = useRef<HTMLDivElement>(null),
    controller = useRef<ReturnType<typeof followChatTranscript>>()
  const [navigation,setNavigation]=useState<ChatNavigationState>()
  const [latest, setLatest] = useState(false)
  const [attachment,setAttachment]=useState<ChatAttachment|null>(null)
  useEffect(() => {
    const node = root.current
    if (!node) return
    controller.current = followChatTranscript(node, (following) => setLatest(!following),setNavigation)
    return () => controller.current?.dispose()
  }, [])
  const chapters=conversationChapters(timeline)
  const turnIds=timeline.map(item=>item.id).join('|')
  useEffect(()=>controller.current?.refresh(),[turnIds])
  const renderItem=(item:ConversationTimeline[number])=>{
        if(item.kind==='message'){
          const human=item.author.kind==='human'&&item.author.id==='member'
          return <section key={item.id} data-turn-id={item.id} className={css.turn}><article className={human?css.user:css.assistant} data-message-id={item.id}>
            <header className={human?css.visuallyHidden:undefined}>{item.author.id!=='member'&&<span className={css.avatar}>{item.author.name[0]}</span>}<strong>{item.author.name}</strong>{item.message.recipient&&<small> → {item.message.recipient.name}</small>}</header>
            {human?<div className={css.userBubble}><MessageText text={item.message.content}/><ReferenceList references={item.message.references??[]} onOpen={onReference}/><AttachmentList files={item.message.attachments??[]} onPreview={setAttachment}/></div>:<><MessageText text={item.message.content}/><ReferenceList references={item.message.references??[]} onOpen={onReference}/><AttachmentList files={item.message.attachments??[]} onPreview={setAttachment}/></>}
            <div className={css.messageActions}>{human&&<time className={css.messageTime} dateTime={new Date(item.message.created).toISOString()}>{completionTimeFormat.format(item.message.created)}</time>}<CopyButton value={item.message.content} label={t('copyPrompt')} notify={notify}/></div>
          </article></section>
        }
        const {task,bot,response,busy,generating,statusLabel,contents,activity,machine,provider,sources,followups}=item.turn
        const complete=task.status==='succeeded'||task.status==='approved'
        const completedAt=activity.completedAt?completionTimeFormat.format(activity.completedAt):''
        const handoff=task.initiator?.kind==='bot'
        const promptTime=task.started?completionTimeFormat.format(task.started):''
        return (
          <section
            className={css.turn}
            key={task.id}
            data-turn-id={task.id}
            data-state={task.pausedAt !== undefined && busy ? 'paused' : busy ? 'streaming' : task.status}
          >
            {task.milestone&&<header className={css.milestone} data-testid="project-milestone"><h3>{task.milestone.title}</h3><p>{task.milestone.summary}</p>{task.milestone.plan&&<details><summary data-chat-disclosure>{t('projectStagePlan')} · v{task.milestone.plan.revision}</summary><ol>{task.milestone.plan.items.map(value=><li key={value}>{value}</li>)}</ol></details>}</header>}
            <article className={handoff?css.handoff:css.user} data-initiator={task.initiator?.kind}>
              <header className={handoff?undefined:css.visuallyHidden}>
                <strong>{task.initiator?.name??t('member')}</strong>{task.initiator&&<small> → {bot?.name}</small>}
                {task.attempt > 1 && <span>{t('attempt')} {task.attempt}</span>}
              </header>
              {handoff ? <><MessageText text={task.prompt}/><ReferenceList references={task.references??[]} onOpen={onReference}/><AttachmentList files={task.attachments ?? []} onPreview={setAttachment}/></> : <div className={css.userBubble}><MessageText text={task.prompt}/><ReferenceList references={task.references??[]} onOpen={onReference}/><AttachmentList files={task.attachments ?? []} onPreview={setAttachment}/></div>}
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
            <article className={css.assistant}>
              <header>
                <span className={css.avatar} style={{ color: bot?.color }}>
                  <Icon name="sparkles" size={18} />
                </span>
                <strong>{bot?.name ?? 'Agent'}</strong>
                {complete&&<span className={css.statusBadge} role={item.turn.isLatest?'status':undefined} data-testid="turn-completion">{t('chatCompletedShort')}{activity.durationSeconds!==undefined?` · ${activity.durationSeconds}s`:''}</span>}
                {task.attempt > 1 && <span className={css.attempt}>{t('attempt')} {task.attempt}</span>}
              </header>
              <p className={css.turnGoal}><span>{t('taskGoal')}</span> · {task.title}</p>
              {contents.map(content=><div key={content.id} data-content-id={content.id}>
               {content.kind==='activity'?<TaskActivity contributions={item.turn.contributions} dependencies={item.turn.dependencies} onNavigate={id=>controller.current?.navigateToTurn(id)} activity={activity} machine={machine} provider={provider} dark={dark} collaboration={item.turn.collaboration} collaborationStatus={item.turn.collaborationStatus}/>:content.kind==='text'?<div className={css.answer} aria-busy={generating} data-testid="ai-answer">{response?<MarkdownText text={response} streaming={generating} labels={markdownLabels}/>:<p className={css.thinking}>{t(generating?'chatThinking':statusLabel)}</p>}</div>:renderContent(content,task.id)}
              </div>)}
              {item.turn.recovery&&<button className={css.recoveryLink} onClick={()=>controller.current?.navigateToTurn(item.turn.recovery!.id)}>{t('recoveryContinued')} →</button>}
              <div className={css.messageActions}>
                {response && <CopyButton value={response} label={t('copyAnswer')} notify={notify} />}
                {complete&&response&&<><Button className={css.iconButton} aria-label={t('helpful')} title={t('helpful')} aria-pressed={task.reaction==='up'} data-active={task.reaction==='up'||undefined} onClick={()=>onReact(task.id,'up')}><Icon name="thumbUp" size={15}/></Button><Button className={css.iconButton} aria-label={t('notHelpful')} title={t('notHelpful')} aria-pressed={task.reaction==='down'} data-active={task.reaction==='down'||undefined} onClick={()=>onReact(task.id,'down')}><Icon name="thumbDown" size={15}/></Button></>}
                {complete&&response&&<Button className={css.iconButton} aria-label={t('continueInNewTask')} title={t('continueInNewTask')} onClick={()=>onFork(task.id,response)}><Icon name="squarePlus" size={15}/></Button>}
                {task.chatOnly&&item.turn.isLatest&&complete&&response&&<Button className={css.startAgent} aria-label={t('startAgentAction')} title={t('startAgentAction')} onClick={()=>onStartAgent(task.id,response)}><Icon name="sparkles" size={15}/><span>{t('startAgentAction')}</span></Button>}
                {(task.status==='failed'||task.status==='cancelled'||task.pausedAt!==undefined)&&<span className={css.attention} role="status">{t(statusLabel)}{completedAt?` · ${completedAt}`:''}</span>}
              </div>
              {item.turn.showSources&&<details className={css.turnSources} data-testid="turn-sources"><summary><Icon name="chevron" size={13}/><span>{t('chatSourcesCount')} · {sources.length}</span></summary><ul>{sources.map(reference=><li key={reference.id}><button onClick={()=>onReference(reference)} title={reference.summary}><span>{referenceLabel(reference)}</span><Icon name="chevron" size={13}/></button></li>)}</ul></details>}
              {item.turn.showFollowups&&<section className={css.followups} data-testid="turn-followups" role="group" aria-label={t('chatFollowupTitle')}><p>{t('chatFollowupTitle')}</p>{followups.map(item=><button key={item.id} data-followup-prompt={item.prompt} onClick={()=>onFollowup(item.prompt)}><span>{t(item.label)}</span><Icon name="forward" size={14}/></button>)}</section>}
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
      {conversationEntries(timeline).map(entry=>entry.kind==='group'?<div key={entry.id} className={css.contributionGroup} data-testid="collaboration-group" data-owner-id={entry.ownerId}>
       <div className={css.contributionLinks}><strong>{t('collaborationResult')}</strong>{entry.members.map(item=><button key={item.id} onClick={()=>controller.current?.navigateToTurn(item.id)}>{item.turn.bot?.name} · {item.turn.task.title}</button>)}</div>
       <details data-chat-group open={entry.expanded||undefined}><summary data-chat-disclosure>{t('collaborationProcess')} · {entry.members.length}</summary>{entry.members.map(renderItem)}</details>
      </div>:renderItem(entry))}
      {attachment&&<AttachmentPreview file={attachment} onClose={()=>setAttachment(null)}/>}
      {latest && (
        <Button className={css.latest} onClick={() => controller.current?.jump()}>
          <Icon name="down" size={15} />
          {t('chatLatest')}
        </Button>
      )}
    </div>
  )
}
