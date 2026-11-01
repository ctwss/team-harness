import {useEffect,useRef} from 'react'
import type {TaskQuestion} from '../../../../../packages/demo/conversation/question'
import {observeDetailsMenu} from '../../../../../packages/demo/browser/details-menu'
import {text as t} from '../../../../../packages/demo/i18n'
import {Icon} from '../../ui/Icon'

export function TouchpointCard({question,active,submitting,onChoose}:{question:TaskQuestion;active:boolean;submitting:boolean;onChoose:(id:string)=>void}){
 const menu=useRef<HTMLDetailsElement>(null),request=question.approval
 useEffect(()=>menu.current?observeDetailsMenu(menu.current):undefined,[active,question.response])
 if(!request||request.kind!=='touchpoint'||!active||question.response)return null
 return <section id={'question-'+question.id} className="th-touchpoint" data-testid="touchpoint-card" data-question-id={question.id} tabIndex={-1}><header><Icon name="info" size={18}/><strong>{t('touchpointTitle')}</strong></header><p>{t(request.action==='call'?'touchpointCall':'touchpointSms')}{request.targets.length>0&&<>：<strong>{request.targets.join('、')}</strong></>}</p><small>{t('touchpointMock')}</small><div className="th-touchpoint-actions"><button type="button" data-touchpoint="deny" disabled={submitting} onClick={()=>onChoose('deny')}>{t('touchpointDeny')}</button><button type="button" data-touchpoint="allow" disabled={submitting} onClick={()=>onChoose('allow')}>{t('touchpointAllow')}</button><details ref={menu} className="th-touchpoint-menu"><summary aria-label={t('touchpointMore')} data-touchpoint="more"><Icon name="down" size={16}/></summary><div role="menu"><button type="button" role="menuitem" data-touchpoint="always" disabled={submitting} onClick={()=>{if(menu.current)menu.current.open=false;onChoose('always')}}>{t('touchpointAlways')}</button></div></details></div></section>
}
