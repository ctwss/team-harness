import { useEffect, useRef, useState } from 'react'
import { Button } from '@deepseek-ai/dsh-client-ui-primitives'
import { composerFor, type UIProps } from '../framework/ui-face'
import { executionBlock, preferredMachine } from '../../../../packages/demo/model'
import type { ChatAttachment } from '../../../../packages/demo/chat'
import { text as t } from '../../../../packages/demo/i18n'
import { Icon } from './Icon'
import { Select } from './Select'
import { AttachmentList } from './Chat'
import { ComposerContext } from './ComposerContext'
import { useChatFiles } from './useChatFiles'
import { conversationKey } from '../../../../packages/demo/chat'
import { ChatEditor, type ChatEditorHandle } from './ChatEditor'
import css from './Composer.module.css'

export function Composer(props: UIProps & { followupId?: string }) {
  const { useData, useStore, actions, t } = props
  const data = useData((s) => s)
  const view = useStore((s) => s)
  const draftKey = conversationKey(data, props.followupId)
  const composer = composerFor(view.composers, draftKey)
  const [projectChosen, setProjectChosen] = useState(false),
    [sending, setSending] = useState(false),
    [file, setFile] = useState<ChatAttachment | null>(null),
    [context, setContext] = useState(false)
  const input = useRef<HTMLInputElement>(null),
    editor = useRef<ChatEditorHandle>(null),
    pending = useRef(false),
    alive = useRef(true)
  useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
    }
  }, [])
  const parent = data.tasks.find((task) => task.id === props.followupId),
    botId = parent?.botId ?? view.bot,
    machineId = parent?.machineId ?? view.machine,
    busy = !!parent && ['queued', 'running'].includes(parent.status)
  const blocked = executionBlock(data, botId, machineId)
  const {
    reading,
    pending: filesReading,
    addFiles,
  } = useChatFiles(composer.attachments, value => actions.attachments(value, draftKey), props.notify)
  const submit = async () => {
    if (
      pending.current ||
      filesReading.current ||
      busy ||
      (!composer.draft.trim() && !composer.attachments.length) ||
      blocked
    )
      return
    pending.current = true
    setSending(true)
    try {
      const id = parent
        ? await props.followup(parent.id, composer.draft, composer.attachments)
        : await props.create(composer.draft, botId, machineId, false, composer.attachments)
      if (id) {
        actions.draft('', draftKey)
        actions.attachments([], draftKey)
      }
    } finally {
      pending.current = false
      if (alive.current) setSending(false)
    }
  }
  const addTemplate = (id: string) => {
    if (id === 'file') {
      input.current?.click()
      return
    }
    actions.draft(t(id === 'build' ? 'buildPrompt' : 'designPrompt'), draftKey)
    editor.current?.focus()
  }

  return (
    <div
      className={css.composerShell}
      data-testid="task-composer"
      onDragOver={(event) => {
        event.preventDefault()
        event.dataTransfer.dropEffect = 'copy'
      }}
      onDrop={(event) => {
        event.preventDefault()
        void addFiles(Array.from(event.dataTransfer.files))
      }}
    >
      <div className={css.composerMeta}>
        <Select
          quiet
          icon="cloud"
          label={t('machine')}
          value={machineId}
          disabled={!!parent}
          options={data.machines.map((m) => ({
            id: m.id,
            label: m.name,
            disabled: !!executionBlock(data, botId, m.id),
          }))}
          onChange={actions.machine}
        />
        <Select
          quiet
          icon="briefcase"
          label={t('chooseProject')}
          value="current"
          placeholder={t(projectChosen ? 'project' : 'chooseProject')}
          options={[{ id: 'current', label: t('project') }]}
          onChange={() => {
            setProjectChosen(true)
            editor.current?.focus()
          }}
        />
      </div>
      <div className={css.composer} data-testid="task-composer-editor">
        <AttachmentList
          files={composer.attachments}
          onRemove={(id) => actions.attachments(composer.attachments.filter((item) => item.id !== id), draftKey)}
          onPreview={setFile}
        />
        <input
          ref={input}
          hidden
          type="file"
          accept=".txt,.md,.csv,.json,.log,image/*,.pdf"
          multiple
          aria-label={t('attachFile')}
          tabIndex={-1}
          onChange={(event) => {
            void addFiles(Array.from(event.target.files ?? []))
            event.target.value = ''
          }}
        />
        <ChatEditor
          ref={editor}
          draft={composer.draft}
          followup={!!parent}
          onDraft={value => actions.draft(value, draftKey)}
          onFiles={(files) => void addFiles(files)}
          onSubmit={() => void submit()}
        />
        <div className={css.composerFooter}>
          <div className={css.composerTools}>
            <Select
              iconOnly
              icon="plus"
              label={t('addContext')}
              value=""
              options={[
                { id: 'file', label: t('attachFile') },
                { id: 'build', label: t('buildPrompt') },
                { id: 'design', label: t('designPrompt') },
              ]}
              onChange={addTemplate}
            />
            <Select
              iconOnly
              icon="cable"
              label={t('bot')}
              value={botId}
              disabled={!!parent}
              options={data.bots.map((b) => ({
                id: b.id,
                label: b.name + ' · ' + b.provider,
                disabled: !b.enabled,
              }))}
              onChange={(id) => {
                actions.bot(id)
                actions.machine(preferredMachine(data, id))
              }}
            />
          </div>
          <div className={css.composerTools}>
            <Button
              className={css.composerTool}
              aria-label={t('chatContext')}
              title={t('chatContext')}
              onClick={() => setContext(true)}
            >
              <Icon name="activity" size={16} />
            </Button>
            <Button
              className={css.composerTool}
              aria-label={t('voiceUnavailable')}
              title={t('voiceUnavailable')}
              disabled
            >
              <Icon name="microphone" size={16} />
            </Button>
            <ChatSubmit
              busy={busy}
              sending={sending}
              followup={!!parent}
              disabled={(!composer.draft.trim() && !composer.attachments.length) || !!blocked || reading || sending}
              onStop={() => {
                if (parent) void props.stop(parent.id)
              }}
              onSubmit={() => void submit()}
            />
          </div>
        </div>
      </div>
      {(reading || blocked) && (
        <p className={css.composerBlocked} role="status">
          {t(reading ? 'fileReading' : blocked!)}
        </p>
      )}
      {parent && <p className={css.chatHint}>{t(busy ? 'chatBusyHint' : 'chatDraftHint')}</p>}
      <ComposerContext
        open={!!file || context}
        file={file}
        data={data}
        botId={botId}
        machineId={machineId}
        fileCount={composer.attachments.length}
        onClose={() => {
          setFile(null)
          setContext(false)
        }}
      />
    </div>
  )
}

function ChatSubmit({
  busy,
  sending,
  followup,
  disabled,
  onStop,
  onSubmit,
}: {
  busy: boolean
  sending: boolean
  followup: boolean
  disabled: boolean
  onStop: () => void
  onSubmit: () => void
}) {
  if (busy)
    return (
      <Button
        className={css.sendButton}
        variant="primary"
        aria-label={t('stop')}
        title={t('stop')}
        onClick={onStop}
      >
        <Icon name="stop" size={15} />
      </Button>
    )
  return (
    <Button
      className={css.sendButton}
      variant="primary"
      aria-label={t(sending ? 'chatSendPending' : followup ? 'followup' : 'start') + ' ↑'}
      disabled={disabled}
      onClick={onSubmit}
    >
      <Icon name="arrow" size={18} />
    </Button>
  )
}
