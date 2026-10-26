import {useState} from 'react'
import {Button} from '@deepseek-ai/dsh-client-ui-primitives'
import {Menu} from '../../framework/Menu'
import {text as t} from '../../../../../packages/demo/i18n'
import {Icon} from '../../ui/Icon'
import css from './Chat.module.css'

export function MessageActions({reaction,onReact,onFork,onStartAgent}:{reaction?:'up'|'down';onReact:(reaction:'up'|'down')=>void;onFork?:()=>void;onStartAgent?:()=>void}){
 const [open,setOpen]=useState(false)
 const items=[{id:'up',label:t('helpful'),icon:<Icon name="thumbUp" size={15}/>},{id:'down',label:t('notHelpful'),icon:<Icon name="thumbDown" size={15}/>},...(onFork?[{id:'fork',label:t('continueInNewTask'),icon:<Icon name="squarePlus" size={15}/>}]:[]),...(onStartAgent?[{id:'agent',label:t('startAgentAction'),icon:<Icon name="sparkles" size={15}/>}]:[])]
 function choose(id:string){setOpen(false);if(id==='up'||id==='down')onReact(id);else if(id==='fork')onFork?.();else if(id==='agent')onStartAgent?.()}
 return <Menu open={open} onClose={()=>setOpen(false)} portal autoFocus side="bottom" align="start" items={items} selectedId={reaction} onSelect={choose} listClassName={css.actionMenu} anchor={<Button className={css.iconButton} aria-label={t('messageMore')} title={t('messageMore')} aria-haspopup="menu" aria-expanded={open} onClick={()=>setOpen(value=>!value)}><Icon name="more" size={16}/></Button>}/>
}
