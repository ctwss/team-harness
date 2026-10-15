import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Button } from '@deepseek-ai/dsh-client-ui-primitives'
import type { Snapshot } from '../../../../packages/demo/model'
import {
  presentChatTurn,
  conversationTasks,
  fileSize,
  type ChatAttachment,
} from '../../../../packages/demo/chat'
import { text as t } from '../../../../packages/demo/i18n'
import { Icon } from './Icon'
import { TaskActivity } from './TaskActivity'
import css from './Chat.module.css'
import { copyBrowserText, followChatTranscript } from '../../../../packages/demo/web-ui'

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
    <div className={css.attachments}>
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
  data,
  taskId,
  onEdit,
  notify,
  children,
}: {
  data: Snapshot
  taskId: string
  onEdit: (prompt: string) => void
  notify: (value: string) => void
  children?: ReactNode
}) {
  const root = useRef<HTMLDivElement>(null),
    controller = useRef<ReturnType<typeof followChatTranscript>>()
  const [latest, setLatest] = useState(false)
  const turns = conversationTasks(data, taskId).map((task) => presentChatTurn(data, task))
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
      {turns.map(({ task, bot, response, blocks, busy, generating, statusLabel }) => {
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
                {generating && (
                  <span className={css.streaming}>
                    <i />
                    {t('chatStreaming')}
                  </span>
                )}
              </header>
              <TaskActivity task={task} data={data} />
              <div className={css.answer} aria-busy={generating} data-testid="ai-answer">
                {response ? (
                  blocks.map((block) =>
                    block.kind === 'heading' ? (
                      <h3 key={block.key}>{block.text}</h3>
                    ) : block.kind === 'code' ? (
                      <pre key={block.key}>
                        <code>{block.text}</code>
                      </pre>
                    ) : (
                      <p key={block.key} data-kind={block.kind}>
                        {block.kind === 'item' && <span aria-hidden="true">• </span>}
                        {block.text}
                      </p>
                    ),
                  )
                ) : (
                  <p className={css.thinking}>{t(generating ? 'chatThinking' : statusLabel)}</p>
                )}
              </div>
              <div className={css.messageActions}>
                {response && <CopyButton value={response} label={t('copyAnswer')} notify={notify} />}
                <span role="status">{t(statusLabel)}</span>
              </div>
            </article>
          </section>
        )
      })}
      {children}
      {latest && (
        <Button className={css.latest} onClick={() => controller.current?.jump()}>
          <Icon name="down" size={15} />
          {t('chatLatest')}
        </Button>
      )}
    </div>
  )
}
