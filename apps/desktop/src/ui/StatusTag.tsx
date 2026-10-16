import type {Task} from '../../../../packages/demo/model'
import {text,type Word} from '../../../../packages/demo/i18n'
import css from './Workspace.module.css'

export function StatusTag({status,label}:{status:Task['status']|'ready'|'offline'|'preparing';label?:Word}){return <span className={css.status} data-status={status}><i/>{text(label??status)}</span>}
