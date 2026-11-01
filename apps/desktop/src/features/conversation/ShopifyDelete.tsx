import {useRef,useState} from 'react'
import {Modal} from '@deepseek-ai/dsh-client-ui-primitives'
import {cardEntries} from '../../../../../packages/demo/conversation/work-trace'
import type {ShopifyDeleteCommand,ShopifyDeleteEvent} from '../../../../../packages/demo/conversation/shopify-delete'
import type {WorkCardHandler} from '../../../../../packages/demo/conversation/work-card-action'
import {text as t} from '../../../../../packages/demo/i18n'
import {Icon} from '../../ui/Icon'

export function ShopifyDelete({event,onAction}:{event:ShopifyDeleteEvent;onAction?:WorkCardHandler}){
 const [expanded,setExpanded]=useState(false),[dialog,setDialog]=useState(false),[busy,setBusy]=useState(false),root=useRef<HTMLElement>(null)
 const active=event.status==='pending'&&!event.readOnly&&!!onAction,variants=event.operation==='variants',more=event.details.length>3
 const labels={product:'storeDeleteProduct',variants:'storeDeleteVariants',discount:'storeDeleteDiscount',other:'storeDeleteOther'} as const
 async function decide(decision:ShopifyDeleteCommand['decision']){if(!active||busy)return;setBusy(true);try{if(await onAction!(event.id,{kind:'shopify-delete',childId:event.id,command:{kind:'decide',decision}})){setDialog(false);setExpanded(false);requestAnimationFrame(()=>root.current?.focus({preventScroll:true}))}}finally{setBusy(false)}}
 const details=cardEntries(active?event.details.slice(0,3):event.details)
 return <><section ref={root} tabIndex={-1} className="th-store-delete" data-testid="shopify-delete" data-store-id={event.id} data-store-status={event.status}><header><Icon name="artifacts" size={18}/><div><strong>{event.title}</strong>{event.account&&<small>{event.account}</small>}</div>{variants&&!active&&<button type="button" data-store-toggle aria-label={t(expanded?'childShowLess':'childShowMore')} aria-expanded={expanded} onClick={()=>setExpanded(!expanded)}><Icon name={expanded?'down':'chevron'} size={15}/></button>}</header>
  {variants&&(active||expanded)&&details.length>0&&<div className="th-store-details">{details.map(item=><p key={item.key}>{item.text}</p>)}{active&&more&&<p>…</p>}</div>}
  {event.status!=='pending'&&<p role="status">{t(event.status==='accepted'?'storeDeleteAccepted':'storeDeleteRejected')}</p>}
  {active&&<div className="th-store-actions">{variants&&more&&<button type="button" data-store-details onClick={()=>setDialog(true)}>{t('storeDeleteDetails')}</button>}<span/><button type="button" data-store-decision="reject" disabled={busy} onClick={()=>void decide('reject')}>{t('storeDeleteReject')}</button><button type="button" data-store-decision="accept" disabled={busy} onClick={()=>void decide('accept')}>{t(labels[event.operation])}</button></div>}
  <small className="th-store-mock">{t('storeDeleteMock')}</small></section>
  <Modal open={dialog} title={t('storeDeleteDetails')} onClose={()=>setDialog(false)} headless backdropBlur={false} className="th-store-dialog"><h2>{event.title}</h2><p>{t('storeDeleteMock')}</p><div>{cardEntries(event.details).map(item=><p key={item.key}>{item.text}</p>)}</div><footer><button type="button" onClick={()=>setDialog(false)}>{t('storeDeleteClose')}</button><button type="button" data-store-confirm disabled={busy} onClick={()=>void decide('accept')}>{t(labels[event.operation])}</button></footer></Modal></>
}
