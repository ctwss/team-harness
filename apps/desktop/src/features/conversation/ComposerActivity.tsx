import type {composerActivity} from '../../../../../packages/demo/composer'
import {text as t} from '../../../../../packages/demo/i18n'
import {Icon} from '../../ui/Icon'
import css from './ComposerActivity.module.css'

export function ComposerActivity({activity,onOpen}:{activity:ReturnType<typeof composerActivity>;onOpen:()=>void}){
 if(!activity)return null
 return <button type="button" className={css.band} data-testid="composer-activity" data-state={activity.state} data-task-id={activity.taskId} data-status-only={!activity.openable||undefined} disabled={!activity.openable} aria-label={activity.openable?activity.label+' · '+t(activity.machineId?'machineWorkspace':'processDetails'):activity.label} onClick={onOpen}>
  <span className={css.thumbnail} aria-hidden="true"><Icon name={activity.icon} size={20}/></span>
  <span className={css.indicator} aria-hidden="true">{activity.state==='completed'?<Icon name="check" size={15}/>:activity.state==='failed'||activity.state==='stopped'?<Icon name="info" size={15}/>:null}</span>
  <span className={css.label} role="status">{activity.label}</span>
  {activity.openable&&activity.state!=='completed'&&<><span className={css.detail} title={activity.detail??activity.title}>{activity.machineId?t('machineWorkspace'):activity.detail??activity.title}</span><Icon name="chevron" size={14}/></>}
 </button>
}
