import { useId, useState } from 'react'
import type { Snapshot, Task } from '../../../../packages/demo/model'
import { taskActivity,activityEventLabel } from '../../../../packages/demo/chat'
import { text as t } from '../../../../packages/demo/i18n'
import { Icon } from './Icon'
import { Thinking } from './Thinking'
import css from './TaskActivity.module.css'

export function TaskActivity({ task, data }: { task: Task; data: Snapshot }) {
  const [choice, setChoice] = useState<boolean | null>(null)
  const panelId = useId(), activity = taskActivity(task)
  const open = choice ?? activity.defaultExpanded
  const machine = data.machines.find(item => item.id === task.machineId)
  const runtime = data.runtimes.find(item => item.id === task.runtimeId)
  return <div className={css.process} data-testid="turn-activity" data-state={activity.paused ? 'paused' : task.status}>
    <div className={css.summary}>
      <button type="button" data-chat-disclosure aria-label={t('chatExecutionDetails')} aria-controls={panelId} aria-expanded={open} onClick={() => setChoice(!open)}>
        <Icon name={open ? 'down' : 'chevron'} size={14}/><span>{t(activity.summary)}</span>
      </button>
      {activity.generating && <Thinking dark={data.theme === 'dark'}/>} 
    </div>
    {open && <div id={panelId} className={css.details}>
      <ol>{activity.events.map(event => <li key={event.status + ':' + event.at}>{t(activityEventLabel(event.status))}</li>)}</ol>
      <div className={css.environment}>
        <span>{t('executionBinding')} · {runtime?.provider ?? data.bots.find(bot => bot.id === task.botId)?.provider} @ {machine?.host}</span>
        <span>{machine?.path}</span>
      </div>
    </div>}
  </div>
}
