import type {JobStatus} from '../../../../../packages/demo/model'
import {jobStatusIcon} from '../../../../../packages/demo/conversation/job-status'
import {Icon} from '../../ui/Icon'

export function JobStatusIcon({status,size=14}:{status:JobStatus;size?:number}){
 if(status==='pending'||status==='queued')return <svg data-job-status-icon={status} aria-hidden="true" width={size} height={size} viewBox="0 0 15 16" fill="none"><circle cx="7.33" cy="8" r="6.44" stroke="#f1a403" strokeWidth="1.33" strokeDasharray="2.17 1.44"/></svg>
 const icon=<Icon name={jobStatusIcon(status)} size={size}/>
 return status==='running'?<span className="th-spinning" data-job-status-icon={status}>{icon}</span>:<span data-job-status-icon={status}>{icon}</span>
}
