import { Button,MarkdownText } from '@deepseek-ai/dsh-client-ui-primitives'
import { useEffect,useRef,useState,type ReactNode } from 'react'
import { timelineSummaries,type ConversationContent,type ConversationTimeline,type presentConversation } from '../../../../../packages/demo/conversation/presentation'
import { text as t } from '../../../../../packages/demo/i18n'
import type { ChatNavigationState } from '../../../../../packages/demo/web-ui'
import { copyBrowserText,followChatTranscript } from '../../../../../packages/demo/web-ui'
import { Icon } from '../../ui/Icon'
import { markdownLabels } from '../../ui/markdown-labels'
import type {ContextReference} from '../../../../../packages/demo/conversation/context'
import {ReferenceList} from './ReferenceList'
import { AttachmentList } from './AttachmentList'
import css from './Chat.module.css'
import { CollaborationActivity } from './ConversationParticipants'
import { TaskActivity } from './TaskActivity'
import { TurnNavigator } from './TurnNavigator'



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
}: {
  turns: ReturnType<typeof presentConversation>['turns']
  timeline:ConversationTimeline
  scope:string
  dark:boolean
  onEdit: (prompt: string) => void
  notify: (value: string) => void
  onReference:(reference:ContextReference)=>void
  renderContent: (content:ConversationContent,taskId:string)=>ReactNode
}) {
  const root = useRef<HTMLDivElement>(null),
    controller = useRef<ReturnType<typeof followChatTranscript>>()
  const [navigation,setNavigation]=useState<ChatNavigationState>()
  const [latest, setLatest] = useState(false)
  useEffect(() => {
    const node = root.current
    if (!node) return
    controller.current = followChatTranscript(node, (following) => setLatest(!following),setNavigation)
    return () => controller.current?.dispose()
  }, [])
  const turnIds=timeline.map(item=>item.id).join('|')
  useEffect(()=>controller.current?.refresh(),[turnIds])
  return (
    <div
      ref={root}
      className={css.transcript}
      role="region"
      aria-label={t('chat')}
      data-testid="chat-transcript"
      data-reading-scope={scope+':'+(turns.at(-1)?.task.id??'messages')}
    >
      <TurnNavigator scope={scope} items={timelineSummaries(timeline)} state={navigation} onNavigate={id=>controller.current?.navigateToTurn(id)} onLatest={()=>controller.current?.jump()}/>
      {timeline.map(item => {
        if(item.kind==='message')return <section key={item.id} data-turn-id={item.id} className={css.turn}><article className={item.author.kind==='human'&&item.author.id==='member'?css.user:css.assistant} data-message-id={item.id}><header>{item.author.id!=='member'&&<span className={css.avatar}>{item.author.name[0]}</span>}<strong>{item.author.name}</strong>{item.message.recipient&&<small> → {item.message.recipient.name}</small>}</header><p className={css.messageText}>{item.message.content}</p><ReferenceList references={item.message.references??[]} onOpen={onReference}/><AttachmentList files={item.message.attachments??[]}/><div className={css.messageActions}><CopyButton value={item.message.content} label={t('copyPrompt')} notify={notify}/></div></article></section>
        const {task,bot,response,busy,generating,statusLabel,contents,activity,machine,provider}=item.turn
        return (
          <section
            className={css.turn}
            key={task.id}
            data-turn-id={task.id}
            data-state={task.pausedAt !== undefined && busy ? 'paused' : busy ? 'streaming' : task.status}
          >
            <article className={css.user}>
              <header>
                <strong>{t('member')}</strong>
                {task.attempt > 1 && <span>{t('attempt')} {task.attempt}</span>}
              </header>
              <p>{task.prompt}</p><ReferenceList references={task.references??[]} onOpen={onReference}/>
              <AttachmentList files={task.attachments ?? []} />
              <div className={css.messageActions}>
                <CopyButton value={task.prompt} label={t('copyPrompt')} notify={notify} />
                <Button
                  className={css.iconButton}
                  aria-label={t('editResend')}
                  title={t('editResend')}
                  onClick={() => onEdit(task.prompt)}
                >
                  <Icon name="edit" size={15} />
                </Button>
              </div>
            </article>
            <article className={css.assistant}>
              <header>
                <span className={css.avatar} style={{ color: bot?.color }}>
                  <Icon name="sparkles" size={18} />
                </span>
                <strong>{bot?.name ?? 'Agent'}</strong>
                <small>{bot?.provider}</small>
              </header>
              {contents.map(content=><div key={content.id} data-content-id={content.id}>
               {content.kind==='collaboration'?<CollaborationActivity turn={item.turn}/>:content.kind==='activity'?<TaskActivity activity={activity} machine={machine} provider={provider} dark={dark}/>:content.kind==='text'?<div className={css.answer} aria-busy={generating} data-testid="ai-answer">{response?<MarkdownText text={response} streaming={generating} labels={markdownLabels}/>:<p className={css.thinking}>{t(generating?'chatThinking':statusLabel)}</p>}</div>:renderContent(content,task.id)}
              </div>)}
              <div className={css.messageActions}>
                {response && <CopyButton value={response} label={t('copyAnswer')} notify={notify} />}
                {(task.status==='failed'||task.status==='cancelled'||task.pausedAt!==undefined)&&<span role="status">{t(statusLabel)}</span>}
              </div>
            </article>
          </section>
        )
      })}
      {latest && (
        <Button className={css.latest} onClick={() => controller.current?.jump()}>
          <Icon name="down" size={15} />
          {t('chatLatest')}
        </Button>
      )}
    </div>
  )
}
