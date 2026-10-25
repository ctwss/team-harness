import {useState} from 'react'
import {Button,Menu} from '@deepseek-ai/dsh-client-ui-primitives'
import {text as t} from '../../../../../packages/demo/i18n'
import {Icon} from '../../ui/Icon'
import css from './Chat.module.css'

export function MessageActions({reaction,onReact,onFork,onStartAgent}:{reaction?:'up'|'down';onReact:(reaction:'up'|'down')=>void;onFork?:()=>void;onStartAgent?:()=>void}){
 const [open,setOpen]=useState(false)
 const choose=(action:()=>void)=>{setOpen(false);action()}
 return <Menu open={open} onClose={()=>setOpen(false)} portal autoFocus side="bottom" align="start" listClassName={css.actionMenu} anchor={<Button className={css.iconButton} aria-label={t('messageMore')} title={t('messageMore')} aria-haspopup="menu" aria-expanded={open} onClick={()=>setOpen(value=>!value)}><Icon name="more" size={16}/></Button>}>
  <button type="button" role="menuitem" aria-label={t('helpful')} data-active={reaction==='up'} onClick={()=>choose(()=>onReact('up'))}><Icon name="thumbUp" size={15}/>{t('helpful')}{reaction==='up'&&<Icon name="check" size={14}/>}</button>
  <button type="button" role="menuitem" aria-label={t('notHelpful')} data-active={reaction==='down'} onClick={()=>choose(()=>onReact('down'))}><Icon name="thumbDown" size={15}/>{t('notHelpful')}{reaction==='down'&&<Icon name="check" size={14}/>}</button>
  {onFork&&<button type="button" role="menuitem" aria-label={t('continueInNewTask')} onClick={()=>choose(onFork)}><Icon name="squarePlus" size={15}/>{t('continueInNewTask')}</button>}
  {onStartAgent&&<button type="button" role="menuitem" aria-label={t('startAgentAction')} onClick={()=>choose(onStartAgent)}><Icon name="sparkles" size={15}/>{t('startAgentAction')}</button>}
 </Menu>
}
