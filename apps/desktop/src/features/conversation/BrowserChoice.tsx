import {useEffect,useRef,useState} from 'react'
import {observeDetailsMenu} from '../../../../../packages/demo/browser/details-menu'
import {browserChoiceCandidates,browserChoiceState,type BrowserChoiceCommand,type BrowserChoiceEvent} from '../../../../../packages/demo/conversation/browser-choice'
import type {WorkCardHandler} from '../../../../../packages/demo/conversation/work-card-action'
import {text as t,type Word} from '../../../../../packages/demo/i18n'
import {Icon} from '../../ui/Icon'

export function BrowserChoice({event,onAction}:{event:BrowserChoiceEvent;onAction?:WorkCardHandler}){
 const [busy,setBusy]=useState(false),menu=useRef<HTMLDetailsElement>(null),root=useRef<HTMLElement>(null),state=browserChoiceState(event),candidates=browserChoiceCandidates(event)
 const current=candidates.find(client=>client.current)??(event.environment==='desktop'&&candidates.length===1?candidates[0]:undefined),active=!!onAction&&event.status==='pending'&&event.owner&&!event.readOnly&&!busy
 useEffect(()=>menu.current?observeDetailsMenu(menu.current):undefined,[state])
 const labels:Record<typeof state,Word>={loading:'browserChoiceLoading','owner-required':'browserChoiceOwner',readonly:'browserChoiceReadonly','no-browser':'browserChoiceNone','cross-device':'browserChoiceCross',pending:'browserChoicePrompt',selected:'browserChoiceSelected',skipped:'browserChoiceSkipped',error:'browserChoiceError'}
 async function decide(command:BrowserChoiceCommand){if(!active)return;setBusy(true);try{if(await onAction!(event.id,{kind:'browser-choice',childId:event.id,command}))requestAnimationFrame(()=>root.current?.focus({preventScroll:true}))}finally{setBusy(false)}}
 return <section ref={root} tabIndex={-1} className="th-browser-choice" data-browser-choice-id={event.id} data-browser-choice-state={state}><div className="th-browser-heading"><Icon name="browser" size={20}/><div><strong>{t('browserChoiceTitle')}</strong><p role="status">{event.message&&(state==='error'||state==='skipped')?event.message:t(labels[state])}</p>{state==='selected'&&<small>{event.clients.find(client=>client.id===event.selectedId)?.name}</small>}</div></div>
  {active&&<div className="th-browser-actions"><button type="button" data-browser-skip onClick={()=>void decide({kind:'skip'})}>{t('browserChoiceSkip')}</button>{state==='pending'&&<>{current&&<button type="button" data-browser-current onClick={()=>void decide({kind:'select',clientId:current.id})}>{t('browserChoiceAuthorize')}</button>}<details ref={menu}><summary data-browser-more aria-label={t('browserChoiceMore')}>{t('browserChoiceMore')} <Icon name="down" size={14}/></summary><div role="menu">{event.environment==='web'&&current?.current&&<button type="button" role="menuitem" data-browser-always onClick={()=>void decide({kind:'select',clientId:current.id,always:true})}>{t('browserChoiceAlways')}</button>}{candidates.map(client=><button type="button" role="menuitem" key={client.id} data-browser-client={client.id} onClick={()=>void decide({kind:'select',clientId:client.id})}>{client.name}</button>)}</div></details></>}</div>}
  <small className="th-browser-mock">{t('browserChoiceMock')}</small></section>
}
