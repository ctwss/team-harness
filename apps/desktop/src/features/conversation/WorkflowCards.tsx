import type {JobTraceItem} from '../../../../../packages/demo/model'
import type {WorkflowDeliveryEvent} from '../../../../../packages/demo/conversation/workflow'
import {Icon} from '../../ui/Icon'
import {JobCard} from './JobCard'

/** A recorded job uses its normal card; an unrecorded workflow can still open the list. */
export function WorkflowDelivery({id,brief,kind,job,onOpen}:{id:string;brief:string;kind:WorkflowDeliveryEvent['kind'];job?:JobTraceItem;onOpen?:()=>void}){
 if(job)return <JobCard item={job} deliveryId={id} onOpen={onOpen}/>
 const content=<><Icon name={kind==='process'?'terminal':'subagents'} size={16}/><span>{brief}</span></>
 return onOpen?<button type="button" className="th-workflow-delivery" data-testid="workflow-delivery" data-workflow-id={id} onClick={onOpen}>{content}</button>:<div className="th-workflow-delivery" data-testid="workflow-delivery" data-workflow-id={id}>{content}</div>
}
