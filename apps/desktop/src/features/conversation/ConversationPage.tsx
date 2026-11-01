import type { PropsRenderSlots } from '@deepseek-ai/dsh-client-ui-slots'
import { useEffect,useLayoutEffect,useRef,useSyncExternalStore } from 'react'
import {isArtifactReference,wholeFileReference,type ContextReference} from '../../../../../packages/demo/conversation/context'
import {newFileAnnotationId} from '../../../../../packages/demo/browser/file-annotation'
import { conversationInfo,conversationScope,latestTask } from '../../../../../packages/demo/collaboration'
import { presentConversation,taskStatusLabel } from '../../../../../packages/demo/conversation/presentation'
import type { Snapshot,Task } from '../../../../../packages/demo/model'
import type { UIProps } from '../../framework/ui-face'
import { composerFor } from '../../framework/ui-face'
import { appendComposerPrompt } from '../../../../../packages/demo/browser/composers'
import css from '../../ui/Workspace.module.css'
import { ChatTranscript } from './Chat'
import { Composer } from './Composer'
import { ConversationExtension,ConversationExtensionBoundary } from './ConversationExtension'
import { ConversationContentView } from './ConversationContent'
import {jobDetail,jobGroupDetail} from '../../../../../packages/demo/conversation/job-detail'
import {workflowListAnchor} from '../../../../../packages/demo/conversation/job-panel'
import {resolveAttachmentSelection} from '../../../../../packages/demo/conversation/attachment-reader'
import {recordedFileShare} from '../../../../../packages/demo/conversation/file-share'
import {projectFileSaveState} from '../../../../../packages/demo/conversation/project-files'
import {ConversationFilesDialog} from './ConversationFilesDialog'
import {tryAnswerSkill} from './tryAnswerSkill'

export function ConversationPage({task,data,id,...props}:UIProps&PropsRenderSlots<'team.conversation.extension'>&{id:string;task?:Task;data:Snapshot}){
 const {actions,t,go}=props
 useSyncExternalStore(props.panels.subscribe,props.panels.getSnapshot)
 const info=conversationInfo(data,id),bot=data.bots.find(b=>b.id===info?.coordinatorId),instructionHistory=data.projectInstructions?.find(item=>item.projectId===info?.projectId)
 const conversation=presentConversation(data,id,props.panels)
 const view=props.useStore(s=>s),filesOpen=view.taskFilesScope===conversation.key
 const setFilesOpen=(open:boolean)=>actions.taskFiles(open?conversation.key:'')
 const addReference=(reference:ContextReference,prompt?:string)=>{try{actions.reference(reference,conversation.key,prompt);actions.context(false);requestAnimationFrame(()=>document.querySelector<HTMLElement>('[data-primary-editor=true]')?.focus())}catch(error){props.notify(error instanceof Error?error.message:String(error))}}
 useEffect(()=>()=>actions.taskFiles(''),[actions,conversation.key])
 const alive=useRef(true),currentId=useRef(id),replyCreating=useRef(false)
 useLayoutEffect(()=>{currentId.current=id},[id])
 useEffect(()=>{alive.current=true;return()=>{alive.current=false}},[])
 const queueWatch=useRef(false)
 const queuedCount=(data.queuedTurns??[]).filter(item=>item.scope===conversation.key).length
 useEffect(()=>{
  if(queuedCount>0){queueWatch.current=true;return}
  if(!queueWatch.current)return
  const latest=latestTask(data.tasks.filter(task=>conversationScope(data,task.id)===conversation.key))
  queueWatch.current=false
  if(latest&&latest.id!==id)go({page:'task',id:latest.id})
 },[queuedCount,data.revision,id,conversation.key,go])
 const startAgentFrom=(taskId:string,response:string)=>{
  try{const prompt=t('startAgentPrompt')+'\n\n'+t('assistantReply')+': '+response.slice(0,600);actions.draft(appendComposerPrompt(composerFor(view.composers,conversation.key).draft,prompt),conversation.key);actions.mode('agent');props.notify(t('agentModeReady'))}catch(error){props.notify(error instanceof Error?error.message:String(error));return}
  requestAnimationFrame(()=>document.querySelector<HTMLElement>('[data-testid=task-composer-editor] [data-primary-editor=true]')?.focus())
 }
 const createFromReply=async(taskId:string,prompt:string,forceAgent:boolean)=>{
  if(replyCreating.current||taskId!==conversation.latestTurnId)return
  replyCreating.current=true
  try{if(forceAgent)actions.mode('agent');return await props.followup(taskId,prompt,[],undefined,forceAgent?'agent':view.mode)}finally{replyCreating.current=false}
 }
 const forkFrom=(taskId:string,response:string,strategy?:import('../../../../../packages/demo/conversation/fork-workspace').ForkWorkspaceStrategy)=>{
  const index=conversation.turns.findIndex(turn=>turn.task.id===taskId)
  const turns=conversation.turns.slice(0,index<0?conversation.turns.length:index+1).map(turn=>({task:turn.task,response:turn.task.id===taskId?response:turn.response}))
  const cutoff=conversation.turns[index+1]?.task.started??Infinity
  try{actions.forkHistory(turns,conversation.timeline.filter(item=>item.kind==='message'&&item.created<cutoff).map(item=>item.id),'new',strategy)}catch(error){props.notify(error instanceof Error?error.message:String(error));return}
  props.notify(t('forkReady'))
  go({page:'overview'})
  requestAnimationFrame(()=>document.querySelector<HTMLElement>('[data-primary-editor=true]')?.focus())
 }
 const resolveSuggestion=async(taskId:string,eventId:string,prompt:string,decision:'accepted'|'dismissed')=>{
  let next=''
  try{if(decision==='accepted')next=appendComposerPrompt(composerFor(view.composers,'new').draft,prompt)}catch(error){props.notify(error instanceof Error?error.message:String(error));return false}
  const ok=await props.resolveNewTaskSuggestion(taskId,eventId,decision);if(!ok||!alive.current||currentId.current!==id)return false
  if(decision==='accepted'){actions.draft(next,'new');go({page:'overview'});requestAnimationFrame(()=>document.querySelector<HTMLElement>('[data-primary-editor=true]')?.focus())}
  return true
 }
 return <div className={css.taskPage} aria-label={info?.title}>
  <span id={'turn-navigation-entry-'+conversation.key}/>
  <div className={css.taskScroll} data-chat-scroll><div className={css.conversationPage} data-testid="conversation-page">
   <ChatTranscript
    key={conversation.key}
    turns={conversation.turns}
    timeline={conversation.timeline}
    scope={conversation.key}
    dark={data.theme==='dark'}
    instructionHistory={instructionHistory}
    onRestoreInstruction={(projectId,versionId,head)=>props.restoreProjectInstruction(conversation.key,projectId,versionId,head)}
    notify={props.notify}
    onQuote={addReference}
    onQuoteFile={(taskId,attempt,file,prompt)=>{try{const selection=resolveAttachmentSelection(data,id,{taskId,attempt,origin:'reply'},file);if(!selection)throw new Error(t('referenceUnavailable'));addReference(wholeFileReference(data,id,selection,newFileAnnotationId()),prompt)}catch(error){props.notify(error instanceof Error?error.message:String(error))}}}
    canShareFile={(taskId,attempt,file)=>!!recordedFileShare(data,id,resolveAttachmentSelection(data,id,{taskId,attempt,origin:'reply'},file))}
    onShareFile={(taskId,attempt,file)=>{const selection=resolveAttachmentSelection(data,id,{taskId,attempt,origin:'reply'},file);if(!selection||!recordedFileShare(data,id,selection)){props.notify(t('fileShareUnavailable'));return}actions.attachment(selection,undefined,true)}}
    saveFileState={(taskId,attempt,file)=>projectFileSaveState(data,id,resolveAttachmentSelection(data,id,{taskId,attempt,origin:'reply'},file))}
    onSaveFile={(taskId,attempt,file)=>{const selection=resolveAttachmentSelection(data,id,{taskId,attempt,origin:'reply'},file);if(!selection||!info?.projectId){props.notify(t('projectFileUnavailable'));return Promise.resolve(undefined)}return props.saveProjectFile(id,info.projectId,selection)}}
    onBranch={id=>{if(conversationInfo(data,id))go({page:'task',id});else props.notify(t('branchSourceMissing'))}}
    onReference={reference=>props.openReference(reference,task?.id)}
    onCreateReply={createFromReply}
    onFollowup={prompt=>{try{actions.draft(appendComposerPrompt(composerFor(view.composers,conversation.key).draft,prompt),conversation.key)}catch(error){props.notify(error instanceof Error?error.message:String(error));return}requestAnimationFrame(()=>document.querySelector<HTMLElement>('[data-testid=task-composer-editor] [data-primary-editor=true]')?.focus())}}
    onContinue={()=>{try{actions.draft(appendComposerPrompt(composerFor(view.composers,conversation.key).draft,t('turnContinuePrompt')),conversation.key)}catch(error){props.notify(error instanceof Error?error.message:String(error));return}requestAnimationFrame(()=>document.querySelector<HTMLElement>('[data-testid=task-composer-editor] [data-primary-editor=true]')?.focus())}}
    onTool={(taskId,itemId,jobPanel)=>{const selection={taskId,itemId,attempt:data.tasks.find(task=>task.id===taskId)?.attempt,jobPanel};if(jobDetail(data,id,selection)||jobGroupDetail(data,id,selection)||workflowListAnchor(data,id,selection))actions.job(selection);else actions.tool(selection)}}
    onWorkCard={(taskId,attempt,eventId,action)=>props.updateWorkCard(taskId,attempt,eventId,action)}
    onDetails={taskId=>actions.workPanel('details',taskId)}
    onFiles={()=>setFilesOpen(true)}
    onSearchSources={(taskId,attempt,itemId)=>actions.searchSources({taskId,attempt,itemId})}
    onLinkOpen={(taskId,attempt,itemId)=>actions.answerLink({taskId,attempt,itemId})}
    onTrySkill={skill=>tryAnswerSkill(props,view.composers,skill)}
    onOpenAttachment={(taskId,attempt,file,origin)=>{const selection=resolveAttachmentSelection(data,id,{taskId,attempt,origin},file);if(!selection)return false;actions.attachment(selection);return true}}
    onFork={forkFrom}
    onWebsiteSettings={website=>{props.openReference(website.reference,task?.id);actions.artifactView(website.artifact,{mode:'settings'})}}
    onReact={(taskId,reaction)=>props.reactTask(taskId,reaction)}
    onResponseFeedback={(taskId,feedback)=>props.saveResponseFeedback(taskId,feedback)}
    onResponseSurvey={(taskId,attempt,command)=>props.updateResponseSurvey(taskId,attempt,command)}
    onStartAgent={startAgentFrom}
    onEdit={source=>{
     try{actions.reuseHistory(source,conversation.key)}catch(error){props.notify(error instanceof Error?error.message:String(error));return}
     props.notify(t('historyAdded'))
     document.querySelector<HTMLElement>('[data-testid=task-composer-editor] [data-primary-editor=true]')?.focus()
    }}
    renderContent={(item,turnId)=><ConversationContentView
     item={item}
     onAnswer={(questionId,selected,note)=>props.answerQuestion(turnId,questionId,selected,note)}
     onExplain={prompt=>{try{actions.draft(appendComposerPrompt(composerFor(view.composers,conversation.key).draft,prompt),conversation.key);requestAnimationFrame(()=>document.querySelector<HTMLElement>('[data-primary-editor=true]')?.focus())}catch(error){props.notify(error instanceof Error?error.message:String(error))}}}
     onQuestionPreview={itemId=>actions.questionPreview({taskId:turnId,itemId,attempt:data.tasks.find(item=>item.id===turnId)?.attempt})}
     onSuggestion={(item,decision)=>resolveSuggestion(turnId,item.eventId,item.prompt,decision)}
     onProjectDelivery={props.updateProjectDelivery}
     onPlan={()=>actions.workPanel('plan',task?.id)}
     onRetry={id=>void props.retry(id)}
     onIntent={intent=>{if(intent.kind==='view'){props.openReference(intent.reference,task?.id);if(intent.viewMode&&isArtifactReference(intent.reference)){const artifact=data.artifacts.find(value=>value.id===intent.reference.artifactId&&value.version===intent.reference.version);if(artifact?.development&&(intent.viewMode==='dashboard'||intent.viewMode==='settings'||['dashboard','settings'].includes(view.artifactViews[artifact.id]?.mode??'')))actions.artifactView(artifact,{mode:intent.viewMode})}}else if(intent.kind==='reference')addReference(intent.reference,intent.prompt);else if(task)void props.submitIntent(task.id,intent)}}
     renderExtension={view=>{
      const onOpen=()=>actions.workPanel('plugin',turnId)
      const fallback=<ConversationExtension view={view} onOpen={onOpen}/>
      return <ConversationExtensionBoundary key={view.id} view={view}>
       {view.kind==='notice'?fallback:props.renderSlot('team.conversation.extension',{view,onOpen},{entryKey:view.id})??fallback}
      </ConversationExtensionBoundary>
     }}
    />}
   />

  </div></div>
  <div className={css.taskInput}><Composer {...props} followupId={id}/><p className={css.taskFooter} data-testid="task-demo-footer">{t('demoFooter')}</p></div>
  <ConversationFilesDialog {...props} open={filesOpen} onClose={()=>setFilesOpen(false)} data={data} id={id} conversation={conversation}/>

 </div>
}
