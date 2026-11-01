import {useState} from 'react'
import type {jobGroupDetail} from '../../../../../packages/demo/conversation/job-detail'
import {jobTableCells,jobTableColumns,jobTableWindow} from '../../../../../packages/demo/conversation/job-group-table'
import {compactWorkDuration} from '../../../../../packages/demo/conversation/presentation'
import {jobGroupCounts,jobStatusWord} from '../../../../../packages/demo/conversation/work-trace'
import {text as t} from '../../../../../packages/demo/i18n'
import {Icon} from '../../ui/Icon'

export function JobGroupDetail({detail,onOpen,onRetry}:{detail:NonNullable<ReturnType<typeof jobGroupDetail>>;onOpen?:(id:string)=>void;onRetry?:()=>void}){
 const [scroll,setScroll]=useState(0)
 const {item}=detail,counts=jobGroupCounts(item),columns=jobTableColumns(item.jobs),window=jobTableWindow(item.jobs.length,scroll),span=3+(columns?.length??1)
 return <section className="th-job-board" data-testid="job-group-detail" data-virtual={item.jobs.length>60||undefined}>
  <header><Icon name="subagents" size={16}/><strong>{item.title}</strong><small>{counts.done} / {counts.total}</small>{counts.failed>0&&<small className="th-job-group-failed">{t('jobGroupFailed').replace('{count}',String(counts.failed))}</small>}</header>
  {item.loadState&&<p role="status">{t(item.loadState==='loading'?'jobGroupLoading':'jobGroupLoadFailed')} {item.loadState==='error'&&<button type="button" className="th-job-group-retry" disabled={!onRetry} onClick={onRetry}>{t('jobGroupRetry')}</button>}</p>}
  {!item.jobs.length?!item.loadState&&<p>{t('jobGroupEmpty')}</p>:<div className="th-job-table-scroll" onScroll={event=>setScroll(event.currentTarget.scrollTop)}>
   <table aria-label={item.title} aria-rowcount={item.jobs.length+1}><thead><tr><th>#</th><th>{t('jobGroupTask')}</th>{(columns??[t('jobGroupResult')]).map(column=><th key={column}>{column}</th>)}<th>{t('jobGroupDuration')}</th></tr></thead><tbody>
    {window.top>0&&<tr aria-hidden="true" className="th-job-table-spacer"><td colSpan={span} style={{height:window.top}}/></tr>}
    {item.jobs.slice(window.start,window.end).map((job,index)=><tr key={job.id} aria-rowindex={window.start+index+2} data-job-row={job.id} onClick={()=>onOpen?.(job.id)}><td>{window.start+index+1}</td><td><button type="button" disabled={!onOpen} className="th-job-table-open" onClick={event=>{event.stopPropagation();onOpen?.(job.id)}} title={job.title}><Icon name={job.kind==='agent'?'subagents':'terminal'} size={16}/><span>{job.title}</span><i data-status={job.status} title={t(jobStatusWord(job.status))}><Icon name={job.status==='succeeded'?'check':job.status==='running'?'loader':job.status==='stopped'?'stop':'close'} size={14}/></i></button></td>{jobTableCells(job,columns).map((cell,cellIndex)=><td key={columns?.[cellIndex]??'result'} title={cell.hint?t(cell.hint==='too-large'?'jobGroupTooLarge':'jobGroupTruncated'):cell.text}><span>{cell.text}</span>{cell.hint&&<sup aria-label={t(cell.hint==='too-large'?'jobGroupTooLarge':'jobGroupTruncated')}>*</sup>}</td>)}<td>{job.durationSeconds===undefined?'—':compactWorkDuration(job.durationSeconds)}</td></tr>)}
    {window.bottom>0&&<tr aria-hidden="true" className="th-job-table-spacer"><td colSpan={span} style={{height:window.bottom}}/></tr>}
   </tbody></table>
  </div>}
 </section>
}
