import {useEffect,useRef,useState} from 'react'
import {observeDetailsMenu} from '../../../../../packages/demo/browser/details-menu'
import {invitationText,type SessionEvent as Event,type SessionEventCommand} from '../../../../../packages/demo/conversation/session-events'
import type {WorkCardHandler} from '../../../../../packages/demo/conversation/work-card-action'
import {text as t} from '../../../../../packages/demo/i18n'
import {Icon} from '../../ui/Icon'

export function SessionEvent({event,onAction}:{event:Event;onAction?:WorkCardHandler}){
 const [busy,setBusy]=useState(false),menu=useRef<HTMLDetailsElement>(null),root=useRef<HTMLElement>(null)
 const active=(event.type==='mcp-authorization'||event.type==='schedule-mode-notice')&&!!onAction&&event.owner&&!event.readOnly
 const menuActive=event.type==='schedule-mode-notice'&&event.status==='pending'&&active
 useEffect(()=>menuActive&&menu.current?observeDetailsMenu(menu.current):undefined,[menuActive])
 async function decide(command:SessionEventCommand){if(!onAction||busy)return;setBusy(true);try{if(await onAction(event.id,{kind:'session-event',childId:event.id,command}))requestAnimationFrame(()=>root.current?.focus({preventScroll:true}))}finally{setBusy(false)}}
 if(event.type==='collaboration-invite')return <p className="th-session-invite" data-session-id={event.id}>{invitationText(event)}</p>
 if(event.type==='addon-notice')return <p className="th-addon-notice" data-session-id={event.id}><strong>{event.addonName}</strong> {event.message}</p>
 return <section ref={root} tabIndex={-1} className="th-session-control" data-session-id={event.id} data-session-type={event.type}><Icon name={event.type==='mcp-authorization'?'cable':'tasks'} size={20}/><div className="th-session-copy">{event.type==='mcp-authorization'?<><strong>{event.connectorName}</strong><small>{t(event.status==='completed'?'sessionAuthComplete':event.status==='failed'?'sessionAuthFailed':event.simulated?'sessionAuthSimulated':'sessionAuthRequired')}</small></>:<><strong>{t('sessionScheduleHint')}</strong>{event.status==='selected'&&<small>{t(event.mode==='auto'?'sessionModeAuto':'sessionModeConfirm')}</small>}</>}<small>{t('sessionControlMock')}</small></div>
  {event.type==='mcp-authorization'&&event.status==='required'&&!event.simulated&&active&&<button type="button" data-session-login disabled={busy} onClick={()=>void decide({kind:'mcp-login'})}>{t('sessionLoginMock')}</button>}
  {event.type==='schedule-mode-notice'&&event.status==='pending'&&active&&<div className="th-video-actions"><button type="button" data-session-auto disabled={busy} onClick={()=>void decide({kind:'schedule-mode',mode:'auto'})}>{t('sessionModeAuto')}</button><details ref={menu}><summary data-session-more aria-label={t('sessionModeMore')}><Icon name="down" size={15}/></summary><div role="menu"><button type="button" role="menuitem" data-session-confirm disabled={busy} onClick={()=>void decide({kind:'schedule-mode',mode:'confirm'})}>{t('sessionModeConfirm')}</button></div></details></div>}
 </section>
}
