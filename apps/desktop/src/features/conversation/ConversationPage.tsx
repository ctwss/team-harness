import { Button } from '@deepseek-ai/dsh-client-ui-primitives'
import type { PropsRenderSlots } from '@deepseek-ai/dsh-client-ui-slots'
import { useEffect,useRef,useSyncExternalStore } from 'react'
import type {ContextReference} from '../../../../../packages/demo/conversation/context'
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

export function ConversationPage({task,data,id,...props}:UIProps&PropsRenderSlots<'team.conversation.extension'>&{id:string;task?:Task;data:Snapshot}){
 const {actions,t,go}=props
 useSyncExternalStore(props.panels.subscribe,props.panels.getSnapshot)
 const info=conversationInfo(data,id),bot=data.bots.find(b=>b.id===info?.coordinatorId)
 const conversation=presentConversation(data,id,props.panels)
 const addReference=(reference:ContextReference,prompt?:string)=>{try{actions.reference(reference,conversation.key,prompt);actions.context(false);requestAnimationFrame(()=>document.querySelector<HTMLElement>('[data-primary-editor=true]')?.focus())}catch(error){props.notify(error instanceof Error?error.message:String(error))}}
 const view=props.useStore(s=>s)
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
 const forkFrom=(taskId:string,response:string)=>{
  const index=conversation.turns.findIndex(turn=>turn.task.id===taskId)
  const turns=conversation.turns.slice(0,index<0?conversation.turns.length:index+1).map(turn=>({task:turn.task,response:turn.task.id===taskId?response:turn.response}))
  const cutoff=conversation.turns[index+1]?.task.started??Infinity
  actions.forkHistory(turns,conversation.timeline.filter(item=>item.kind==='message'&&item.created<cutoff).map(item=>item.id))
  props.notify(t('forkReady'))
  go({page:'overview'})
  requestAnimationFrame(()=>document.querySelector<HTMLElement>('[data-primary-editor=true]')?.focus())
 }
 return <div className={css.taskPage} aria-label={info?.title}>
  <span id={'turn-navigation-entry-'+conversation.key}/>
  <div className={css.taskScroll} data-chat-scroll><div className={css.conversationPage} data-testid="conversation-page">
   <details className={css.demoBoundary} data-testid="demo-boundary"><summary>{t('demoLabel')}</summary><p>{t('deliveryBoundary')}</p></details>
   {task?.pausedAt!==undefined&&<div className={css.controlWait} role="status">{t('waitingControl')} <Button onClick={()=>go({page:'machines',id:task?.machineId})}>{t('machineWorkspace')}</Button></div>}
   <ChatTranscript
    key={conversation.key}
    turns={conversation.turns}
    timeline={conversation.timeline}
    scope={conversation.key}
    dark={data.theme==='dark'}
    notify={props.notify}
    onQuote={addReference}
    onBranch={id=>go({page:'task',id})}
    onReference={reference=>props.openReference(reference,task?.id)}
    onFollowup={prompt=>{try{actions.draft(appendComposerPrompt(composerFor(view.composers,conversation.key).draft,prompt),conversation.key)}catch(error){props.notify(error instanceof Error?error.message:String(error));return}requestAnimationFrame(()=>document.querySelector<HTMLElement>('[data-testid=task-composer-editor] [data-primary-editor=true]')?.focus())}}
    onContinue={()=>{try{actions.draft(appendComposerPrompt(composerFor(view.composers,conversation.key).draft,t('turnContinuePrompt')),conversation.key)}catch(error){props.notify(error instanceof Error?error.message:String(error));return}requestAnimationFrame(()=>document.querySelector<HTMLElement>('[data-testid=task-composer-editor] [data-primary-editor=true]')?.focus())}}
    onTool={(taskId,itemId)=>actions.tool({taskId,itemId,attempt:data.tasks.find(task=>task.id===taskId)?.attempt})}
    onDetails={taskId=>actions.workPanel('details',taskId)}
    onFork={forkFrom}
    onReact={(taskId,reaction)=>void props.reactTask(taskId,reaction)}
    onStartAgent={startAgentFrom}
    onEdit={source=>{
     try{actions.reuseHistory(source,conversation.key)}catch(error){props.notify(error instanceof Error?error.message:String(error));return}
     props.notify(t('historyAdded'))
     document.querySelector<HTMLElement>('[data-testid=task-composer-editor] [data-primary-editor=true]')?.focus()
    }}
    renderContent={(item,turnId)=><ConversationContentView
     item={item}
     onAnswer={(questionId,selected,note)=>props.answerQuestion(turnId,questionId,selected,note)}
     onPlan={()=>actions.workPanel('plan',task?.id)}
     onRetry={id=>void props.retry(id)}
     onIntent={intent=>{if(intent.kind==='view')props.openReference(intent.reference,task?.id);else if(intent.kind==='reference')addReference(intent.reference,intent.prompt);else if(task)void props.submitIntent(task.id,intent)}}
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
  <div className={css.taskInput}><Composer {...props} followupId={id}/></div>

 </div>
}
