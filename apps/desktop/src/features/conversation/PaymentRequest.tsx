import {useRef,useState} from 'react'
import {paymentAmount,type PaymentRequestEvent} from '../../../../../packages/demo/conversation/payment-request'
import type {WorkCardHandler} from '../../../../../packages/demo/conversation/work-card-action'
import {text as t} from '../../../../../packages/demo/i18n'
import {Icon} from '../../ui/Icon'

export function PaymentRequest({event,onAction}:{event:PaymentRequestEvent;onAction?:WorkCardHandler}){
 const [busy,setBusy]=useState(false),root=useRef<HTMLElement>(null),details=event.details,first=details?.items[0],remaining=Math.max(0,(details?.items.length??0)-1),active=event.status==='pending'&&!event.readOnly&&!!onAction
 const state={approved:'paymentApproved',denied:'paymentDenied',expired:'paymentExpired',cancelled:'paymentCancelled'} as const
 async function decide(decision:'approve'|'deny'){if(!active||busy)return;setBusy(true);try{if(await onAction!(event.id,{kind:'payment',childId:event.id,command:{kind:'decide',decision}}))requestAnimationFrame(()=>root.current?.focus({preventScroll:true}))}finally{setBusy(false)}}
 return <section ref={root} tabIndex={-1} className={'th-payment-request'+(!details?' th-payment-compact':'')} data-testid="payment-request" data-payment-id={event.id} data-payment-status={event.status}>
  {!details?<header><Icon name="artifacts" size={20}/><strong>{t('paymentRequest')} · {event.merchant}</strong>{active&&<button type="button" data-payment-decision="approve" disabled={busy} onClick={()=>void decide('approve')}>{t('paymentAuthorize')}</button>}</header>:<><div className="th-payment-order"><h3>{t('paymentMerchant').replace('{merchant}',event.merchant)}</h3>{first&&<p>{first.quantity!==1?first.quantity+' × ':''}{first.name}{remaining>0?' · '+t('paymentMore').replace('{count}',String(remaining)):''}</p>}</div><div className="th-payment-details"><div><span>{t('paymentTotal')}</span><strong>{paymentAmount(details)}</strong></div><div><Icon name="artifacts" size={20}/><span>{t('paymentMethod')} · {details.paymentMethod||t('paymentNoDetails')}</span></div></div></>}
  <small>{t('paymentMock')}</small>{event.status==='pending'?(details&&active&&<footer><button type="button" data-payment-decision="deny" disabled={busy} onClick={()=>void decide('deny')}>{t('paymentDeny')}</button><button type="button" data-payment-decision="approve" disabled={busy} onClick={()=>void decide('approve')}>{t('paymentApprove')}</button></footer>):<footer role="status"><Icon name={event.status==='approved'?'check':'info'} size={16}/>{t(state[event.status])}</footer>}
 </section>
}
