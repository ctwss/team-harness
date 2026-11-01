import {useRef,useState} from 'react'
import type {ClientAuthorizationEvent} from '../../../../../packages/demo/conversation/client-authorization'
import type {WorkCardHandler} from '../../../../../packages/demo/conversation/work-card-action'
import {text as t} from '../../../../../packages/demo/i18n'
import {Icon} from '../../ui/Icon'

export function ClientAuthorization({event,actionable,onAction}:{event:ClientAuthorizationEvent;actionable:boolean;onAction?:WorkCardHandler}){
 const [busy,setBusy]=useState(false),root=useRef<HTMLElement>(null),active=actionable&&!!onAction
 const hint=event.status==='other-device'?t('clientAuthOther').replace('{source}',event.sourceDevice||t('clientAuthUnknownDevice')).replace('{device}',event.targetDevice):event.status==='required'?t('clientAuthRequired').replace('{device}',event.targetDevice):t(event.status==='authorized'?'clientAuthAuthorized':'clientAuthUnavailable')
 async function decide(){if(!active||busy)return;setBusy(true);try{if(await onAction!(event.id,{kind:'client-auth',childId:event.id,command:{kind:'decide',decision:event.status==='required'?'authorize':'retry'}}))requestAnimationFrame(()=>root.current?.focus({preventScroll:true}))}finally{setBusy(false)}}
 return <section ref={root} tabIndex={-1} className="th-client-auth" data-testid="client-authorization" data-client-auth-id={event.id} data-client-auth-status={event.status}><header><Icon name="info" size={18}/><strong>{t('clientAuthTitle')}</strong></header><p>{event.message}</p><p>{event.decision?t('clientAuthRecorded'):hint}</p>{active&&<button type="button" data-client-auth-action disabled={busy} onClick={()=>void decide()}>{t(event.status==='required'?'clientAuthAuthorize':'clientAuthRetry')}</button>}<small>{t('clientAuthMock')}</small></section>
}
