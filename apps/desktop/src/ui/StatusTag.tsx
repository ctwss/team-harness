import type {Task} from '../../../../packages/demo/model'
import {text} from '../../../../packages/demo/i18n'
import css from './Workspace.module.css'

export function StatusTag({status}:{status:Task['status']|'ready'|'offline'|'preparing'}){return <span className={css.status} data-status={status}><i/>{text(status)}</span>}
