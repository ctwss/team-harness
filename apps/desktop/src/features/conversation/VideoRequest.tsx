import {useEffect,useRef,useState} from 'react'
import {observeDetailsMenu} from '../../../../../packages/demo/browser/details-menu'
import type {VideoRequestCommand,VideoRequestEvent} from '../../../../../packages/demo/conversation/video-approval'
import type {WorkCardHandler} from '../../../../../packages/demo/conversation/work-card-action'
import {text as t} from '../../../../../packages/demo/i18n'
import {Icon} from '../../ui/Icon'

export function VideoRequest({event,onAction}:{event:VideoRequestEvent;onAction?:WorkCardHandler}){
 const [busy,setBusy]=useState(false),menu=useRef<HTMLDetailsElement>(null)
 const active=!!onAction&&!event.readOnly&&event.decision===undefined
 useEffect(()=>menu.current?observeDetailsMenu(menu.current):undefined,[active])
 async function decide(command:VideoRequestCommand){if(!active||busy)return;setBusy(true);try{if(await onAction!(event.id,{kind:'video-request',childId:event.id,command}))requestAnimationFrame(()=>document.querySelector<HTMLElement>('[data-primary-editor=true]')?.focus({preventScroll:true}))}finally{setBusy(false)}}
 return <section className="th-video-request" data-testid="video-request" data-video-id={event.id}><div><Icon name="sparkles" size={20}/><p>{event.description}</p></div>
  {active&&<div className="th-video-actions">{event.type==='video-offer'?event.offers.map(offer=><button type="button" key={offer.choice} data-video-choice={offer.choice} disabled={busy} onClick={()=>void decide({kind:'choose',choice:offer.choice})}>{offer.label}</button>):<><button type="button" data-video-reject disabled={busy} onClick={()=>void decide({kind:'decide',decision:'reject'})}>{t('videoReject')}</button><button type="button" data-video-accept disabled={busy} onClick={()=>void decide({kind:'decide',decision:'accept'})}>{event.confirmLabel||t('videoAccept')}</button><details ref={menu}><summary data-video-more aria-label={t('videoMore')}><Icon name="down" size={15}/></summary><div role="menu"><button type="button" role="menuitem" data-video-auto disabled={busy} onClick={()=>void decide({kind:'decide',decision:'accept',autoApprove:true})}>{t('videoAuto')}</button></div></details></>}</div>}
  <small>{t('videoMock')}</small></section>
}
