import {useState} from 'react'
import {Modal} from '@deepseek-ai/dsh-client-ui-primitives'
import type {BrowserSuggestionCommand,BrowserSuggestionEvent} from '../../../../../packages/demo/conversation/browser-suggestion'
import type {WorkCardHandler} from '../../../../../packages/demo/conversation/work-card-action'
import {text as t} from '../../../../../packages/demo/i18n'
import {Icon} from '../../ui/Icon'

export function BrowserSuggestion({event,onAction}:{event:BrowserSuggestionEvent;onAction?:WorkCardHandler}){
 const [busy,setBusy]=useState(false),[dialog,setDialog]=useState(false),active=event.owner&&!event.readOnly&&!!onAction&&!busy
 async function decide(decision:BrowserSuggestionCommand['decision']){if(!active)return;setBusy(true);try{if(await onAction!(event.id,{kind:'browser-suggestion',childId:event.id,command:{kind:'decide',decision}}))requestAnimationFrame(()=>document.querySelector<HTMLElement>('[data-primary-editor=true]')?.focus({preventScroll:true}))}finally{setBusy(false)}}
 return <><section className="th-browser-suggestion" data-browser-suggestion-id={event.id} data-browser-suggestion-status={event.status}><div><Icon name="browser" size={20}/><span><strong>{event.connectorName}</strong><p>{t(event.status==='ready'?'browserSuggestionReady':'browserSuggestionPrompt')}</p>{!!event.domains.length&&<details><summary>{t('browserSuggestionDomains')}</summary><ul>{event.domains.map(domain=><li key={domain}>{domain}</li>)}</ul></details>}</span></div>{active&&<footer>{event.status==='not-installed'?<button type="button" data-browser-suggestion-info onClick={()=>setDialog(true)}>{t('browserSuggestionConnect')}</button>:<button type="button" data-browser-suggestion-continue onClick={()=>void decide(event.status==='ready'?'continue':'enable')}>{t(event.status==='ready'?'browserSuggestionContinue':'browserSuggestionEnable')}</button>}</footer>}<small>{t('browserSuggestionMock')}</small></section>
  <Modal open={dialog} title={event.connectorName} onClose={()=>setDialog(false)} headless backdropBlur={false} className="th-browser-suggestion-dialog"><h2>{event.connectorName}</h2><p>{t('browserSuggestionUnavailable')}</p><button type="button" data-browser-suggestion-close onClick={()=>setDialog(false)}>{t('close')}</button></Modal></>
}
