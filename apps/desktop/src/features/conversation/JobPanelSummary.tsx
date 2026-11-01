import {text as t} from '../../../../../packages/demo/i18n'
import type {jobPanelSummaries,JobPanelEntry} from '../../../../../packages/demo/conversation/job-panel'
import {jobGroupStatus} from '../../../../../packages/demo/conversation/work-trace'
import {jobStatusWord} from '../../../../../packages/demo/conversation/job-status'
import {Icon} from '../../ui/Icon'
import {JobStatusIcon} from './JobStatusIcon'

export function JobPanelSummary({sections,onOpen}:{sections:ReturnType<typeof jobPanelSummaries>;onOpen:(entry:JobPanelEntry,anchor:JobPanelEntry,list:boolean)=>void}){
 return <div data-testid="job-panel-summary">{sections.map(section=><section key={section.kind} className="th-cascade-summary"><h3>{t(section.kind==='agent'?'childAgent':'jobProcesses')} <span>{section.jobs.length}</span></h3>{section.jobs.slice(0,5).map(entry=>{const status=entry.item.type==='job'?entry.item.status:jobGroupStatus(entry.item);return <button key={entry.key} type="button" data-summary-job={entry.item.id} onClick={()=>onOpen(entry,section.jobs[0],false)}><Icon name={section.kind==='process'?'terminal':'subagents'} size={16}/><span title={entry.item.title}>{entry.item.title}</span><i title={t(jobStatusWord(status))}><JobStatusIcon status={status}/></i></button>})}{section.jobs.length>5&&<button type="button" data-testid={'job-summary-all-'+section.kind} className="th-cascade-summary-all" onClick={()=>onOpen(section.jobs[0],section.jobs[0],true)}>{t('jobViewAll')}<Icon name="chevron" size={16}/></button>}</section>)}</div>
}
