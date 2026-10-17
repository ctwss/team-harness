import { Button } from '@deepseek-ai/dsh-client-ui-primitives'
import type { PropsRenderSlots } from '@deepseek-ai/dsh-client-ui-slots'
import { useSyncExternalStore } from 'react'
import type {ContextReference} from '../../../../../packages/demo/conversation/context'
import { conversationInfo } from '../../../../../packages/demo/collaboration'
import { presentConversation,taskStatusLabel } from '../../../../../packages/demo/conversation/presentation'
import { conversationArtifact } from '../../../../../packages/demo/conversation/queries'
import type { Snapshot,Task } from '../../../../../packages/demo/model'
import type { UIProps } from '../../framework/ui-face'
import { composerFor } from '../../framework/ui-face'
import { Icon } from '../../ui/Icon'
import { Select } from '../../ui/Select'
import { StatusTag } from '../../ui/StatusTag'
import css from '../../ui/Workspace.module.css'
import { ChatTranscript } from './Chat'
import { Composer } from './Composer'
import { ConversationExtension,ConversationExtensionBoundary } from './ConversationExtension'
import { contextTabs } from './context-tabs'
import { ConversationParticipants } from './ConversationParticipants'
import { ConversationContentView } from './ConversationContent'

export function ConversationPage({task,data,id,...props}:UIProps&PropsRenderSlots<'team.conversation.extension'>&{id:string;task?:Task;data:Snapshot}){
 const {actions,t,go}=props
 useSyncExternalStore(props.panels.subscribe,props.panels.getSnapshot)
 const info=conversationInfo(data,id),bot=data.bots.find(b=>b.id===info?.coordinatorId)
 const conversation=presentConversation(data,id,props.panels)
 const addReference=(reference:ContextReference,prompt?:string)=>{try{actions.reference(reference,conversation.key,prompt);actions.context(false);requestAnimationFrame(()=>document.querySelector<HTMLTextAreaElement>('textarea')?.focus())}catch(error){props.notify(error instanceof Error?error.message:String(error))}}
 const work=conversation.work
 const view=props.useStore(s=>s)
 const panelTask=data.tasks.find(item=>item.id===view.panelTaskId)??task
 const panels=panelTask?props.panels.resolve(panelTask,conversationArtifact(data,panelTask.id),conversation.key).filter(p=>p.surfaces.includes('panel')):[]
 const options=contextTabs(work,conversation.files,panels,t)
 return <div className={css.taskPage}>
  <div className={css.taskHeader}>
   <Button className={css.headerIcon} aria-label={t('back')} title={t('back')} onClick={()=>go({page:'tasks'})}><Icon name="back" size={18}/></Button>
   <div className={css.grow}><h1 title={info?.title}>{info?.title}</h1><p>{bot?.name} · {t('coordinates')}</p></div>
   <ConversationParticipants data={data} scope={id} task={task} onMention={name=>{actions.draft('@'+name+' '+composerFor(view.composers,conversation.key).draft,conversation.key);requestAnimationFrame(()=>document.querySelector<HTMLTextAreaElement>('textarea')?.focus())}}/>
   <span id={'turn-navigation-entry-'+conversation.key}/>
   <Select label={t('workDetails')} placeholder={t('chatContext')} value={view.workPanel} options={options} onChange={key=>actions.workPanel(key as 'plan'|'files'|'plugin'|'details',task?.id)}/>
   {task&&(['queued','running','failed','cancelled'].includes(task.status)||task?.pausedAt!==undefined)&&<StatusTag status={task.status} label={taskStatusLabel(task)}/>}
  </div>
  <div className={css.taskScroll} data-chat-scroll><div className={css.conversationPage}>
   {task?.pausedAt!==undefined&&<div className={css.error}>{t('waitingControl')} <Button onClick={()=>go({page:'machines',id:task?.machineId})}>{t('machineWorkspace')}</Button></div>}
   <ChatTranscript
    key={conversation.key}
    turns={conversation.turns}
    timeline={conversation.timeline}
    scope={conversation.key}
    dark={data.theme==='dark'}
    notify={props.notify}
    onReference={reference=>props.openReference(reference,task?.id)}
    onEdit={prompt=>{
     actions.draft(prompt,conversation.key)
     document.querySelector<HTMLTextAreaElement>('textarea[aria-label="'+t('title')+'"]')?.focus()
    }}
    renderContent={(item,turnId)=><ConversationContentView
     item={item}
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
