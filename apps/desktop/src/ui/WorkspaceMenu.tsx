import {useState} from 'react'
import {Menu} from '@deepseek-ai/dsh-client-ui-primitives'
import {text as t} from '../../../../packages/demo/i18n'
import {Icon} from './Icon'
import css from './WorkspaceMenu.module.css'

/** The current demo has one workspace; identity stays readable, settings stay actionable. */
export function WorkspaceMenu({onSettings}:{onSettings:()=>void}){
 const [open,setOpen]=useState(false)
 return <Menu open={open} onClose={()=>setOpen(false)} portal autoFocus side="bottom" className={css.anchor} listClassName={css.menu} anchor={<button type="button" className={css.trigger} aria-label={t('workspace')} aria-haspopup="menu" aria-expanded={open} onClick={()=>setOpen(value=>!value)}><Icon name="folder" size={16}/><span>{t('workspaceName')}</span><Icon name="down" size={12}/></button>}>
  <div className={css.identity} data-workspace-current><span className={css.avatar}><Icon name="team" size={18}/></span><span><strong>{t('workspaceName')}</strong><small>{t('currentWorkspace')}</small></span><Icon name="check" size={16}/></div>
  <div className={css.separator} role="separator"/>
  <button type="button" role="menuitem" className={css.action} onClick={()=>{setOpen(false);onSettings()}}><Icon name="settings" size={16}/><span>{t('spaceInfo')}</span></button>
 </Menu>
}
