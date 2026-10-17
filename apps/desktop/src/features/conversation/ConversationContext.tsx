import {useSyncExternalStore} from 'react'
import type {ConversationDraftAction} from '../../../../../packages/demo/conversation-panels'
import {contextTabs} from './context-tabs'
import {Button} from '@deepseek-ai/dsh-client-ui-primitives'
import {presentConversation} from '../../../../../packages/demo/conversation/presentation'
import {conversationArtifact,conversationKey} from '../../../../../packages/demo/conversation/queries'
import {conversationTask} from '../../../../../packages/demo/collaboration'
import type {UIProps} from '../../framework/ui-face'
import {Icon} from '../../ui/Icon'
import {WorkContent} from './ConversationPanel'
import css from '../../ui/Workspace.module.css'

/** A nonmodal content surface: switching context never discards the opened artifact. */
export function ConversationContext(props:UIProps){
 useSyncExternalStore(props.panels.subscribe,props.panels.getSnapshot)
 const data=props.useData(s=>s),route=props.useRoute(s=>s),view=props.useStore(s=>s)
 const task=conversationTask(data,route.id??'')
 const conversation=presentConversation(data,route.id??'',props.panels)
 const panelTask=data.tasks.find(item=>item.id===view.panelTaskId)??task
 const panels=panelTask?props.panels.resolve(panelTask,conversationArtifact(data,panelTask.id),conversation.key).filter(p=>p.surfaces.includes('panel')):[]
 const options=contextTabs(conversation.work,conversation.files,panels,props.t)
 const active=options.some(option=>option.id===view.workPanel)?view.workPanel:options[0].id
 const bot=data.bots.find(b=>b.id===task?.botId),machine=data.machines.find(m=>m.id===task?.machineId)
 const insert=(action:ConversationDraftAction)=>{try{props.actions.reference(action.intent.reference,conversationKey(data,route.id),action.intent.prompt);props.actions.context(false);requestAnimationFrame(()=>document.querySelector<HTMLTextAreaElement>('textarea')?.focus())}catch(error){props.notify(error instanceof Error?error.message:String(error))}}
 return <><header className={css.workspaceTabbar}><strong className={css.grow}>{props.t('chatContext')}</strong>{view.preview&&<Button onClick={()=>props.actions.context(false)}>{props.t('backToPreview')}</Button>}<Button aria-label={props.t('close')} onClick={()=>props.actions.context(false)}><Icon name="close" size={16}/></Button></header>
 <div className={css.previewTabs} role="tablist" aria-label={props.t('chatContext')}>{options.map(option=><button key={option.id} role="tab" aria-selected={active===option.id} onClick={()=>props.actions.workPanel(option.id as 'plan'|'files'|'plugin'|'details')}>{option.label}</button>)}</div>
 {active==='details'?<section className={css.previewContent}><div className={css.workPanel}><h2>{props.t('contextDetails')}</h2><p>{props.t('chatMockDisclosure')}</p><p>{task?.id}</p><p>{bot?.name} · {machine?.name} · {machine?.path}</p></div></section>:<WorkContent panel={active as 'plan'|'files'|'plugin'} work={conversation.work} files={conversation.files} panels={panels} t={props.t} onGoalStatus={()=>{const work=conversation.work;if(work?.goal)void props.goalStatus(work.rootTaskId,work.goal.status==='paused'?'active':'paused')}} onInsert={insert}/>}
 </>
}
