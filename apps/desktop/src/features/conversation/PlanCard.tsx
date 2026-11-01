import {useLayoutEffect,useRef,useState} from 'react'
import type {PlanOutput} from '../../../../../packages/demo/conversation/plan-card'
import {planStatusWord} from '../../../../../packages/demo/conversation/plan-card'
import type {WorkCardHandler} from '../../../../../packages/demo/conversation/work-card-action'
import {downloadPlanText} from '../../../../../packages/demo/browser/download'
import {observePlanOverflow} from '../../../../../packages/demo/browser/plan-overflow'
import {copyBrowserText} from '../../../../../packages/demo/web-ui'
import {text as t} from '../../../../../packages/demo/i18n'
import {ChatMarkdown} from './ChatMarkdown'
import {Icon} from '../../ui/Icon'
import {PlanEditor} from './PlanEditor'

export function PlanCard({eventId,output,toolState,onAction,onOpen}:{eventId:string;output:PlanOutput;toolState?:'failed'|'stopped';onAction?:WorkCardHandler;onOpen?:()=>void}){
 const [editing,setEditing]=useState(false),[expanded,setExpanded]=useState(false),[busy,setBusy]=useState(false),[copied,setCopied]=useState(false),[long,setLong]=useState(false),root=useRef<HTMLElement>(null),measure=useRef<HTMLDivElement>(null)
 const editable=!!onAction&&!toolState&&output.status==='pending',showEditor=editing&&editable
 useLayoutEffect(()=>!showEditor&&measure.current?observePlanOverflow(measure.current,setLong):undefined,[showEditor])
 function edit(content:string){setCopied(false);if(editable)void onAction!(eventId,{kind:'plan',childId:eventId,command:{kind:'edit',content}})}
 async function decide(decision:'accept'|'cancel'){if(!editable||busy)return;setBusy(true);try{if(await onAction!(eventId,{kind:'plan',childId:eventId,command:{kind:'decide',decision}}))requestAnimationFrame(()=>root.current?.focus({preventScroll:true}))}finally{setBusy(false)}}
 return <section ref={root} tabIndex={-1} className="th-plan-card" data-testid="plan-card" data-plan-id={eventId} data-plan-status={output.status}><header><Icon name="tasks" size={16}/><strong>{output.title||t('planCardTitle')}</strong><small>{t(toolState==='failed'?'planCardFailed':toolState==='stopped'?'planCardStopped':planStatusWord(output.status))}</small></header>{output.error&&<p role="status">{output.error}</p>}<div className="th-plan-toolbar">{editable&&<button type="button" data-plan-edit onClick={()=>setEditing(!editing)}>{t(editing?'planCardRead':'planCardEdit')}</button>}{onOpen&&<button type="button" data-plan-open onClick={onOpen}>{t('planCardPreview')}</button>}<button type="button" data-plan-copy disabled={!output.content} onClick={()=>void copyBrowserText(output.content).then(setCopied)}>{t(copied?'chatCopied':'planCardCopy')}</button><button type="button" data-plan-download disabled={!output.content} onClick={()=>downloadPlanText(output.content,output.path)}>{t('planCardDownload')}</button></div>{showEditor?<PlanEditor content={output.content} onChange={edit}/>:<div className="th-plan-body" data-plan-expanded={expanded||undefined}><div ref={measure} className="th-plan-measure"><ChatMarkdown text={output.content}/></div></div>}{!showEditor&&long&&<button type="button" className="th-plan-expand" data-plan-expand aria-expanded={expanded} onClick={()=>setExpanded(!expanded)}>{t(expanded?'planCardCollapse':'planCardExpand')}</button>}<small className="th-plan-mock">{t('planCardMock')}</small>{output.status==='pending'&&!toolState&&(editable?<div className="th-plan-actions"><button type="button" data-plan-decision="cancel" disabled={busy} onClick={()=>void decide('cancel')}>{t('planCardCancel')}</button><button type="button" data-plan-decision="accept" disabled={busy||!output.content.trim()} onClick={()=>void decide('accept')}>{t('planCardAccept')}</button></div>:<p>{t('planCardInactive')}</p>)}</section>
}
