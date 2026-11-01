import {useEffect,useRef,useState} from 'react'
import {creditBreakdownSummary,type ServiceNoticeCommand,type ServiceNoticeEvent} from '../../../../../packages/demo/conversation/service-notice'
import {observeDetailsMenu} from '../../../../../packages/demo/browser/details-menu'
import type {WorkCardHandler} from '../../../../../packages/demo/conversation/work-card-action'
import {text as t} from '../../../../../packages/demo/i18n'
import {Icon} from '../../ui/Icon'

export function ServiceNotice({event,actionable,onAction}:{event:ServiceNoticeEvent;actionable:boolean;onAction?:WorkCardHandler}){
 const [busy,setBusy]=useState(false),menu=useRef<HTMLDetailsElement>(null),root=useRef<HTMLElement>(null),active=actionable&&!!onAction
 useEffect(()=>menu.current?observeDetailsMenu(menu.current):undefined,[active,event.decision])
 async function decide(decision:ServiceNoticeCommand['decision']){if(!active||busy)return;setBusy(true);try{if(await onAction!(event.id,{kind:'service-notice',childId:event.id,command:{kind:'decide',decision}}))requestAnimationFrame(()=>{const target=event.kind==='credit-confirm'?root.current:document.querySelector<HTMLElement>('[data-primary-editor=true]');target?.focus({preventScroll:true})})}finally{setBusy(false)}}
 const summary=event.kind==='credit-confirm'?creditBreakdownSummary(event.breakdown):undefined
 const fields=summary?([['serviceDomains',summary.domains],['serviceMonths',summary.months],['serviceKeywords',summary.keywords],['serviceReferrals',summary.referrals],['servicePages',summary.pages],['serviceRegions',summary.regions]] as const):[]
 return <section ref={root} tabIndex={-1} className="th-service-notice" data-testid="service-notice" data-service-id={event.id} data-service-kind={event.kind}>
  <div className="th-service-heading"><Icon name={event.kind==='connector-expired'?'cable':'info'} size={18}/><span>{event.kind==='connector-expired'?t(event.connector.installed?'serviceConnectorExpired':'serviceConnectorMissing').replace('{name}',event.connector.name):t(event.kind==='credit-confirm'?'serviceCredit':'serviceOverrun').replace('{count}',String(event.totalCredit))}</span></div>
  {summary&&<p className="th-service-breakdown">{fields.filter(([label,value])=>label==='serviceDomains'||label==='serviceMonths'||value>0).map(([label,value])=>t(label).replace('{count}',String(value))).join(' · ')}</p>}
  {event.decision&&<p role="status">{t('serviceResolved')}</p>}
  {active&&<div className="th-service-actions">{event.kind==='connector-expired'?<button type="button" data-service-action="reauth" disabled={busy} onClick={()=>void decide('reauth')}>{t('serviceAuthenticate')}</button>:event.kind==='credit-overrun'?<><button type="button" data-service-action="alternative" disabled={busy} onClick={()=>void decide('alternative')}>{t('serviceAlternative')}</button><button type="button" data-service-action="continue" disabled={busy} onClick={()=>void decide('continue')}>{t('serviceContinue')}</button></>:<><button type="button" data-service-action="reject" disabled={busy} onClick={()=>void decide('reject')}>{t('serviceCancel')}</button><button type="button" data-service-action="continue" disabled={busy} onClick={()=>void decide('continue')}>{t('serviceContinue')}</button><details ref={menu} className="th-service-menu"><summary data-service-more aria-label={t('serviceMore')}><Icon name="down" size={15}/></summary><div role="menu"><button type="button" role="menuitem" data-service-action="always" disabled={busy} onClick={()=>{if(menu.current)menu.current.open=false;void decide('always')}}>{t('serviceAlways')}</button></div></details></>}</div>}
  <small className="th-service-mock">{t('serviceMock')}</small>
 </section>
}
