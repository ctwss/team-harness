import {hasComposerContent,submissionSnapshot} from '../../../../../packages/demo/browser/composers'
import {retainedComposerScopes} from '../../../../../packages/demo/browser/showcase-drafts'
import {conversationList,recentConversations} from '../../../../../packages/demo/workspace-navigation'
import {visibleArtifacts} from '../../../../../packages/demo/showcase-visibility'
import {fixedArtifactReference} from '../../../../../packages/demo/conversation/context'
import {ReferenceList} from './ReferenceList'
import {conversationComposer} from '../../../../../packages/demo/composer'
import {enabledConnections} from '../../../../../packages/demo/connectors'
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
  type QueuedTurn,
  type Snapshot,
} from '../../../../../packages/demo/model'
import type {ChatAttachment} from '../../../../../packages/demo/attachments'
import { text as t } from '../../../../../packages/demo/i18n'
import { Icon } from '../../ui/Icon'
import { Select } from '../../ui/Select'
import { AttachmentList } from './AttachmentList'
import {AttachmentPreview} from './AttachmentPreview'
import { ComposerContext } from './ComposerContext'
import {ComposerAddMenu,ComposerFormatMenu,ComposerSourceDialog,ConnectorMenu} from './ComposerMenus'
import { useChatFiles } from './useChatFiles'
import {conversationKey} from '../../../../../packages/demo/conversation/queries'
import { ChatEditor,type ChatEditorHandle } from './ChatEditor'
import css from './Composer.module.css'

export function Composer(props: Pick<UIProps,'useData'|'useStore'|'actions'|'t'|'notify'|'converse'|'queue'|'removeQueued'|'sendQueuedNow'|'coordinator'|'stop'|'go'|'useRoute'|'openReference'> & { followupId?: string }) {
  const { useData, useStore, actions, t } = props
  const data = useData((s) => s)
  const view = useStore((s) => s)
  const draftKey = conversationKey(data, props.followupId)
  const composer = composerFor(view.composers, draftKey)
  const mode=view.mode??'auto'
  const queued=props.followupId?(data.queuedTurns??[]).filter(item=>item.scope===draftKey):[]
  const preserved=retainedComposerScopes(localStorage,view.composers)
  const recentTaskSources=recentConversations(conversationList(data,preserved)).filter(item=>!!item.task).slice(0,8)
  const recentArtifactSources=visibleArtifacts(data,preserved).slice(0,8)
  const focusEditor=()=>requestAnimationFrame(()=>document.querySelector<HTMLTextAreaElement>('[data-testid=task-composer-editor] textarea')?.focus())
  const [file, setFile] = useState<ChatAttachment | null>(null),
    [context, setContext] = useState(false),
    [sourcePicker, setSourcePicker] = useState<'tasks'|'artifacts'|null>(null),
    [dragging, setDragging] = useState(false)
  const route=props.useRoute(s=>s)
  const activeRoute=useRef(route),mounted=useRef(true)
  useLayoutEffect(()=>{activeRoute.current=route},[route])
  useEffect(()=>{mounted.current=true;return()=>{mounted.current=false}},[])
  const input = useRef<HTMLInputElement>(null),
    addMenu = useRef<HTMLButtonElement>(null),
    connectorMenu = useRef<HTMLButtonElement>(null),
    editor = useRef<ChatEditorHandle>(null),
    dragDepth = useRef(0)
  const {parent,botId,machineId,busy,busyState,busyBotId,blocked,recipient,recipientHint}=conversationComposer(data,props.followupId,composer.draft,view.bot,view.machine)
  const botName=data.bots.find(bot=>bot.id===botId)?.name??'Bot'
  const machineName=data.machines.find(machine=>machine.id===machineId)?.name??t('cloud')
  const busyBotName=data.bots.find(bot=>bot.id===busyBotId)?.name??botName
  const composerPlaceholder=props.followupId?t('chatMessageTo')+' '+botName+'…':t('assignTask')
  const selectedIds=composer.connectorIds??parent?.connectors?.map(c=>c.id)??[]
  const selectedConnections=enabledConnections(data.appConnections,selectedIds)
  const selectedConnectorUses=selectedIds.map(id=>{
    const live=data.appConnections.find(connection=>connection.id===id)
    if(live)return {id,name:live.name,connected:live.status!=='error',error:live.status==='error'}
    const historical=parent?.connectors?.find(connection=>connection.id===id)
    return {id,name:historical?.name??id,connected:false,error:false}
  })
  const connectorError=selectedConnectorUses.some(connection=>connection.error)
  const connectorIds=selectedConnections.map(c=>c.id)
  const {
    reading,
    pending: filesReading,
    progress: fileProgress,
    issues: fileIssues,
    canRetry: canRetryFiles,
    addFiles,
    retry: retryFiles,
    dismiss: dismissFileIssues,
  } = useChatFiles(
    composer.attachments,
    (value) => actions.attachments(value, draftKey),
    props.notify,
  )
  const queueing=busy&&recipient.kind==='bot'&&!!props.followupId
  const disabled =
    !!blocked ||
    connectorError ||
    reading ||
    !hasComposerContent(composer)
  const { sending, submit } = useComposerSubmission(
    disabled,
    filesReading,
    async () => {
      const submitted=submissionSnapshot({...composer,connectorIds})
      const sourceRoute=route
      if(queueing){
        const queuedId=await props.queue(props.followupId!,submitted.draft,botId,machineId,submitted.attachments,submitted.connectorIds,submitted.references,mode)
        if(queuedId)actions.submitted(draftKey,submitted,draftKey,false)
        else actions.submissionFailed(draftKey,submitted)
        return
      }
      const id=await props.converse(props.followupId,submitted.draft,botId,machineId,submitted.attachments,submitted.connectorIds,submitted.references,mode)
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
      className={[css.composerShell, props.followupId ? css.followupShell : css.homeShell, !props.followupId&&(composer.draft.includes('\n')||composer.draft.length>80)?css.homeLong:''].filter(Boolean).join(' ')}
      data-testid="task-composer"
      data-mode={mode}
      onDragEnter={(event) => {
        if(!event.dataTransfer.types.includes('Files'))return
        event.preventDefault();dragDepth.current+=1;setDragging(true)
      }}
      onDragOver={(event) => {
        event.preventDefault()
        event.dataTransfer.dropEffect = 'copy'
      }}
      onDragLeave={() => {
        dragDepth.current=Math.max(0,dragDepth.current-1)
        if(dragDepth.current===0)setDragging(false)
      }}
      onDrop={(event) => {
        event.preventDefault();dragDepth.current=0;setDragging(false)
        void addFiles(Array.from(event.dataTransfer.files))
      }}
    >
      {!props.followupId&&<div className={css.composerContext}><button type="button" className={css.contextChip} title={machineName} onClick={()=>setContext(true)}><Icon name="cloud" size={16}/><span>{t('cloud')}</span></button><button type="button" className={css.contextChip} title={t('workspaceName')} onClick={()=>props.go({page:'settings'})}><Icon name="folder" size={16}/><span>{t('chooseProject')}</span></button></div>}
      <div className={css.composer} data-testid="task-composer-editor">
        <ReferenceList onChange={refs=>actions.references(refs,draftKey)} references={composer.references??[]} onRemove={id=>actions.references((composer.references??[]).filter(item=>item.id!==id),draftKey)} onOpen={reference=>props.openReference(reference,props.followupId)}/>
        {composer.failed&&<div className={css.recovery} role="status"><span>{t('sendFailedDraft')}</span><Button onClick={()=>{try{actions.restoreSubmitted(draftKey)}catch(error){props.notify(error instanceof Error?error.message:String(error))}}}>{t('restoreSubmitted')}</Button></div>}
        {queued.length>0&&<QueuedMessages items={queued} onSendNow={id=>void props.sendQueuedNow(id)} onDelete={id=>void props.removeQueued(id)} onEdit={item=>{void props.removeQueued(item.id);actions.draft(item.prompt,draftKey);actions.attachments(item.attachments,draftKey);actions.references(item.references??[],draftKey);actions.connectors(item.connectorIds??[],draftKey);requestAnimationFrame(()=>document.querySelector<HTMLTextAreaElement>('[data-testid=task-composer-editor] textarea')?.focus())}}/>}
        {selectedConnectorUses.length>0&&<div className={css.selectedConnectors} data-testid="selected-connectors" aria-label={t('connectorSelection')}><span className={css.selectedConnectorsLabel}>{t('connectorSelection')}</span>{selectedConnectorUses.map(connection=><span className={css.selectedConnectorChip} data-connected={connection.connected} data-error={connection.error||undefined} key={connection.id}><span className={css.connectorMark}>{connection.name.slice(0,1).toUpperCase()}</span><span>{connection.name}</span>{!connection.connected&&<small>{t(connection.error?'connectorError':'connectorDisconnected')}</small>}<Button className={css.connectorRemove} aria-label={t('connectorRemove')+' '+connection.name} title={t('connectorRemove')} onClick={()=>actions.connectors(connectorIds.filter(id=>id!==connection.id),draftKey)}><Icon name="close" size={12}/></Button></span>)}</div>}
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
        {fileIssues.length>0&&<div className={css.fileIssues} data-testid="attachment-errors" role="status"><div className={css.fileIssuesHead}><span><Icon name="info" size={15}/>{t('attachmentSkipped')}</span><Button aria-label={t('dismiss')} title={t('dismiss')} onClick={dismissFileIssues}><Icon name="close" size={13}/></Button></div><ul>{fileIssues.map(issue=><li key={issue.name+'|'+issue.message}><strong>{issue.name}</strong><span>{issue.message}</span></li>)}</ul>{canRetryFiles&&<Button className={css.fileRetry} disabled={reading} onClick={retryFiles}><Icon name="retry" size={14}/>{t('retryFailedFiles')}</Button>}</div>}
        <input
          ref={input}
          data-testid="composer-file-input"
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
          followup={!!props.followupId}
          placeholder={composerPlaceholder}
          onDraft={(value) => actions.draft(value, draftKey)}
          onFiles={(files) => void addFiles(files)}
          onSubmit={() => {if(!connectorError)void submit()}}
          onContext={() => addMenu.current?.click()}
          onQueue={queueing?()=>{if(!connectorError)void submit()}:undefined}
        />
        <ComposerToolbar
          data={data}
          botId={botId}
          machineName={machineName}
          followup={!!props.followupId}
          addMenuRef={addMenu}
          connectorMenuRef={connectorMenu}
          selectedConnections={selectedConnections}
          onConnectorChange={ids=>actions.connectors(ids,draftKey)}
          onAttach={addFile}
          onConnectors={()=>connectorMenu.current?.click()}
          onRecentTask={()=>setSourcePicker('tasks')}
          onRecentArtifact={()=>setSourcePicker('artifacts')}
          onManageConnectors={()=>props.go({page:'customize',section:'connectors'})}
          onManageBots={()=>props.go({page:"customize",section:"bots"})}
          onBot={(id) => {
            if(props.followupId)void props.coordinator(props.followupId,id)
            else{actions.bot(id);actions.machine(preferredMachine(data,id))}
          }}
          onContext={() => setContext(true)}
          draftLength={composer.draft.length}
          onFormat={kind=>editor.current?.format(kind)}
        >
          <ChatSubmit
            busy={busy}
            queueing={queueing}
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
      {dragging&&<div className={css.dropOverlay}><span className={css.dropOverlayIcon}><Icon name="paperclip" size={24}/></span><strong>{t('composerDropFiles')}</strong><small>{t('composerFileHint')}</small></div>}
      {recipientHint&&<p className={css.chatHint} role="status">{recipientHint}</p>}
      <ComposerNotice reading={reading} fileProgress={fileProgress} blocked={blocked} connectorError={connectorError} busy={busy} busyState={busyState} botName={busyBotName} />
      {file&&<AttachmentPreview file={file} onClose={()=>setFile(null)}/>}
      <ComposerContext
        open={context}
        data={data}
        botId={botId}
        machineId={machineId}
        locked={!!props.followupId}
        connectorIds={connectorIds}
        onMachine={actions.machine}
        onConnectors={ids=>actions.connectors(ids,draftKey)}
        onManage={section=>{setContext(false);props.go({page:'customize',section})}}
        onClose={() => {
          setFile(null)
          setContext(false)
        }}
      />
      <ComposerSourceDialog kind={sourcePicker} tasks={recentTaskSources} artifacts={recentArtifactSources} onClose={()=>setSourcePicker(null)} onTask={task=>{actions.reuseHistory(task,draftKey);setSourcePicker(null);props.notify(t('historyAdded'));focusEditor()}} onArtifact={artifact=>{actions.reference(fixedArtifactReference(conversationKey(data,artifact.taskId),artifact),draftKey);setSourcePicker(null);props.notify(t('artifactReferenced'));focusEditor()}}/>
    </div>
  )
}

function QueuedMessages({items,onSendNow,onEdit,onDelete}:{items:QueuedTurn[];onSendNow:(id:string)=>void;onEdit:(item:QueuedTurn)=>void;onDelete:(id:string)=>void}){
 return <section className={css.queuedMessages} data-testid="queued-messages" aria-label={t('queuedMessages')}>
  <div className={css.queuedHeading}><strong>{t('queuedMessages')}</strong><span>{items.length}</span></div>
  {items.map(item=><div className={css.queuedRow} key={item.id}>
   <div className={css.queuedCopy}><p>{item.prompt}</p>{item.attachments.length>0&&<small>{item.attachments.length} {t('files')}</small>}</div>
   <div className={css.queuedActions}><Button aria-label={t('sendNow')} title={t('sendNow')} onClick={()=>onSendNow(item.id)}>{t('sendNow')}</Button><Button className={css.queuedIcon} aria-label={t('editQueued')} title={t('editQueued')} onClick={()=>onEdit(item)}><Icon name="edit" size={14}/></Button><Button className={css.queuedIcon} aria-label={t('deleteQueued')} title={t('deleteQueued')} onClick={()=>onDelete(item.id)}><Icon name="close" size={14}/></Button></div>
  </div>)}
 </section>
}

function ComposerNotice({
  reading,
  fileProgress,
  blocked,
  connectorError,
  busy,
  busyState,
  botName,
}: {
  reading: boolean
  fileProgress?: {current:number;total:number;name:string}
  blocked: ReturnType<typeof executionBlock>
  connectorError: boolean
  busy: boolean
  busyState?: 'queued' | 'running' | 'paused'
  botName: string
}) {
  const notice = reading ? 'fileReading' : connectorError ? 'connectorErrorHint' : blocked
  const hint = busyState === 'paused' ? 'chatPausedHint' : busyState === 'queued' ? 'chatQueuedHint' : 'chatRunningHint'
  return (
    <>
      {notice && (
        <p className={css.composerBlocked} role="status">
          {t(notice)}{notice==='fileReading'&&fileProgress?' '+fileProgress.current+'/'+fileProgress.total:''}
        </p>
      )}
      {busy && <p className={css.chatHint} role="status">{botName} · {t(hint)}</p>}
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

function ComposerToolbar({
  data,
  botId,
  machineName,
  followup,
  addMenuRef,
  connectorMenuRef,
  selectedConnections,
  onConnectorChange,
  onAttach,
  onConnectors,
  onRecentTask,
  onRecentArtifact,
  onManageConnectors,
  onBot,
  onManageBots,
  onContext,
  draftLength,
  onFormat,
  children,
}: {
  data: Snapshot
  botId: string
  machineName: string
  followup: boolean
  addMenuRef: Ref<HTMLButtonElement>
  connectorMenuRef: Ref<HTMLButtonElement>
  selectedConnections: ReturnType<typeof enabledConnections>
  onConnectorChange: (ids: string[]) => void
  onAttach: () => void
  onConnectors: () => void
  onRecentTask: () => void
  onRecentArtifact: () => void
  onManageConnectors: () => void
  onBot: (id: string) => void
  onManageBots: () => void
  onContext: () => void
  draftLength: number
  onFormat:(kind:import('../../../../../packages/demo/browser/composers').MarkdownFormat)=>void
  children: ReactNode
}) {
  return (
    <div className={css.composerFooter}>
      <div className={css.composerTools}>
        <ComposerAddMenu triggerRef={addMenuRef} onAttach={onAttach} onConnectors={onConnectors} onRecentTask={onRecentTask} onRecentArtifact={onRecentArtifact} onContext={onContext}/>
        {draftLength>0&&<ComposerFormatMenu onFormat={onFormat}/>}
        <ConnectorMenu triggerRef={connectorMenuRef} connections={data.appConnections} selected={selectedConnections.map(item=>item.id)} onChange={onConnectorChange} onManage={onManageConnectors}/>
        {followup&&<Button className={css.environmentChip} aria-label={t('machine')+' · '+machineName} title={t('inputSettings')} onClick={onContext}><Icon name="cloud" size={15}/><span>{machineName}</span></Button>}
        <span className={css.botPicker}><Select
            className={css.botTrigger}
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
          /></span>
      </div>
      <div className={css.composerTools}>
        {draftLength>=1600&&<span className={css.charCount} data-testid="composer-count" role="status">{draftLength}/2000</span>}
        {children}
      </div>
    </div>
  )
}

function ChatSubmit({
  busy,
  queueing,
  sending,
  followup,
  disabled,
  onStop,
  onSubmit,
}: {
  busy: boolean
  queueing: boolean
  sending: boolean
  followup: boolean
  disabled: boolean
  onStop: () => void
  onSubmit: () => void
}) {
  if (busy)
    return (
      <div className={css.submitGroup}>
        <Button className={css.stopButton} aria-label={t('stop')} title={t('stop')} onClick={onStop}>
          <Icon name="stop" size={14} />
        </Button>
        <Button
          className={css.sendButton}
          variant="primary"
          aria-label={(queueing ? t('chatQueueSend') : t('send')) + ' ↑'}
          title={queueing ? t('chatQueueSend') : t('send')}
          disabled={disabled}
          onClick={onSubmit}
        >
          <Icon name="arrow" size={18} />
        </Button>
      </div>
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
