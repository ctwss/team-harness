import {useEffect,useLayoutEffect,useRef,useState} from 'react'
import {Modal} from '@deepseek-ai/dsh-client-ui-primitives'
import {marketingCountdown} from '../../../../../packages/demo/browser/marketing-countdown'
import type {MarketingModeEvent} from '../../../../../packages/demo/conversation/marketing-mode'
import type {WorkCardHandler} from '../../../../../packages/demo/conversation/work-card-action'
import {text as t} from '../../../../../packages/demo/i18n'
import {Icon} from '../../ui/Icon'

export function MarketingMode({event,onAction}:{event:MarketingModeEvent;onAction?:WorkCardHandler}){
 const [remaining,setRemaining]=useState(0),[busy,setBusy]=useState(false),[dialog,setDialog]=useState(false),action=useRef(onAction),stop=useRef<()=>void>(),inFlight=useRef(false)
 useLayoutEffect(()=>{action.current=onAction},[onAction])
 const active=event.owner&&!event.readOnly&&!!onAction
 function endCountdown(){stop.current?.();setRemaining(0);if(active&&!event.countdownEnded&&action.current)void action.current(event.id,{kind:'marketing-mode',childId:event.id,command:{kind:'end-countdown'}}).catch(()=>{/* A newer event can invalidate this local choice. */})}
 async function decide(mode:'speed'|'max'){
  if(!active||inFlight.current||!action.current)return
  stop.current?.();setRemaining(0);inFlight.current=true;setBusy(true)
  try{await action.current(event.id,{kind:'marketing-mode',childId:event.id,command:{kind:'decide',mode}})}catch{/* A newer event can invalidate this local choice. */}finally{inFlight.current=false;setBusy(false)}
 }
 useEffect(()=>{if(!active||event.countdownEnded)return;stop.current=marketingCountdown(event.createdAt,setRemaining,()=>void decide('speed'),endCountdown);return()=>{stop.current?.();stop.current=undefined}},[event.id,event.createdAt,event.countdownEnded,active])
 function chooseMax(){if(event.entitled)void decide('max');else{endCountdown();setDialog(true)}}
 return <><section className="th-quality-advice" data-marketing-mode={event.id}><div><Icon name="sparkles" size={24}/><span><strong>{t('marketingModeTitle')}</strong><p>{t('marketingModeDescription')}</p></span></div><footer><button type="button" data-marketing-speed disabled={!active||busy} onClick={()=>void decide('speed')}>{t('marketingModeSpeed')}{remaining>0&&<small data-marketing-countdown> {remaining}s</small>}</button><button type="button" data-marketing-max disabled={!active||busy} onClick={chooseMax}>{t(event.entitled?'marketingModeMax':'qualityUpgrade')}</button></footer><small>{t('marketingModeMock')}</small></section><Modal open={dialog} title={t('qualityUpgrade')} onClose={()=>setDialog(false)} headless backdropBlur={false} className="th-quality-dialog"><h2>{t('qualityUpgrade')}</h2><p>{t('qualityUpgradeMock')}</p><button type="button" data-marketing-upgrade-close onClick={()=>setDialog(false)}>{t('close')}</button></Modal></>
}
