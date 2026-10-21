import {useSyncExternalStore} from 'react'
import type {ConversationDraftAction} from '../../../../../packages/demo/conversation-panels'
import {contextTabs} from './context-tabs'
import {Button} from '@deepseek-ai/dsh-client-ui-primitives'
import {presentConversation} from '../../../../../packages/demo/conversation/presentation'
import {conversationFileOrigin,conversationArtifact,conversationKey} from '../../../../../packages/demo/conversation/queries'
import {conversationTask} from '../../../../../packages/demo/collaboration'
import type {UIProps} from '../../framework/ui-face'
import {addStoredAttachment,appendComposerPrompt} from '../../../../../packages/demo/browser/composers'
import {revealChatTurn} from '../../../../../packages/demo/web-ui'
import {composerFor} from '../../framework/ui-face'
import type {ChatAttachment} from '../../../../../packages/demo/attachments'
import {Icon} from '../../ui/Icon'
import {WorkContent} from './ConversationPanel'
import css from '../../ui/Workspace.module.css'

/** A nonmodal content surface: switching context never discards the opened artifact. */
export function ConversationContext(props:UIProps){
 useSyncExternalStore(props.panels.subscribe,props.panels.getSnapshot)
 const data=props.useData(s=>s),route=props.useRoute(s=>s),view=props.useStore(s=>s)
 const task=conversationTask(data,route.id??'')
 const conversation=presentConversation(data,route.id??'',props.panels)
 const panelTask=conversation.turns.find(item=>item.task.id===view.panelTaskId)?.task??task
 const panels=panelTask?props.panels.resolve(panelTask,conversationArtifact(data,panelTask.id),conversation.key).filter(p=>p.surfaces.includes('panel')):[]
 const options=contextTabs(conversation.work,conversation.files,panels,props.t)
 const active=options.some(option=>option.id===view.workPanel)?view.workPanel:options[0].id
 const bot=data.bots.find(b=>b.id===task?.botId),machine=data.machines.find(m=>m.id===task?.machineId)
 const insert=(action:ConversationDraftAction)=>{try{props.actions.reference(action.intent.reference,conversationKey(data,route.id),action.intent.prompt);props.actions.context(false);requestAnimationFrame(()=>document.querySelector<HTMLTextAreaElement>('textarea')?.focus())}catch(error){props.notify(error instanceof Error?error.message:String(error))}}
 function locateFile(file:ChatAttachment){
  const id=conversationFileOrigin(data,route.id??'',file.id)
  if(id){props.actions.context(false);requestAnimationFrame(()=>revealChatTurn(id))}
 }
 function handleUseFile(file:ChatAttachment){
  try{
   const next=addStoredAttachment(composerFor(view.composers,conversation.key),file)
   props.actions.attachments(next.attachments,conversation.key);props.actions.context(false);props.notify(props.t('attachmentAdded'))
   requestAnimationFrame(()=>document.querySelector<HTMLTextAreaElement>('textarea')?.focus())
  }catch(error){props.notify(error instanceof Error?error.message:String(error))}
 }
 return <><header className={css.workspaceTabbar}><strong className={css.grow}>{options.find(option=>option.id===active)?.label}</strong>{view.preview&&<Button onClick={()=>props.actions.context(false)}>{props.t('backToPreview')}</Button>}<Button aria-label={props.t('close')} onClick={()=>props.actions.context(false)}><Icon name="close" size={16}/></Button></header>

 {active==='details'?<section className={css.previewContent} data-resource-scroll={conversation.key+':details'}><div className={css.workPanel}><p>{props.t('chatMockDisclosure')}</p><p>{task?.id}</p><p>{bot?.name} · {machine?.name} · {machine?.host} · {machine?.path}</p></div></section>:<WorkContent panel={active as 'plan'|'files'|'plugin'} work={conversation.work} files={conversation.files} panels={panels} t={props.t} onGoalStatus={()=>{const work=conversation.work;if(work?.goal)void props.goalStatus(work.rootTaskId,work.goal.status==='paused'?'active':'paused')}} onToggleTodo={index=>{const work=conversation.work;if(work)void props.toggleTodo(work.rootTaskId,index)}} onUseTodo={index=>{const todo=conversation.work?.todos[index];if(!todo)return;try{props.actions.draft(appendComposerPrompt(composerFor(view.composers,conversation.key).draft,props.t('todoPrompt')+' '+todo.title),conversation.key);props.actions.context(false);props.notify(props.t('todoDrafted'));requestAnimationFrame(()=>document.querySelector<HTMLTextAreaElement>('textarea')?.focus())}catch(error){props.notify(error instanceof Error?error.message:String(error))}}} onFileOrigin={locateFile} onUseFile={handleUseFile} onInsert={insert}/>}
 </>
}
