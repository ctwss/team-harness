import { Button,Modal } from '@deepseek-ai/dsh-client-ui-primitives'
import type { PropsRenderSlots } from '@deepseek-ai/dsh-client-ui-slots'
import { useSyncExternalStore } from 'react'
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
import { WorkContent } from './ConversationPanel'
import { ConversationParticipants } from './ConversationParticipants'
import { ConversationTail } from './ConversationTail'

export function ConversationPage({task,data,id,...props}:UIProps&PropsRenderSlots<'team.conversation.extension'>&{id:string;task?:Task;data:Snapshot}){
 const {actions,t,go}=props
 useSyncExternalStore(props.panels.subscribe,props.panels.getSnapshot)
 const info=conversationInfo(data,id),bot=data.bots.find(b=>b.id===info?.coordinatorId),machine=data.machines.find(m=>m.id===task?.machineId)
 const conversation=presentConversation(data,id,props.panels)
 const work=conversation.work
 const view=props.useStore(s=>s)
 const panelTask=data.tasks.find(item=>item.id===view.panelTaskId)??task
 const panels=panelTask?props.panels.resolve(panelTask,conversationArtifact(data,panelTask.id)).filter(p=>p.surfaces.includes('panel')):[]
 const options=[...(work?.plan||work?.goal?[{id:'plan',label:t('plan')}]:[]),...(conversation.files.length?[{id:'files',label:t('files')}]:[]),...(panels.length?[{id:'plugin',label:t('plugin')}]:[]),{id:'details',label:t('contextDetails')}]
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
    onEdit={prompt=>{
     actions.draft(prompt,conversation.key)
     document.querySelector<HTMLTextAreaElement>('textarea[aria-label="'+t('title')+'"]')?.focus()
    }}
    renderTail={(items,turnId)=><ConversationTail
     items={items}
     onPlan={()=>actions.workPanel('plan',task?.id)}
     onRetry={id=>void props.retry(id)}
     onOpen={value=>actions.selected(value.id,task?.id)}
     onDevelop={(_id,command)=>{if(task)void props.develop(task.id,command)}}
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
  <Modal closeLabel={t('close')} open={view.contextOpen} onClose={()=>actions.context(false)} title={t('chatContext')} className={css.contextDialog}>
   <div className={css.previewTabs} role="tablist" aria-label={t('chatContext')}>{options.map(option=><button key={option.id} role="tab" aria-selected={view.workPanel===option.id} onClick={()=>actions.workPanel(option.id as 'plan'|'files'|'plugin'|'details')}>{option.label}</button>)}</div>
   {view.workPanel==='details'?<section className={css.workPanel}><h2>{t('contextDetails')}</h2><p>{t('chatMockDisclosure')}</p><p>{task?.id}</p><p>{bot?.name} · {machine?.name} · {machine?.path}</p></section>:<WorkContent panel={view.workPanel} work={work} files={conversation.files} panels={panels} t={t} onGoalStatus={()=>{if(work?.goal)void props.goalStatus(work.rootTaskId,work.goal.status==='paused'?'active':'paused')}} onInsert={value=>{const draft=composerFor(view.composers,conversation.key).draft;actions.draft(draft.trim()?draft.trimEnd()+'\n\n'+value:value,conversation.key);actions.context(false);requestAnimationFrame(()=>document.querySelector<HTMLTextAreaElement>('textarea')?.focus())}}/>}
  </Modal>
 </div>
}
