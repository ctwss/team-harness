import {
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type Ref,
  type RefObject,
} from 'react'
import { Button } from '@deepseek-ai/dsh-client-ui-primitives'
import { composerFor, type UIProps } from '../framework/ui-face'
import {
  executionBlock,
  preferredMachine,
  type Snapshot,
} from '../../../../packages/demo/model'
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
  const [file, setFile] = useState<ChatAttachment | null>(null),
    [context, setContext] = useState(false)
  const input = useRef<HTMLInputElement>(null),
    editor = useRef<ChatEditorHandle>(null),
    contextMenu = useRef<HTMLButtonElement>(null)
  const parent = data.tasks.find((task) => task.id === props.followupId),
    botId = parent?.botId ?? view.bot,
    machineId = parent?.machineId ?? view.machine,
    busy = !!parent && ['queued', 'running'].includes(parent.status)
  const blocked = executionBlock(data, botId, machineId)
  const {
    reading,
    pending: filesReading,
    addFiles,
  } = useChatFiles(
    composer.attachments,
    (value) => actions.attachments(value, draftKey),
    props.notify,
  )
  const disabled =
    busy ||
    !!blocked ||
    reading ||
    (!composer.draft.trim() && !composer.attachments.length)
  const { sending, submit } = useComposerSubmission(
    disabled,
    filesReading,
    async () => {
      const id = parent
        ? await props.followup(parent.id, composer.draft, composer.attachments)
        : await props.create(
            composer.draft,
            botId,
            machineId,
            false,
            composer.attachments,
          )
      if (id) {
        actions.draft('', draftKey)
        actions.attachments([], draftKey)
      }
    },
  )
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
      className={[css.composerShell, parent ? css.followupShell : ''].join(' ')}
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
      {!parent && (
        <ComposerEnvironment
          data={data}
          botId={botId}
          machineId={machineId}
          onMachine={actions.machine}
          onFocus={() => editor.current?.focus()}
        />
      )}
      <div className={css.composer} data-testid="task-composer-editor">
        <AttachmentList
          files={composer.attachments}
          onRemove={(id) =>
            actions.attachments(
              composer.attachments.filter((item) => item.id !== id),
              draftKey,
            )
          }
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
          onDraft={(value) => actions.draft(value, draftKey)}
          onFiles={(files) => void addFiles(files)}
          onSubmit={() => void submit()}
          onContext={() => contextMenu.current?.click()}
        />
        <ComposerToolbar
          data={data}
          botId={botId}
          machineId={machineId}
          followup={!!parent}
          triggerRef={contextMenu}
          onTemplate={addTemplate}
          onBot={(id) => {
            actions.bot(id)
            actions.machine(preferredMachine(data, id))
          }}
          onContext={() => setContext(true)}
        >
          <ChatSubmit
            busy={busy}
            sending={sending}
            followup={!!parent}
            disabled={disabled || sending}
            onStop={() => {
              if (parent) void props.stop(parent.id)
            }}
            onSubmit={() => void submit()}
          />
        </ComposerToolbar>
      </div>
      <ComposerNotice reading={reading} blocked={blocked} busy={busy} />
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

function ComposerNotice({
  reading,
  blocked,
  busy,
}: {
  reading: boolean
  blocked: ReturnType<typeof executionBlock>
  busy: boolean
}) {
  const notice = reading ? 'fileReading' : blocked
  return (
    <>
      {notice && (
        <p className={css.composerBlocked} role="status">
          {t(notice)}
        </p>
      )}
      {busy && <p className={css.chatHint}>{t('chatBusyHint')}</p>}
    </>
  )
}

/** Keep the same-tick submission lock and async state cleanup in one owner. */
function useComposerSubmission(
  disabled: boolean,
  reading: RefObject<boolean>,
  send: () => Promise<void>,
) {
  const [sending, setSending] = useState(false)
  const pending = useRef(false),
    alive = useRef(true)
  useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
    }
  }, [])
  const submit = async () => {
    if (disabled || reading.current || pending.current) return
    pending.current = true
    setSending(true)
    try {
      await send()
    } finally {
      pending.current = false
      if (alive.current) setSending(false)
    }
  }
  return { sending, submit }
}

function ComposerEnvironment({
  data,
  botId,
  machineId,
  onMachine,
  onFocus,
}: {
  data: Snapshot
  botId: string
  machineId: string
  onMachine: (id: string) => void
  onFocus: () => void
}) {
  const [projectChosen, setProjectChosen] = useState(false)
  return (
    <div className={css.composerMeta}>
      <Select
        quiet
        icon="cloud"
        label={t('machine')}
        value={machineId}
        options={data.machines.map((m) => ({
          id: m.id,
          label: m.name,
          disabled: !!executionBlock(data, botId, m.id),
        }))}
        onChange={onMachine}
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
          onFocus()
        }}
      />
    </div>
  )
}

function ComposerToolbar({
  data,
  botId,
  machineId,
  followup,
  triggerRef,
  onTemplate,
  onBot,
  onContext,
  children,
}: {
  data: Snapshot
  botId: string
  machineId: string
  followup: boolean
  triggerRef: Ref<HTMLButtonElement>
  onTemplate: (id: string) => void
  onBot: (id: string) => void
  onContext: () => void
  children: ReactNode
}) {
  return (
    <div className={css.composerFooter}>
      <div className={css.composerTools}>
        <Select
          triggerRef={triggerRef}
          iconOnly
          icon="plus"
          label={t('addContext')}
          value=""
          options={[
            { id: 'file', label: t('attachFile') },
            { id: 'build', label: t('buildPrompt') },
            { id: 'design', label: t('designPrompt') },
          ]}
          onChange={onTemplate}
        />
        {!followup && (
          <Select
            iconOnly
            icon="cable"
            label={t('bot')}
            value={botId}
            options={data.bots.map((b) => ({
              id: b.id,
              label: b.name + ' · ' + b.provider,
              disabled: !b.enabled,
            }))}
            onChange={onBot}
          />
        )}
      </div>
      {followup && (
        <Button
          className={css.environmentPill}
          aria-label={t('conversationEnvironment')}
          title={
            data.bots.find((bot) => bot.id === botId)?.name +
            ' · ' +
            data.machines.find((machine) => machine.id === machineId)?.name
          }
          onClick={onContext}
        >
          <span>{data.bots.find((bot) => bot.id === botId)?.name}</span>
          <Icon name="chevron" size={12} />
        </Button>
      )}
      <div className={css.composerTools}>
        <Button
          className={css.composerTool}
          aria-label={t('chatContext')}
          title={t('chatContext')}
          onClick={onContext}
        >
          <Icon name="activity" size={16} />
        </Button>
        {!followup && (
          <Button
            className={css.composerTool}
            aria-label={t('voiceUnavailable')}
            title={t('voiceUnavailable')}
            disabled
          >
            <Icon name="microphone" size={16} />
          </Button>
        )}
        {children}
      </div>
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
      aria-label={
        t(sending ? 'chatSendPending' : followup ? 'followup' : 'start') + ' ↑'
      }
      disabled={disabled}
      onClick={onSubmit}
    >
      <Icon name="arrow" size={18} />
    </Button>
  )
}
