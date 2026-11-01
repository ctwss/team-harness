import {useRef,useState} from 'react'
import type {WorkflowConfirmationEvent} from '../../../../../packages/demo/conversation/workflow'
import {jobStatusWord} from '../../../../../packages/demo/conversation/content-stream'
import type {JobStatus} from '../../../../../packages/demo/model'
import type {WorkCardHandler} from '../../../../../packages/demo/conversation/work-card-action'
import {text as t} from '../../../../../packages/demo/i18n'
import {Icon} from '../../ui/Icon'

export function WorkflowConfirmation({event,onAction}:{event:WorkflowConfirmationEvent;onAction?:WorkCardHandler}){
 const [busy,setBusy]=useState(false),root=useRef<HTMLElement>(null),active=event.status==='required'&&event.owner&&!event.readOnly&&!!onAction
 async function decide(decision:'approve'|'reject'){if(!active||busy)return;setBusy(true);try{if(await onAction!(event.id,{kind:'workflow',childId:event.id,command:{kind:'decide',decision}}))requestAnimationFrame(()=>root.current?.focus({preventScroll:true}))}finally{setBusy(false)}}
 return <section ref={root} tabIndex={-1} className="th-workflow-confirm" data-testid="workflow-confirmation" data-workflow-id={event.id} data-workflow-status={event.status}><header><Icon name="team" size={16}/><span>{event.brief}</span></header>{event.status==='required'?<div className="th-workflow-action"><div><strong>{t('workflowConfirm')}</strong><small>{event.owner?t('workflowEstimate').replace('{count}',String(event.estimatedAgentCalls)):t('workflowOwnerOnly')}</small></div>{active&&<div><button type="button" data-workflow-decision="reject" disabled={busy} onClick={()=>void decide('reject')}>{t('workflowCancel')}</button><button type="button" data-workflow-decision="approve" disabled={busy} onClick={()=>void decide('approve')}>{t('workflowStart')}</button></div>}</div>:<p role="status"><Icon name={event.status==='approved'?'check':'info'} size={16}/>{t(event.status==='approved'?'workflowApproved':'workflowRejected')}</p>}<small className="th-workflow-mock">{t('workflowMock')}</small></section>
}
export function WorkflowDelivery({id,brief,status,onOpen}:{id:string;brief:string;status?:JobStatus;onOpen?:()=>void}){
 const content=<><Icon name="team" size={16}/><span>{brief}</span>{status&&<small>{t(jobStatusWord(status))}</small>}<small>{t('memoryLocal')}</small></>
 return onOpen?<button type="button" className="th-workflow-delivery" data-testid="workflow-delivery" data-workflow-id={id} aria-label={t('workflowOpen')+' · '+brief} onClick={onOpen}>{content}</button>:<div className="th-workflow-delivery" data-testid="workflow-delivery" data-workflow-id={id}>{content}</div>
}
