import {useEffect,useRef,useState,useId} from 'react'
import {Button} from '@deepseek-ai/dsh-client-ui-primitives'
import {referenceBadge,referenceLabel,type ContextReference} from '../../../../../packages/demo/conversation/context'
import {text as t} from '../../../../../packages/demo/i18n'
import {Icon} from '../../ui/Icon'
import css from './ReferenceList.module.css'
import {observeReferenceHover} from '../../../../../packages/demo/browser/reference-hover'
import '../../../../../packages/demo/visual/reference-hover.css'
export function ReferenceList({references,onOpen,onRemove,onChange,presentation='material'}:{references:readonly ContextReference[];presentation?:'material'|'message';onOpen?:(reference:ContextReference)=>void;onRemove?:(id:string)=>void;onChange?:(references:ContextReference[])=>void}){
 const [expanded,setExpanded]=useState(''),[all,setAll]=useState(false),prefix=useId(),root=useRef<HTMLUListElement>(null)
 useEffect(()=>presentation==='message'&&root.current?observeReferenceHover(root.current):undefined,[presentation,references.length])
 const collapsed=!onChange&&!onRemove&&!all&&references.length>2
 const visible=collapsed?references.slice(0,2):references
 if(!references.length)return null
 return <ul ref={root} data-presentation={presentation} data-pending-changes={!!onChange} className={css.references} aria-label={t('referenceContext')} data-testid="context-references">{onChange&&references.some(ref=>ref.request!==undefined)&&<li className={css.pendingHeading}>{t('pendingChanges')} · {references.filter(ref=>ref.request!==undefined).length}</li>}{visible.map((reference,index)=>{
  const open=expanded===reference.id,detailsId=prefix+'-'+index
  const label=referenceLabel(reference)
  return <li key={reference.id} data-reference-id={reference.id} data-expanded={open||undefined}>
   <div className={css.referenceRow} data-reference-hover-anchor={presentation==='message'&&onOpen?true:undefined} data-hover-title={presentation==='message'?reference.title:undefined} data-hover-summary={presentation==='message'?reference.summary:undefined}>
    {onOpen?<Button className={css.reference} data-reference-open aria-label={label} title={presentation==='message'?'':reference.summary} onClick={()=>onOpen(reference)}><Icon name="tasks" size={14}/><span className={css.referenceLabel}>{presentation==='message'?<><span className={css.referenceName}>{reference.title}</span><small>{referenceBadge(reference)}</small></>:label}</span></Button>:<span className={css.reference}>{label}</span>}
    {onOpen&&<Button className={css.referenceToggle} aria-label={t('referenceSummary')+' · '+referenceLabel(reference)} aria-expanded={open} aria-controls={detailsId} onClick={()=>setExpanded(open?'':reference.id)}><Icon name={open?'down':'chevron'} size={14}/></Button>}
    {onRemove&&<Button className={css.referenceRemove} aria-label={t('referenceRemove')+' · '+referenceLabel(reference)} onClick={()=>onRemove(reference.id)}><Icon name="close" size={14}/></Button>}
   </div>
   {reference.request!==undefined&&<div className={css.changeRequest}><small>{t(onChange?'pendingChanges':'changeRequest')}</small>{onChange?<textarea aria-label={t('changeRequest')+' · '+referenceLabel(reference)} placeholder={t('changeRequest')} maxLength={1000} rows={2} value={reference.request} onChange={e=>onChange(references.map(ref=>ref.id===reference.id?{...ref,request:e.target.value}:ref))}/>:<p>{reference.request}</p>}</div>}
   {onChange&&reference.kind!=='message'&&reference.request===undefined&&<Button onClick={()=>onChange(references.map(ref=>ref.id===reference.id?{...ref,request:''}:ref))}>{t('requestChange')}</Button>}
   {(open||!onOpen)&&<div id={detailsId} className={css.referenceSummary} data-testid="reference-summary">{presentation==='message'&&<small>{label}</small>}<p>{reference.summary}</p>{onOpen&&<Button onClick={()=>onOpen(reference)}>{t('referenceSource')}<Icon name="external" size={13}/></Button>}</div>}
  </li>
 })}{!onChange&&!onRemove&&references.length>2&&<li className={css.more}><Button aria-label={t(all?'lessReferences':'moreReferences')+' · '+(references.length-2)} aria-expanded={all} onClick={()=>setAll(!all)}>{presentation==='message'?(all?t('lessReferences'):'+'+(references.length-2)):t(all?'lessReferences':'moreReferences')+' · '+(references.length-2)}</Button></li>}</ul>
}
