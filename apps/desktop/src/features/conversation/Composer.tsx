import {requestConversationLocate} from '../../../../../packages/demo/browser/conversation-tools'
import {activeQuestion,waitingForAnswer} from '../../../../../packages/demo/conversation/question'
import {questionDrafts,useQuestionDraft} from './question-drafts'
import {suggestedConnector} from '../../../../../packages/demo/capabilities'
import {hasComposerContent,submissionSnapshot} from '../../../../../packages/demo/browser/composers'
import {conversationList,recentConversations} from '../../../../../packages/demo/workspace-navigation'
import {ReferenceList} from './ReferenceList'
import {composerActivity,composerContextSummary,conversationComposer} from '../../../../../packages/demo/composer'
import {toolDetail} from '../../../../../packages/demo/conversation/tool-detail'
import {ComposerActivity} from './ComposerActivity'
import {enabledConnections} from '../../../../../packages/demo/connectors'
import {buildTypes,websiteTemplates,type BuildType} from '../../../../../packages/demo/build-types'
import {expenseOriginalPrompt} from '../../../../../packages/demo/mock/recorded-expense-conversation'
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  type Ref,
  type RefObject,
} from 'react'
import {observeSuggestionEditor} from '../../../../../packages/demo/composer-suggestion'
import { Button } from '@deepseek-ai/dsh-client-ui-primitives'
import { composerFor, type UIProps } from '../../framework/ui-face'
import {
  executionBlock,
  type Artifact,
  type Task,
  type QueuedTurn,
} from '../../../../../packages/demo/model'
import {CHAT_FILE_ACCEPT,type ChatAttachment} from '../../../../../packages/demo/attachments'
import { text as t } from '../../../../../packages/demo/i18n'
import { Icon } from '../../ui/Icon'
import { AttachmentList } from './AttachmentList'
import {AttachmentPreview} from './AttachmentPreview'
import {ComposerConnections,ComposerEnvironment} from './ComposerContext'
import {ComposerAddMenu,ComposerSourceDialog} from './ComposerMenus'
import { useChatFiles } from './useChatFiles'
import {conversationKey} from '../../../../../packages/demo/conversation/queries'
import {conversationScope,latestTask} from '../../../../../packages/demo/collaboration'
import { ChatEditor,type ChatEditorHandle } from './ChatEditor'
import {VoiceCapture,useVoiceSimulation} from './VoiceCapture'
import css from './Composer.module.css'

export function Composer(props: Pick<UIProps,'useData'|'useStore'|'actions'|'t'|'notify'|'converse'|'queue'|'removeQueued'|'sendQueuedNow'|'coordinator'|'stop'|'go'|'useRoute'|'openReference'|'answerQuestion'> & { followupId?: string }) {
  const { useData, useStore, actions, t } = props
  const data = useData((s) => s)
  const view = useStore((s) => s)
  const draftKey = conversationKey(data, props.followupId)
  const composer = composerFor(view.composers, draftKey)
  const mode=view.mode??'auto'
  const queued=props.followupId?(data.queuedTurns??[]).filter(item=>item.scope===draftKey):[]
  const latest=latestTask(data.tasks.filter(task=>conversationScope(data,task.id)===draftKey))
  const queuePaused=queued.length>0&&queued.every(item=>item.paused===true)
  const recentTaskSources=recentConversations(conversationList(data)).filter(item=>!!item.task).slice(0,8)
  const recentArtifactSources=data.artifacts.slice(0,8)
  const [file, setFile] = useState<ChatAttachment | null>(null),
    [sourcePicker, setSourcePicker] = useState<'tasks'|'artifacts'|null>(null),
    [dragging, setDragging] = useState(false),
    [buildType, setBuildType] = useState<BuildType | null>(null),
    [buildTypeOpen, setBuildTypeOpen] = useState(false)
  const route=props.useRoute(s=>s)
  const activeRoute=useRef(route),mounted=useRef(true)
  useLayoutEffect(()=>{activeRoute.current=route},[route])
  useEffect(()=>{mounted.current=true;return()=>{mounted.current=false}},[])
  useEffect(()=>{const node=document.querySelector<HTMLElement>('[data-testid="task-composer-editor"] [data-primary-editor=true]');return node?observeSuggestionEditor(node):undefined},[])
  useEffect(()=>{const onError=(event:Event)=>{const message=(event as CustomEvent<{message?:string}>).detail?.message;if(message)props.notify(message)};window.addEventListener('dsh-composer-error',onError);return()=>window.removeEventListener('dsh-composer-error',onError)},[props.notify])
  const input = useRef<HTMLInputElement>(null),
    addMenu = useRef<HTMLButtonElement>(null),
    editor = useRef<ChatEditorHandle>(null),
    dragDepth = useRef(0)
  const voice=useVoiceSimulation(draftKey,()=>{props.notify(t('voiceNoAudio'));requestAnimationFrame(()=>editor.current?.focus())})
  const cancelVoice=()=>{voice.cancel();requestAnimationFrame(()=>editor.current?.focus())}
  /* A source panel is a detour from writing: after it unmounts, hand the keyboard back to the draft. */
  const previousSourcePicker=useRef<'tasks'|'artifacts'|null>(null)
  useEffect(()=>{
    if(previousSourcePicker.current!==null&&sourcePicker===null)editor.current?.focus()
    previousSourcePicker.current=sourcePicker
  },[sourcePicker])
  const {parent,botId,machineId,busy,blocked,recipient,recipientHint}=conversationComposer(data,props.followupId,composer.draft,view.bot,view.machine)
  const question=parent&&waitingForAnswer(parent)?activeQuestion(parent):undefined
  const blockedQuestion=!!(question?.approval||question?.queue||question?.secret)
  const editableQuestion=blockedQuestion?undefined:question
  const answerDraft=useQuestionDraft(question)
  const editorDraft=editableQuestion?answerDraft.note:composer.draft
  const hasAnswer=!!answerDraft.selected.length||!!answerDraft.note.trim()
  const activity=props.followupId?composerActivity(data,parent):undefined
  const activityInWorkspace=activity?.state==='completed'&&view.contextOpen&&view.workPanel==='tool'&&!!toolDetail(data,draftKey,view.toolSelection)?.recorded
  /* Source selects the composer placeholder by mode: webpage has its own copy. */
  const composerPlaceholder=question?.queue?t('queueCardChoose'):question?.approval?t('approvalChoose'):question?.secret?t('secretChoose'):question?t('questionOptional'):props.followupId
    ? t('assistantFollowup')
    : buildType==='website'?t('buildWebsitePlaceholder'):t('assignTask')
  const selectedIds=composer.connectorIds??parent?.connectors?.map(c=>c.id)??[]
  const selectedConnections=enabledConnections(data.appConnections,selectedIds)
  const selectedConnectorUses=selectedIds.map(id=>{
    const live=data.appConnections.find(connection=>connection.id===id)
    if(live)return {id,name:live.name,connected:live.status!=='error',error:live.status==='error'}
    const historical=parent?.connectors?.find(connection=>connection.id===id)
    return {id,name:historical?.name??id,connected:false,error:false}
  })
  const contextSummary=composerContextSummary(composer.attachments,composer.references??[],selectedConnectorUses)
  const capabilitySuggestion=suggestedConnector(composer.draft||latest?.prompt||'',data.appConnections)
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
  const disabled = blockedQuestion?true:question?(!hasAnswer||answerDraft.submitting):
    !!blocked ||
    connectorError ||
    reading ||
    !hasComposerContent(composer)
  const { sending, submit } = useComposerSubmission(
    disabled,
    filesReading,
    async () => {
      if(blockedQuestion)return
      if(question&&parent){const ok=await questionDrafts.submit(question,(selected,note)=>props.answerQuestion(parent.id,question.id,selected,note));if(ok)requestAnimationFrame(()=>document.querySelector<HTMLElement>('[data-testid=question-answered]')?.focus({preventScroll:true}));return}
      const submitted=submissionSnapshot({...composer,connectorIds})
      const sourceRoute=route
      if(queueing){
        const queuedId=await props.queue(props.followupId!,submitted.draft,botId,machineId,submitted.attachments,submitted.connectorIds,submitted.references,mode,submitted.canvasMarks)
        if(queuedId)actions.submitted(draftKey,submitted,draftKey,false)
        else actions.submissionFailed(draftKey,submitted)
        return
      }
      const feature=!props.followupId&&mode!=='chat'?(buildType==='website'?'website':buildType==='mobileApp'?'mobile-app':undefined):undefined
      const id=await props.converse(props.followupId,submitted.draft,botId,machineId,submitted.attachments,submitted.connectorIds,submitted.references,mode,submitted.branch,feature,submitted.canvasMarks)
      if(id){
        const active=mounted.current&&activeRoute.current===sourceRoute
        actions.submitted(draftKey,submitted,id,active)
        if(active)props.go({page:'task',id})
      }else actions.submissionFailed(draftKey,submitted)
    },
  )
  const addFile=()=>input.current?.click()
  function reuseTaskSource(task:Task){
    try{actions.reuseHistory(task,draftKey);setSourcePicker(null);props.notify(t('historyAdded'))}
    catch(error){props.notify(error instanceof Error?error.message:String(error))}
  }
  function referenceArtifactSource(artifact:Artifact){
    try{
      const sourceScope=conversationKey(data,artifact.taskId)
      actions.sourceArtifact(artifact,sourceScope,draftKey)
      setSourcePicker(null)
      props.notify(t(sourceScope===draftKey?'artifactReferenced':'artifactImported'))
    }catch(error){props.notify(error instanceof Error?error.message:String(error))}
  }
  const focusBuildTrigger=()=>setTimeout(()=>requestAnimationFrame(()=>(document.querySelector<HTMLElement>('[data-home-template-trigger="build"]')??document.querySelector<HTMLElement>('[data-testid="build-trigger"]')??addMenu.current)?.focus()),0)
  const closeCatalog=()=>{setBuildTypeOpen(false);focusBuildTrigger()}
  const closeFeature=()=>{setBuildType(null);focusBuildTrigger()}
  useEffect(()=>{
    if(props.followupId)return
    window.dispatchEvent(new CustomEvent('dsh-home-shell-state',{detail:{active:buildTypeOpen||buildType==='website'||buildType==='mobileApp'}}))
    return()=>{window.dispatchEvent(new CustomEvent('dsh-home-shell-state',{detail:{active:false}}))}
  },[buildType,buildTypeOpen,props.followupId])
  useEffect(()=>{
    if(props.followupId)return
    const open=()=>setBuildTypeOpen(true)
    window.addEventListener('dsh-home-open-build',open)
    return()=>window.removeEventListener('dsh-home-open-build',open)
  },[props.followupId])
  useEffect(()=>{
    if(props.followupId)return
    const key=(event:KeyboardEvent)=>{
      if(event.key!=='Escape'||!buildTypeOpen||event.defaultPrevented)return
      const catalog=document.querySelector<HTMLElement>('[data-testid="build-catalog"]')
      if(!catalog||!event.target||!catalog.contains(event.target as Node))return
      event.preventDefault();closeCatalog()
    }
    window.addEventListener('keydown',key)
    return()=>window.removeEventListener('keydown',key)
  },[buildType,buildTypeOpen,props.followupId])
  useEffect(()=>{
    if(!buildTypeOpen)return
    const frame=requestAnimationFrame(()=>document.querySelector<HTMLElement>('[data-testid="build-catalog"] button[data-testid^="build-type-"]')?.focus())
    return()=>cancelAnimationFrame(frame)
  },[buildTypeOpen])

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
      {/* Source renders the build catalog and the website feature panel inline above the composer, 12px away. */}
      {buildTypeOpen&&<BuildCatalogPanel dark={data.theme==='dark'} onPick={id=>{setBuildType(id);setBuildTypeOpen(false)}} onClose={closeCatalog}/>}
      {buildType==='website'&&!buildTypeOpen&&<WebsiteFeaturePanel onDraft={prompt=>{actions.draft(prompt,draftKey);requestAnimationFrame(()=>document.querySelector<HTMLElement>('[data-testid=task-composer-editor] [data-primary-editor=true]')?.focus())}} onClose={closeFeature}/>}
      {buildType==='mobileApp'&&!buildTypeOpen&&<MobileAppFeaturePanel onDraft={()=>{actions.draft(expenseOriginalPrompt,draftKey);requestAnimationFrame(()=>editor.current?.focus())}} onClose={closeFeature}/>}
      <ComposerActivity activity={activityInWorkspace?undefined:activity} onOpen={()=>{if(activity?.machineId)actions.capabilities('environments',activity.machineId);else if(activity)actions.workPanel('details',activity.taskId)}}/>
      <div className={css.composer} data-testid="task-composer-editor">
        <div className={css.composerContext} data-testid="composer-context">
        {capabilitySuggestion&&<div className={css.capabilitySuggestion} data-capability-suggestion><Icon name="cable" size={16}/><span><strong>{t('capabilitySuggested')} · {capabilitySuggestion.name}</strong><small>{t('capabilitySuggestHint').replace('{name}',capabilitySuggestion.name)}</small></span><Button variant="outline" onClick={()=>actions.capabilities('connectors',capabilitySuggestion.id)}>{t('capabilityReviewConnect')}</Button></div>}

        {composer.failed&&<div className={css.recovery} role="status"><span>{t('sendFailedDraft')}</span><Button onClick={()=>{try{actions.restoreSubmitted(draftKey)}catch(error){props.notify(error instanceof Error?error.message:String(error))}}}>{t('restoreSubmitted')}</Button></div>}
        {queued.length>0&&<QueuedMessages items={queued} paused={queuePaused} onResume={()=>void props.sendQueuedNow(queued[0].id)} onSendNow={id=>void props.sendQueuedNow(id)} onDelete={id=>void props.removeQueued(id)} onEdit={item=>{void props.removeQueued(item.id);actions.queuedDraft(draftKey,item);requestAnimationFrame(()=>document.querySelector<HTMLElement>('[data-testid=task-composer-editor] [data-primary-editor=true]')?.focus())}}/>}
        {composer.branch&&<div className="th-branch-context" data-testid="branch-context"><strong>{t('branchContext')} · {t('branchCount').replace('{count}',String(composer.branch.turns.length))}</strong><span>{composer.branch.title}</span><small>{t('branchHint')}</small>{composer.branch.workspace&&<small>{t(composer.branch.workspace.strategy==='reuse'?'branchWorkspaceSelectedReuse':'branchWorkspaceSelectedNew')}</small>}<div><button type="button" onClick={()=>{requestConversationLocate({scope:composer.branch!.conversationId,turnId:composer.branch!.taskId,role:'user',attempt:composer.branch!.turns.at(-1)!.attempt});props.go({page:'task',id:composer.branch!.taskId})}}>{t('branchSource')}</button><button type="button" onClick={()=>actions.branch(undefined,draftKey)}>{t('branchRemove')}</button></div></div>}
        {contextSummary&&<details className={css.contextSummary} data-testid="composer-context-details" open={connectorError||undefined}><summary aria-label={t('composerContextExpand')} data-chat-disclosure><Icon name="paperclip" size={14}/><span title={contextSummary}>{contextSummary}</span><Icon name="down" size={13}/></summary><div className={css.contextItems}>

        <ReferenceList onChange={refs=>actions.references(refs,draftKey)} references={composer.references??[]} onRemove={id=>actions.references((composer.references??[]).filter(item=>item.id!==id),draftKey)} onOpen={reference=>props.openReference(reference,props.followupId)}/>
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
        </div></details>}
        {fileIssues.length>0&&<div className={css.fileIssues} data-testid="attachment-errors" role="status"><div className={css.fileIssuesHead}><span><Icon name="info" size={15}/>{t('attachmentSkipped')}</span><Button aria-label={t('dismiss')} title={t('dismiss')} onClick={dismissFileIssues}><Icon name="close" size={13}/></Button></div><ul>{fileIssues.map(issue=><li key={issue.name+'|'+issue.message}><strong>{issue.name}</strong><span>{issue.message}</span></li>)}</ul>{canRetryFiles&&<Button className={css.fileRetry} disabled={reading} onClick={retryFiles}><Icon name="retry" size={14}/>{t('retryFailedFiles')}</Button>}</div>}
        <input
          ref={input}
          data-testid="composer-file-input"
          hidden
          type="file"
          accept={CHAT_FILE_ACCEPT}
          multiple
          aria-label={t('attachFile')}
          tabIndex={-1}
          onChange={(event) => {
            void addFiles(Array.from(event.target.files ?? []))
            event.target.value = ''
          }}
        />
        </div>
        <div className="th-voice-editor" hidden={voice.state.phase!=='idle'}><ChatEditor
          ref={editor}
          draft={editorDraft}
          canvasMarks={editableQuestion?undefined:composer.canvasMarks}
          maxLength={editableQuestion?1000:2000}
          followup={!!props.followupId}
          placeholder={composerPlaceholder}
          onDraft={value=>editableQuestion?questionDrafts.set(editableQuestion,{note:value}):actions.draft(value,draftKey)}
          onCanvasMarksRestored={(draft,marks)=>{if(!editableQuestion)actions.canvasMarksRestored(draftKey,draft,marks)}}
          onFiles={(files) => void addFiles(files)}
          onSubmit={() => {if(question||!connectorError)void submit()}}
          onContext={() => addMenu.current?.click()}
          onQueue={queueing?()=>{if(question||!connectorError)void submit()}:undefined}
        /></div>
        <div className="th-voice-toolbar" hidden={voice.state.phase!=='idle'}><ComposerToolbar addMenuRef={addMenu} mode={mode} onMode={actions.mode} home={!props.followupId} onAttach={()=>input.current?.click()} onRecentTask={()=>setSourcePicker('tasks')} onRecentArtifact={()=>setSourcePicker('artifacts')} environment={<ComposerEnvironment data={data} botId={botId} machineId={machineId} locked={!!props.followupId} onChange={actions.machine} onManage={()=>actions.capabilities('environments')}/>} connections={<ComposerConnections connections={data.appConnections} selected={connectorIds} onChange={ids=>actions.connectors(ids,draftKey)} onManage={()=>actions.capabilities('connectors')}/>} draftLength={editorDraft.length} buildType={buildType} onBuild={()=>setBuildTypeOpen(true)} onClearBuild={()=>{setBuildType(null);setBuildTypeOpen(false)}}
        >
          <button type="button" className="th-voice-start" data-testid="voice-start" aria-label={t('voiceStart')} title={t('voiceStart')} disabled={!!question||reading||sending} onClick={()=>voice.start()}><Icon name="microphone" size={16}/></button>
          <ChatSubmit
            busy={busy}
            queueing={queueing}
            answering={!!question}
            hasDraft={question?hasAnswer:hasComposerContent(composer)}
            sending={sending}
            followup={!!props.followupId}
            disabled={disabled || sending}
            onStop={() => {
              if (parent) void props.stop(parent.id)
            }}
            onSubmit={() => void submit()}
          />
        </ComposerToolbar></div>
        {voice.state.phase!=='idle'&&<VoiceCapture state={voice.state} onCancel={cancelVoice} onAction={voice.transcribe}/>}
      </div>
      {dragging&&<div className={css.dropOverlay}><span className={css.dropOverlayIcon}><Icon name="paperclip" size={24}/></span><strong>{t('composerDropFiles')}</strong><small>{t('composerFileHint')}</small></div>}
      {question&&answerDraft.storageError&&<p className={css.chatHint} role="status">{t('composerStorageError')}</p>}
      {recipientHint&&<p className={css.chatHint} role="status">{recipientHint}</p>}
      <ComposerNotice reading={reading} fileProgress={fileProgress} blocked={blocked} connectorError={connectorError}/>
      <AttachmentPreview file={file} onClose={()=>setFile(null)}/>
      <ComposerSourceDialog kind={sourcePicker} tasks={recentTaskSources} artifacts={recentArtifactSources} onClose={()=>setSourcePicker(null)} onTask={reuseTaskSource} onArtifact={referenceArtifactSource}/>
    </div>
  )
}

function QueuedMessages({items,paused,onResume,onSendNow,onEdit,onDelete}:{items:QueuedTurn[];paused:boolean;onResume:()=>void;onSendNow:(id:string)=>void;onEdit:(item:QueuedTurn)=>void;onDelete:(id:string)=>void}){
 const [menu,setMenu]=useState<string|null>(null)
 return <section className={css.queuedMessages} data-testid="queued-messages" aria-label={t('queuedMessages')}>
  {paused&&<div className={css.queuePaused} data-testid="queue-paused" role="status"><span className={css.queuePausedReason}>{t('queuePausedReason')}</span><Button className={css.queueResume} aria-label={t('resumeQueue')} title={t('resumeQueue')} onClick={onResume}>{t('resumeQueue')}</Button></div>}
  <details className={css.queueDisclosure} open={paused||undefined}><summary data-chat-disclosure>{t('queueSummary').replace('{count}',String(items.length))}<Icon name="down" size={13}/></summary>
  <p className="th-execution-hint">{t('queueDeliveryHint')}</p><div className={[css.queuedList,paused?css.queuedListPaused:''].filter(Boolean).join(' ')}>
  {items.map((item,index)=><div className={css.queueItem} key={item.id}>
   <div className={css.queuedCompactRow} data-testid={index===0?'queue-first-row':undefined}>
    <button type="button" className={css.queuedPrompt} data-testid="queue-prompt" title={item.prompt} onClick={()=>{setMenu(null);onEdit(item)}}>{item.prompt}</button>
    <div className={css.queuedActions}><Button className={css.queueSend} aria-label={t('stopAndSend')} title={t('stopAndSend')} onClick={()=>{setMenu(null);onSendNow(item.id)}}>{t('stopAndSend')}</Button>
     <div className={css.queueMore}><Button className={css.queueMoreButton} aria-label={t('moreActions')} title={t('moreActions')} aria-expanded={menu===item.id} onClick={()=>setMenu(menu===item.id?null:item.id)}><Icon name="more" size={14}/></Button></div>
    </div>
   </div>
   {menu===item.id&&<div className={css.queueMenu} role="menu"><button type="button" role="menuitem" aria-label={t('editQueued')} onClick={()=>{setMenu(null);onEdit(item)}}>{t('editQueued')}</button><button type="button" role="menuitem" aria-label={t('deleteQueued')} onClick={()=>{setMenu(null);onDelete(item.id)}}>{t('deleteQueued')}</button></div>}
  </div>)}
  </div>
  </details>
 </section>
}

function ComposerNotice({
  reading,
  fileProgress,
  blocked,
  connectorError,
}: {
  reading: boolean
  fileProgress?: {current:number;total:number;name:string}
  blocked: ReturnType<typeof executionBlock>
  connectorError: boolean
}) {
  const notice = reading ? 'fileReading' : connectorError ? 'connectorErrorHint' : blocked
  return (
    <>
      {notice && (
        <p className={css.composerBlocked} role="status">
          {t(notice)}{notice==='fileReading'&&fileProgress?' '+fileProgress.current+'/'+fileProgress.total:''}
        </p>
      )}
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

function ComposerToolbar({addMenuRef,mode,onMode,home,onAttach,onRecentTask,onRecentArtifact,environment,connections,draftLength,buildType,onBuild,onClearBuild,children}:{addMenuRef:Ref<HTMLButtonElement>;mode:import('../../../../../packages/demo/model').ConversationMode;onMode:(value:import('../../../../../packages/demo/model').ConversationMode)=>void;home:boolean;onAttach:()=>void;onRecentTask:()=>void;onRecentArtifact:()=>void;environment:ReactNode;connections:ReactNode;draftLength:number;buildType:BuildType|null;onBuild:()=>void;onClearBuild:()=>void;children:ReactNode}) {
 return <div className={css.composerFooter}>
  <div className={css.composerTools}>
   <ComposerAddMenu triggerRef={addMenuRef} onAttach={onAttach} onRecentTask={onRecentTask} onRecentArtifact={onRecentArtifact} home={home} onBuild={onBuild} onChat={()=>onMode('chat')}/>
   {connections}{environment}
   {mode!=='auto'&&<button type="button" data-testid="composer-mode-tag" className={css.modeTag} aria-label={t('clearConversationMode')} onClick={()=>onMode('auto')}><Icon name={mode==='chat'?'activity':'sparkles'} size={14}/><span>{t(mode==='chat'?'chatMode':'agentMode')}</span><Icon name="close" size={12}/></button>}
   {buildType&&<><button type="button" data-testid="build-trigger" className={css.buildTypeTrigger} aria-label={t('buildTypeChoose')} onClick={onBuild}><Icon name="sparkles" size={14}/><span data-testid="build-type-tag">{t(buildTypes.find(item=>item.id===buildType)!.label)}</span></button><button type="button" className={css.buildTypeClear} aria-label={t('buildTypeClear')} onClick={onClearBuild}><Icon name="close" size={13}/></button></>}
  </div>
  <div className={css.composerTools}>{draftLength>=1600&&<span className={css.charCount} data-testid="composer-count" role="status">{draftLength}/2000</span>}{children}</div>
 </div>
}

function ChatSubmit({
  busy,
  queueing,
  answering,
  hasDraft,
  sending,
  followup,
  disabled,
  onStop,
  onSubmit,
}: {
  busy: boolean
  queueing: boolean
  answering:boolean
  hasDraft: boolean
  sending: boolean
  followup: boolean
  disabled: boolean
  onStop: () => void
  onSubmit: () => void
}) {
  if (busy) {
    return <div className={css.submitGroup}>
        <Button className={css.stopButton} data-testid="composer-stop" aria-label={t('stop')} title={t('stop')} onClick={onStop}>
          <span className={css.stopSquare} data-testid="stop-square"/>
        </Button>
        {(answering||hasDraft && queueing) && (
        <Button
          className={css.sendButton}
          data-testid="composer-send"
          variant="primary"
          aria-label={t(answering?'questionAnswer':'chatQueueSend') + ' ↑'}
          title={t(answering?'questionAnswer':'chatQueueSend')}
          disabled={disabled}
          onClick={onSubmit}
        >
          <Icon name="arrow" size={18} />
        </Button>
        )}
      </div>
  }
  return (
    <Button
      className={css.sendButton}
      data-testid="composer-send"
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

/* Source tdb preview variants: native spans for ecommerce cells, landing CTA, dashboard bars and profile blocks. */
function WebsiteTemplatePreview({kind}:{kind:'ecommerce'|'landing'|'dashboard'|'profile'}) {
  if(kind==='ecommerce') return (
    <span className={css.miniPreview} data-preview="ecommerce">
      <span className={css.miniEcommerceTitle}>{t('buildTemplateHistory')}</span>
      <span className={css.miniProducts}>{[0,1,2,3].map(index=><span className={css.miniProduct} data-active={index===2} key={index}><span className={css.miniProductIcon}/></span>)}</span>
    </span>
  )
  if(kind==='landing') return (
    <span className={css.miniPreview} data-preview="landing">
      <span className={css.miniDot}/>
      <span className={css.miniLandingTitle}>{t('buildTemplateLandingHeadline')}</span>
      <span className={css.miniCta}/>
    </span>
  )
  if(kind==='dashboard') return (
    <span className={css.miniPreview} data-preview="dashboard">
      <span className={css.miniDot}/>
      <span className={css.miniDashboardTitle}>{t('buildTemplateDashboardTitle')}</span>
      <span className={css.miniBar}/>
      <span className={css.miniPanel}/>
    </span>
  )
  return (
    <span className={css.miniPreview} data-preview="profile">
      <span className={css.miniDot}/>
      <span className={css.miniProfileTitle}>{t('buildTemplateAboutUs')}</span>
      <span className={css.miniRule}/>
      <span className={css.miniPhotos}><span className={css.miniPhoto}/><span className={css.miniPhoto}/></span>
    </span>
  )
}

/* Source tS8: inline build catalog above the composer (panel padding 16px). */
function BuildCatalogPanel({dark,onPick,onClose}:{dark:boolean;onPick:(id:BuildType)=>void;onClose:()=>void}) {
  return (
    <section className={css.buildCatalog} data-testid="build-catalog" aria-label={t('buildTypeChoose')}>
      <header className={css.buildCatalogHead}>
        <h2 className={css.buildCatalogTitle} data-testid="build-catalog-title">{t('buildCatalogTitle')}</h2>
        <button type="button" className={css.buildCatalogClose} aria-label={t('buildClose')} onClick={onClose}><Icon name="close" size={18}/></button>
      </header>
      <div className={css.buildCatalogGrid}>
        {buildTypes.map(item=><button type="button" key={item.id} data-testid={`build-type-${item.id}`} aria-label={t(item.label)} className={css.buildCatalogItem} onClick={()=>onPick(item.id as BuildType)}>
          <span className={css.buildCatalogPreview} data-testid={`build-type-${item.id}-preview`}>{(dark?item.previewDark:item.preview)?<img src={`build-previews/${dark?item.previewDark:item.preview}`} alt=""/>:<Icon name="sparkles" size={32}/>}</span>
          <span className={css.buildCatalogLabel}>{t(item.label)}{item.studioOnly&&<span className={css.buildCatalogBadge}>{t('buildStudioOnly')}</span>}</span>
        </button>)}
      </div>
    </section>
  )
}


/* Only the recorded mobile idea is actionable; its full prompt matches the captured task. */
function MobileAppFeaturePanel({onDraft,onClose}:{onDraft:()=>void;onClose:()=>void}) {
 return <section className={css.buildWebsite} data-testid="build-mobile-panel">
  <div className={css.buildWebsiteHeader}><div className={css.buildWebsiteTitle}>构建一个移动应用</div><button type="button" className={css.buildArrow} aria-label={t('buildClose')} onClick={onClose}><Icon name="close" size={16}/></button></div>
  <div className={css.buildIdeasGrid}><button type="button" className={css.buildIdeaCard} data-testid="mobile-idea-expense" onClick={onDraft}><span className={css.buildIdeaIcon}><Icon name="file" size={16}/></span><span className={css.buildIdeaLabel}>构建报销及审批应用</span></button></div>
 </section>
}

/* Source tdb: website feature panel (panel padding 12px, 177x100 template cards, idea prompts). */
function WebsiteFeaturePanel({onDraft,onClose}:{onDraft:(prompt:string)=>void;onClose:()=>void}) {
  const [selected,setSelected]=useState<string|null>(null)
  const [refreshSeed,setRefreshSeed]=useState(0)
  const [atStart,setAtStart]=useState(true)
  const [atEnd,setAtEnd]=useState(false)
  const scroller=useRef<HTMLDivElement>(null)
  const sync=()=>{const el=scroller.current;if(!el)return;setAtStart(el.scrollLeft<=1);setAtEnd(el.scrollLeft>=el.scrollWidth-el.clientWidth-1)}
  useEffect(()=>{sync()},[])
  const baseIdeas=selected?websiteTemplates.find(item=>item.name===selected)?.ideas??[]:websiteTemplates[0].ideas
  const ideas=baseIdeas.map((_,index)=>baseIdeas[(index+refreshSeed)%baseIdeas.length])
  const scroll=(direction:number)=>{const el=scroller.current;if(!el)return;el.scrollBy({left:direction*el.clientWidth,behavior:'smooth'})}
  return (
    <section className={css.buildWebsite} data-testid="build-website-panel">
      <div className={css.buildWebsiteHeader}>
        <div className={css.buildWebsiteTitle} data-testid="build-website-title">{t('buildWebsiteTitle')}</div>
        <div className={css.buildWebsiteActions}>
          <button type="button" data-testid="website-templates-prev" aria-label={t('buildPrevious')} aria-disabled={atStart?'true':'false'} className={css.buildArrow} data-disabled={atStart} onClick={()=>scroll(-1)}><Icon name="back" size={16}/></button>
          <button type="button" data-testid="website-templates-next" aria-label={t('buildNext')} aria-disabled={atEnd?'true':'false'} className={css.buildArrow} data-disabled={atEnd} onClick={()=>scroll(1)}><Icon name="forward" size={16}/></button>
          <button type="button" className={css.buildArrow} aria-label={t('buildClose')} onClick={onClose}><Icon name="close" size={16}/></button>
        </div>
      </div>
      <div className={css.buildTemplateScroller} ref={scroller} onScroll={sync}>
        <div className={css.buildTemplateTrack}>
          {websiteTemplates.map((template,index)=>{
            const pressed=selected===template.name
            const first=index===0
            return <button type="button" key={template.name} className={css.buildTemplateCard} data-testid={first?'website-template-ecommerce':`website-template-${template.preview}-${index}`} aria-pressed={pressed?'true':'false'} data-selected={pressed} onClick={()=>setSelected(pressed?null:template.name)}>
              <span className={css.buildTemplateName} data-testid={first?'website-template-ecommerce-title':undefined}>{t(template.labelKey)}</span>
              <span className={css.buildTemplatePreview} data-testid={first?'website-template-ecommerce-preview':undefined}>
                <span className={css.buildMiniBrowser} data-testid={first?'website-template-ecommerce-browser':undefined}>
                  <span className={css.buildMiniToolbar}><span className={css.buildMiniDot} data-tone="error"/><span className={css.buildMiniDot} data-tone="warning"/><span className={css.buildMiniDot} data-tone="success"/><span className={css.buildMiniUrl}/></span>
                  <WebsiteTemplatePreview kind={template.preview}/>
                </span>
              </span>
            </button>
          })}
        </div>
      </div>
      <div className={css.buildIdeasHeader}>
        <div className={css.buildWebsiteTitle}>{t('buildExploreIdeas')}</div>
        <button type="button" className={css.buildArrow} aria-label={t('buildRefreshIdeas')} onClick={()=>setRefreshSeed(seed=>seed+1)}><Icon name="retry" size={16}/></button>
      </div>
      <div className={css.buildIdeasGrid}>
        {ideas.map((idea,index)=><button type="button" key={idea.title} className={css.buildIdeaCard} data-testid={`website-idea-${index}`} onClick={()=>onDraft(idea.prompt)}>
          <span className={css.buildIdeaIcon}><Icon name="sparkles" size={16}/></span>
          <span className={css.buildIdeaLabel}>{t(idea.labelKey)}</span>
        </button>)}
      </div>
    </section>
  )
}
