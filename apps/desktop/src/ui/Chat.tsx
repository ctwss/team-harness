import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Button, MarkdownText, type MarkdownLabels } from '@deepseek-ai/dsh-client-ui-primitives'
import {
  type presentConversation,
  type ConversationTail,
  fileSize,
  type ChatAttachment,
} from '../../../../packages/demo/chat'
import { text as t } from '../../../../packages/demo/i18n'
import { Icon } from './Icon'
import { TaskActivity } from './TaskActivity'
import css from './Chat.module.css'
import { copyBrowserText, followChatTranscript } from '../../../../packages/demo/web-ui'

const markdownLabels:MarkdownLabels={code:{copyLabel:t('copyCode'),copiedLabel:t('chatCopied'),toolbarLabels:{codeLabel:t('codeBlock'),wrapLabel:t('wrapCode'),unwrapLabel:t('unwrapCode')}},footnotes:t('footnotes')}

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
export function AttachmentList({
  files,
  onRemove,
  onPreview,
}: {
  files: ChatAttachment[]
  onRemove?: (id: string) => void
  onPreview?: (file: ChatAttachment) => void
}) {
  return files.length ? (
    <div className={css.attachments} data-chat-attachments>
      {files.map((file) => (
        <div key={file.id} className={css.attachment}>
          <button type="button" title={file.name} onClick={() => onPreview?.(file)} disabled={!onPreview}>
            <Icon name="paperclip" size={15} />
            <span>
              <strong>{file.name}</strong>
              <small>{fileSize(file.size)}</small>
            </span>
          </button>
          {onRemove && (
            <Button
              className={css.iconButton}
              aria-label={t('removeAttachment') + ' ' + file.name}
              onClick={() => onRemove(file.id)}
            >
              <Icon name="close" size={13} />
            </Button>
          )}
        </div>
      ))}
    </div>
  ) : null
}
export function ChatTranscript({
  turns,
  dark,
  onEdit,
  notify,
  renderTail,
}: {
  turns: ReturnType<typeof presentConversation>['turns']
  dark:boolean
  onEdit: (prompt: string) => void
  notify: (value: string) => void
  renderTail: (items:ConversationTail[],taskId:string)=>ReactNode
}) {
  const root = useRef<HTMLDivElement>(null),
    controller = useRef<ReturnType<typeof followChatTranscript>>()
  const [latest, setLatest] = useState(false)
  useEffect(() => {
    const node = root.current
    if (!node) return
    controller.current = followChatTranscript(node, (following) => setLatest(!following))
    return () => controller.current?.dispose()
  }, [])
  return (
    <div
      ref={root}
      className={css.transcript}
      role="region"
      aria-label={t('chat')}
      data-testid="chat-transcript"
    >
      {turns.map(({ task, bot, response, busy, generating, statusLabel, tail, activity, machine, provider }) => {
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
              <p>{task.prompt}</p>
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
              <TaskActivity activity={activity} machine={machine} provider={provider} dark={dark}/>
              <div className={css.answer} aria-busy={generating} data-testid="ai-answer">
                {response ? (
                  <MarkdownText text={response} streaming={generating} labels={markdownLabels}/>
                ) : (
                  <p className={css.thinking}>{t(generating ? 'chatThinking' : statusLabel)}</p>
                )}
              </div>
              {renderTail(tail,task.id)}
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
