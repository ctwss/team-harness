import type {WorkTraceItem} from '../../../../../packages/demo/model'
import type {WorkflowConfirmationEvent} from '../../../../../packages/demo/conversation/workflow'
import type {WorkCardHandler} from '../../../../../packages/demo/conversation/work-card-action'
import {jobStatusWord} from '../../../../../packages/demo/conversation/work-trace'
import {compactWorkDuration} from '../../../../../packages/demo/conversation/presentation'
import {text as t} from '../../../../../packages/demo/i18n'
import {Icon} from '../../ui/Icon'
import {JobStatusIcon} from './JobStatusIcon'
import {WorkflowConfirmation} from './WorkflowConfirmation'

export function JobCard({item,onOpen,compact=false,confirmation,onWorkCard,deliveryId}:{item:Extract<WorkTraceItem,{type:'job'}>;onOpen?:()=>void;compact?:boolean;confirmation?:WorkflowConfirmationEvent;onWorkCard?:WorkCardHandler;deliveryId?:string}){
 const content=<><span className="th-job-icon"><Icon name={item.kind==='exec'?'terminal':'subagents'} size={16}/></span><span className="th-job-title">{item.title}</span>{confirmation?<span className="th-job-status th-workflow-awaiting"><span className="th-spinning"><Icon name="loader" size={12}/></span> {t('workflowAwaiting')}</span>:compact?<span className="th-job-status" aria-label={t(jobStatusWord(item.status))} title={t(jobStatusWord(item.status))}><JobStatusIcon status={item.status}/></span>:<span className="th-job-status"><JobStatusIcon status={item.status}/> {item.status==='succeeded'&&item.durationSeconds!==undefined&&compactWorkDuration(item.durationSeconds)+' '}{t(jobStatusWord(item.status))}</span>}</>
 return <div className="th-job" data-testid="job-card" data-step-item-id={item.id} data-job-id={item.jobId} data-job-status={item.status} data-compact={compact||undefined} data-recorded-duration={item.durationSeconds!==undefined||undefined}>{onOpen?<button type="button" data-testid={deliveryId?'workflow-delivery':undefined} data-workflow-id={deliveryId} data-workflow-job-trigger={item.kind==='workflow'||undefined} onClick={onOpen} title={item.title}>{content}</button>:<div className="th-job-static" data-testid={deliveryId?'workflow-delivery':undefined} data-workflow-id={deliveryId} title={item.title}>{content}</div>}{confirmation&&<WorkflowConfirmation embedded event={confirmation} onAction={onWorkCard}/>}</div>
}
