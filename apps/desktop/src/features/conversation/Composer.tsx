import {submissionSnapshot} from '../../../../../packages/demo/browser/composers'
import {ReferenceList} from './ReferenceList'
import {conversationComposer} from '../../../../../packages/demo/composer'
import {enabledConnections} from '../../../../../packages/demo/connectors'
import {ConnectorPicker} from '../../ui/ConnectorPicker'
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  type Ref,
  type RefObject,
} from 'react'
import { Button } from '@deepseek-ai/dsh-client-ui-primitives'
import { composerFor, type UIProps } from '../../framework/ui-face'
import {
  executionBlock,
  preferredMachine,
  type Snapshot,
} from '../../../../../packages/demo/model'
import type {ChatAttachment} from '../../../../../packages/demo/attachments'
import { text as t } from '../../../../../packages/demo/i18n'
import { Icon } from '../../ui/Icon'
import { Select } from '../../ui/Select'
import { AttachmentList } from './AttachmentList'
import { ComposerContext } from './ComposerContext'
import { useChatFiles } from './useChatFiles'
import {conversationKey} from '../../../../../packages/demo/conversation/queries'
import { ChatEditor } from './ChatEditor'
import css from './Composer.module.css'

export function Composer(props: Pick<UIProps,'useData'|'useStore'|'actions'|'t'|'notify'|'converse'|'coordinator'|'stop'|'go'|'useRoute'|'openReference'> & { followupId?: string }) {
  const { useData, useStore, actions, t } = props
  const data = useData((s) => s)
  const view = useStore((s) => s)
  const draftKey = conversationKey(data, props.followupId)
  const composer = composerFor(view.composers, draftKey)
  const [file, setFile] = useState<ChatAttachment | null>(null),
    [context, setContext] = useState(false)
  const route=props.useRoute(s=>s)
  const activeRoute=useRef(route),mounted=useRef(true)
  useLayoutEffect(()=>{activeRoute.current=route},[route])
  useEffect(()=>{mounted.current=true;return()=>{mounted.current=false}},[])
  const input = useRef<HTMLInputElement>(null),
    contextMenu = useRef<HTMLButtonElement>(null)
  const {parent,botId,machineId,busy,blocked,recipientHint}=conversationComposer(data,props.followupId,composer.draft,view.bot,view.machine)
  const connectorIds=enabledConnections(data.appConnections,composer.connectorIds??parent?.connectors?.map(c=>c.id)??[]).map(c=>c.id)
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
      const submitted=submissionSnapshot({...composer,connectorIds})
      const sourceRoute=route
      const id=await props.converse(props.followupId,submitted.draft,botId,machineId,submitted.attachments,submitted.connectorIds,submitted.references)
      if(id){
        const active=mounted.current&&activeRoute.current===sourceRoute
        actions.submitted(draftKey,submitted,id,active)
        if(active)props.go({page:'task',id})
      }else actions.submissionFailed(draftKey,submitted)
    },
  )
  const addFile=()=>input.current?.click()

  return (
    <div
      className={[css.composerShell, props.followupId ? css.followupShell : ''].join(' ')}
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
      {!props.followupId && (
        <ComposerEnvironment
          data={data}
          botId={botId}
          machineId={machineId}
          onMachine={actions.machine}
          onManage={() => props.go({page:"customize",section:"environments"})}
        />
      )}
      <div className={css.composer} data-testid="task-composer-editor">
        <ReferenceList references={composer.references??[]} onRemove={id=>actions.references((composer.references??[]).filter(item=>item.id!==id),draftKey)} onOpen={reference=>props.openReference(reference,props.followupId)}/>
        {composer.failed&&<div className={css.recovery} role="status"><span>{t('sendFailedDraft')}</span><Button onClick={()=>{try{actions.restoreSubmitted(draftKey)}catch(error){props.notify(error instanceof Error?error.message:String(error))}}}>{t('restoreSubmitted')}</Button></div>}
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
          draft={composer.draft}
          followup={!!props.followupId}
          onDraft={(value) => actions.draft(value, draftKey)}
          onFiles={(files) => void addFiles(files)}
          onSubmit={() => void submit()}
          onContext={() => contextMenu.current?.click()}
        />
        <ComposerToolbar
          data={data}
          botId={botId}
          machineId={machineId}
          followup={!!props.followupId}
          triggerRef={contextMenu}
          onAttach={addFile}
          connectorControl={<ConnectorPicker connections={data.appConnections} selected={connectorIds} onChange={ids=>actions.connectors(ids,draftKey)} onManage={()=>props.go({page:'customize',section:'connectors'})}/>}
          onManageBots={()=>props.go({page:"customize",section:"bots"})}
          onBot={(id) => {
            if(props.followupId)void props.coordinator(props.followupId,id)
            else{actions.bot(id);actions.machine(preferredMachine(data,id))}
          }}
          onContext={() => setContext(true)}
        >
          <ChatSubmit
            busy={busy}
            sending={sending}
            followup={!!props.followupId}
            disabled={disabled || sending}
            onStop={() => {
              if (parent) void props.stop(parent.id)
            }}
            onSubmit={() => void submit()}
          />
        </ComposerToolbar>
      </div>
      {recipientHint&&<p className={css.chatHint} role="status">{recipientHint}</p>}
      <ComposerNotice reading={reading} blocked={blocked} busy={busy} />
      <ComposerContext
        open={!!file || context}
        file={file}
        data={data}
        botId={botId}
        machineId={machineId}
        fileCount={composer.attachments.length}
        connectors={enabledConnections(data.appConnections,connectorIds)}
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
  onManage,
}: {
  data: Snapshot
  botId: string
  machineId: string
  onMachine: (id: string) => void
  onManage: () => void
}) {

  return (
    <div className={css.composerMeta}>
      <Select
        quiet
        icon="cloud"
        label={t('machine')}
        value={machineId}
        options={[...data.machines.map((m) => ({
          id: m.id,
          label: m.name,
          disabled: !!executionBlock(data, botId, m.id),
        })),{id:"manage-environments",label:t("manageEnvironments")}]}
        onChange={id=>id==="manage-environments"?onManage():onMachine(id)}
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
  onAttach,
  onBot,
  onManageBots,
  onContext,
  children,
  connectorControl,
}: {
  data: Snapshot
  botId: string
  machineId: string
  followup: boolean
  triggerRef: Ref<HTMLButtonElement>
  onAttach: () => void
  onManageBots: () => void
  onBot: (id: string) => void
  onContext: () => void
  children: ReactNode
  connectorControl: ReactNode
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
          ]}
          onChange={onAttach}
        />
        <Select
            quiet
            icon="team"
            label={t(followup?'coordination':'bot')}
            placeholder={followup?data.bots.find(b=>b.id===botId)?.name+' · '+t('coordinates'):undefined}
            value={botId}
            options={[...data.bots.map((b) => ({
              id: b.id,
              label: b.name + ' · ' + b.provider,
              disabled: !b.enabled,
            })),{id:"manage-bots",label:t("manageBots")}]}
            onChange={id=>id==="manage-bots"?onManageBots():onBot(id)}
          />
        {connectorControl}
      </div>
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
        t(sending ? 'chatSendPending' : 'send') + ' ↑'
      }
      disabled={disabled}
      onClick={onSubmit}
    >
      <Icon name="arrow" size={18} />
    </Button>
  )
}
