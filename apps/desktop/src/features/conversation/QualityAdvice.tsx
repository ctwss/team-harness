import {useRef,useState} from 'react'
import {Modal} from '@deepseek-ai/dsh-client-ui-primitives'
import {qualityUpgradeBlocked,type QualityAdviceCommand,type QualityAdviceEvent} from '../../../../../packages/demo/conversation/quality-advice'
import type {WorkCardHandler} from '../../../../../packages/demo/conversation/work-card-action'
import {text as t} from '../../../../../packages/demo/i18n'
import {Icon} from '../../ui/Icon'

export function QualityAdvice({event,onAction}:{event:QualityAdviceEvent;onAction?:WorkCardHandler}){
 const [busy,setBusy]=useState(false),[dialog,setDialog]=useState(false),pending=useRef(false),terminal=event.source==='desktop-terminal'||event.source==='computer-use',webdev=event.source==='webdev',active=event.owner&&!!onAction&&!event.readOnly,blocked=qualityUpgradeBlocked(event)
 async function decide(decision:QualityAdviceCommand['decision']){if(!active||pending.current)return;pending.current=true;setBusy(true);try{if(await onAction!(event.id,{kind:'quality-advice',childId:event.id,command:{kind:'decide',decision}}))requestAnimationFrame(()=>document.querySelector<HTMLElement>('[data-primary-editor=true]')?.focus({preventScroll:true}))}finally{pending.current=false;setBusy(false)}}
 return <><section className="th-quality-advice" data-quality-id={event.id} data-quality-source={event.source}><div>{!webdev&&<Icon name="sparkles" size={24}/>}<span><strong>{t(webdev?'qualityWebTitle':terminal?'qualityTerminalTitle':'qualityTitle')}</strong><p>{t(webdev?'qualityWebDescription':terminal?'qualityTerminalDescription':'qualityDescription')}</p></span>{webdev&&<span className="th-quality-web-illustration" aria-hidden="true"><Icon name="sparkles" size={32}/></span>}</div>{active&&<footer><button type="button" data-quality-decline disabled={busy} onClick={()=>void decide('decline')}>{t(webdev?'qualityWebLite':'qualityContinue')}</button><button type="button" data-quality-accept disabled={busy||blocked} title={blocked?t('qualityWebBlocked'):undefined} onClick={()=>event.entitled?void decide('accept'):setDialog(true)}>{t(webdev?'qualityWebMax':event.entitled?'qualitySwitch':'qualityUpgrade')}</button></footer>}<small>{t('qualityMock')}</small></section>
  <Modal open={dialog} title={t('qualityUpgrade')} onClose={()=>setDialog(false)} headless backdropBlur={false} className="th-quality-dialog"><h2>{t('qualityUpgrade')}</h2><p>{t('qualityUpgradeMock')}</p><button type="button" data-quality-close onClick={()=>setDialog(false)}>{t('close')}</button></Modal></>
}
