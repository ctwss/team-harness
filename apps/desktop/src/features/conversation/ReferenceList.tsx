import {useState,useId} from 'react'
import {Button} from '@deepseek-ai/dsh-client-ui-primitives'
import {referenceLabel,type ContextReference} from '../../../../../packages/demo/conversation/context'
import {text as t} from '../../../../../packages/demo/i18n'
import {Icon} from '../../ui/Icon'
import css from './Composer.module.css'
export function ReferenceList({references,onOpen,onRemove}:{references:readonly ContextReference[];onOpen?:(reference:ContextReference)=>void;onRemove?:(id:string)=>void}){
 const [expanded,setExpanded]=useState(''),prefix=useId()
 if(!references.length)return null
 return <ul className={css.references} aria-label={t('referenceContext')} data-testid="context-references">{references.map((reference,index)=>{
  const open=expanded===reference.id,detailsId=prefix+'-'+index
  return <li key={reference.id}>
   <div className={css.referenceRow}>
    {onOpen?<Button className={css.reference} title={reference.summary} onClick={()=>onOpen(reference)}><Icon name="tasks" size={14}/><span>{referenceLabel(reference)}</span></Button>:<span className={css.reference}>{referenceLabel(reference)}</span>}
    {onOpen&&<Button className={css.referenceToggle} aria-label={t('referenceSummary')+' · '+referenceLabel(reference)} aria-expanded={open} aria-controls={detailsId} onClick={()=>setExpanded(open?'':reference.id)}><Icon name={open?'down':'chevron'} size={14}/></Button>}
    {onRemove&&<Button className={css.referenceRemove} aria-label={t('referenceRemove')+' · '+referenceLabel(reference)} onClick={()=>onRemove(reference.id)}><Icon name="close" size={14}/></Button>}
   </div>
   {(open||!onOpen)&&<div id={detailsId} className={css.referenceSummary} data-testid="reference-summary"><p>{reference.summary}</p>{onOpen&&<Button onClick={()=>onOpen(reference)}>{t('referenceSource')}<Icon name="external" size={13}/></Button>}</div>}
  </li>
 })}</ul>
}
