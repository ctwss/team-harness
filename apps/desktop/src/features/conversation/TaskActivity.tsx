import { useId, useState } from 'react'
import type { Machine } from '../../../../../packages/demo/model'
import {activityEventLabel,type TaskActivityView} from '../../../../../packages/demo/conversation/presentation'
import { text as t } from '../../../../../packages/demo/i18n'
import { Icon } from '../../ui/Icon'
import type {presentChatTurn} from '../../../../../packages/demo/conversation/presentation'
import { Thinking } from './Thinking'
import css from './TaskActivity.module.css'

export function TaskActivity({contributions=[],dependencies=[],onNavigate,activity,machine,provider,dark,collaboration=[],collaborationStatus}:{contributions?:ReturnType<typeof presentChatTurn>['contributions'];dependencies?:ReturnType<typeof presentChatTurn>['dependencies'];onNavigate?:(id:string)=>void;activity:TaskActivityView;machine?:Machine;provider?:string;dark:boolean;collaboration?:ReturnType<typeof presentChatTurn>['collaboration'];collaborationStatus?:ReturnType<typeof presentChatTurn>['collaborationStatus']}) {
  const [choice, setChoice] = useState<boolean | null>(null)
  const panelId = useId()
  const open = choice ?? activity.defaultExpanded
  return <div className={css.process} data-testid="turn-activity" data-state={activity.paused?'paused':activity.generating?'running':activity.summary==='chatSettled'?'settled':'attention'}>
    <div className={css.summary}>
      <button type="button" data-chat-disclosure aria-label={t('chatExecutionDetails')} aria-controls={panelId} aria-expanded={open} onClick={() => setChoice(!open)}>
        <Icon name={open ? 'down' : 'chevron'} size={14}/><span>{activity.label}</span>{!activity.generating&&<small>{t('chatCompletedShort')}</small>}
      </button>
      {activity.generating && <Thinking dark={dark}/>}
    </div>
    {open && <div id={panelId} className={css.details}>
      {collaboration.length>0&&<section data-testid="collaboration-activity"><strong>{t('collaboration')} · {collaborationStatus&&t(collaborationStatus)}</strong>{collaboration.map(item=><p key={item.botId}>{item.bot?.name??item.botId} · {item.assignment}</p>)}</section>}
      {contributions.length>0&&<section className={css.dependencies} data-testid="collaboration-results"><strong>{t('collaborationResult')}</strong>{contributions.map(item=><button key={item.id} onClick={()=>onNavigate?.(item.id)}><span>{item.owner} · {item.title}</span><small>{t(item.status)}</small></button>)}</section>}
      {dependencies.length>0&&<section className={css.dependencies} data-testid="task-dependencies"><strong>{t('projectDependencies')}</strong>{dependencies.map(dependency=><button key={dependency.id} onClick={()=>onNavigate?.(dependency.id)}><span>{dependency.title}</span><small>{dependency.owner} · {t(dependency.status)}</small></button>)}</section>}
      <ol>{activity.events.map(event => <li key={event.status + ':' + event.at} data-status={event.status}><Icon name={event.status==='succeeded'?'check':'chevron'} size={14}/><span>{t(activityEventLabel(event.status))}</span><small>{t(event.status==='succeeded'?'chatCompletedShort':event.status)}</small></li>)}</ol>
      <div className={css.environment}>
        <span>{t('executionBinding')} · {provider} @ {machine?.host}</span>
        <span>{machine?.path}</span>
      </div>
    </div>}
  </div>
}
