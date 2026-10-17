import { useId, useState } from 'react'
import type { Machine } from '../../../../../packages/demo/model'
import {activityEventLabel,type TaskActivityView} from '../../../../../packages/demo/conversation/presentation'
import { text as t } from '../../../../../packages/demo/i18n'
import { Icon } from '../../ui/Icon'
import { Thinking } from './Thinking'
import css from './TaskActivity.module.css'

export function TaskActivity({activity,machine,provider,dark}:{activity:TaskActivityView;machine?:Machine;provider?:string;dark:boolean}) {
  const [choice, setChoice] = useState<boolean | null>(null)
  const panelId = useId()
  const open = choice ?? activity.defaultExpanded
  return <div className={css.process} data-testid="turn-activity" data-state={activity.paused?'paused':activity.generating?'running':activity.summary==='chatSettled'?'settled':'attention'}>
    <div className={css.summary}>
      <button type="button" data-chat-disclosure aria-label={t('chatExecutionDetails')} aria-controls={panelId} aria-expanded={open} onClick={() => setChoice(!open)}>
        <Icon name={open ? 'down' : 'chevron'} size={14}/><span>{t(activity.summary)}</span>
      </button>
      {activity.generating && <Thinking dark={dark}/>}
    </div>
    {open && <div id={panelId} className={css.details}>
      <ol>{activity.events.map(event => <li key={event.status + ':' + event.at}>{t(activityEventLabel(event.status))}</li>)}</ol>
      <div className={css.environment}>
        <span>{t('executionBinding')} · {provider} @ {machine?.host}</span>
        <span>{machine?.path}</span>
      </div>
    </div>}
  </div>
}
