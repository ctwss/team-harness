import {useLayoutEffect,useRef,useState} from 'react'
import {jobResultView,type JobResultView,type jobDetail} from '../../../../../packages/demo/conversation/job-detail'
import {compactWorkDuration} from '../../../../../packages/demo/conversation/presentation'
import {text as t} from '../../../../../packages/demo/i18n'
import {ChatMarkdown} from './ChatMarkdown'
import {Icon} from '../../ui/Icon'
import {observeJobAssignment} from '../../../../../packages/demo/browser/job-assignment'
import {toolIcon} from '../../../../../packages/demo/conversation/work-trace'
import {toolLabel} from '../../../../../packages/demo/conversation/tool-label'
import {CreditNotice} from './CreditNotice'
import type {JobActivityEvent} from '../../../../../packages/demo/model'
import {jobIsActive,jobIsWorking,jobStatusWord} from '../../../../../packages/demo/conversation/job-status'
import {JobStatusIcon} from './JobStatusIcon'

function ChildEvent({event}:{event:JobActivityEvent}){
 return <div data-child-event-id={event.id} data-child-event-type={event.type}>{event.type==='chat'?<><CreditNotice notice={event.creditNotice}/><ChatMarkdown text={event.text}/></>:event.type==='status-update'?<p className="th-child-event-status" data-severity={event.severity}>{event.description}</p>:<div className="th-child-event-tool" data-tool-status={event.status}><Icon name={toolIcon(event)} size={16}/><span>{toolLabel(event)}</span></div>}</div>
}

function ChildActivity({detail}:{detail:NonNullable<ReturnType<typeof jobDetail>>}){
 const {item,steps,activity,showActivity}=detail
 const duration=item.status==='queued'||item.status==='pending'?t(jobStatusWord(item.status)):item.durationSeconds===undefined?t('assistantProgress'):t('workedFor').replace('{duration}',compactWorkDuration(item.durationSeconds))
 if(!showActivity)return item.durationSeconds===undefined?null:<p className="th-child-duration">{duration}</p>
 return <details className="th-child-steps"><summary>{duration} <Icon name="chevron" size={13}/></summary><div className="th-child-events">{activity.map(event=><ChildEvent key={event.id} event={event}/>)}{steps.map((step,index)=><p key={index} data-child-step>{step}</p>)}{jobIsWorking(item.status)&&<p className="th-child-event-working" role="status"><JobStatusIcon status={item.status}/> {t(jobStatusWord(item.status))}</p>}</div></details>
}
function ChildOutput({output}:{output:NonNullable<JobResultView['output']>}){
 return output.kind==='markdown'?<ChatMarkdown text={output.content}/>:<pre className="th-child-output" data-child-output-kind={output.kind}>{output.content}</pre>
}
function ChildResult({detail}:{detail:NonNullable<ReturnType<typeof jobDetail>>}){
 const result=jobResultView(detail.item)
 if(!result)return null
 return <div className="th-child-result"><h3>{t('childTaskResult')}</h3>{result.summary&&<ChatMarkdown text={result.summary}/>} {result.output&&(result.output.collapsed?<details className="th-child-raw" data-testid="child-raw-output"><summary>{t('childOriginalOutput')} <Icon name="chevron" size={14}/></summary><ChildOutput output={result.output}/></details>:<ChildOutput output={result.output}/>)}{detail.item.resultPreviewTruncated&&<p>{t('jobGroupTruncated')}</p>}</div>
}
export function JobDetail({detail,onStop}:{detail:ReturnType<typeof jobDetail>;onStop?:()=>Promise<boolean|undefined>}){
 const root=useRef<HTMLElement>(null),[stopping,setStopping]=useState(false)
 useLayoutEffect(()=>{if(root.current)return observeJobAssignment(root.current)},[detail?.item.id])
 if(!detail)return <p className="th-resource-empty">{t('childNotRecorded')}</p>
 const {item,assignment}=detail
 const stop=async()=>{if(!onStop||stopping)return;setStopping(true);try{if(await onStop())requestAnimationFrame(()=>root.current?.focus({preventScroll:true}))}finally{setStopping(false)}}
 return <section ref={root} tabIndex={-1} aria-label={item.title} className="th-child-detail" data-testid="child-detail" data-child-id={item.jobId} data-child-status={item.status}>
  {item.kind==='agent'&&<><div className="th-child-assignment" data-child-assignment data-expanded="false"><div data-child-assignment-content><ChatMarkdown text={assignment}/></div></div>
  <button className="th-child-more" type="button" data-child-assignment-toggle aria-expanded="false"><span className="th-child-expand">{t('childShowMore')}</span><span className="th-child-collapse">{t('childShowLess')}</span> <Icon name="down" size={12}/></button></>}
  {item.error&&<p className="th-child-error" role="alert">{item.error}</p>}
  <div className="th-child-process"><ChildActivity detail={detail}/>{item.stopAllowed&&jobIsActive(item.status)&&onStop&&<button type="button" className="th-child-stop" data-testid="child-stop" aria-label={t('childStop')} title={t('childStop')} disabled={stopping} onClick={()=>void stop()}>{stopping?<span className="th-spinning"><Icon name="loader" size={16}/></span>:<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="5" width="14" height="14" rx="3" fill="currentColor"/></svg>}</button>}</div>
  {!jobIsWorking(item.status)&&<p className="th-child-status" data-status={item.status}><JobStatusIcon status={item.status}/> {t(item.status==='succeeded'?'childTaskComplete':'childTaskEnded')}</p>}
  <ChildResult detail={detail}/>
 </section>
}
