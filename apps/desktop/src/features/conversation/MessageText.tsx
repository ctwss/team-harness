import {useState} from 'react'
import {text as t} from '../../../../../packages/demo/i18n'
import css from './Chat.module.css'
export function MessageText({text}:{text:string}){
 const [expanded,setExpanded]=useState(false),long=text.length>600||text.split('\n').length>12
 return <div className={css.prompt}><p data-collapsed={long&&!expanded}>{text}</p>{long&&<button aria-expanded={expanded} onClick={()=>setExpanded(!expanded)}>{t(expanded?'collapseMessage':'expandMessage')}</button>}</div>
}
