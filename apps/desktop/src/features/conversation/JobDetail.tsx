import {useState} from 'react'
import type {jobDetail} from '../../../../../packages/demo/conversation/job-detail'
import {compactWorkDuration} from '../../../../../packages/demo/conversation/presentation'
import {text as t} from '../../../../../packages/demo/i18n'
import {ChatMarkdown} from './ChatMarkdown'
import {Icon} from '../../ui/Icon'

export function JobDetail({detail}:{detail:ReturnType<typeof jobDetail>}){
 const [expanded,setExpanded]=useState(false)
 if(!detail)return <p className="th-resource-empty">{t('childNotRecorded')}</p>
 const {item,assignment,steps,result}=detail
 const status=item.status==='succeeded'?'childTaskComplete':item.status==='failed'?'childTaskFailed':item.status==='stopped'?'childTaskStopped':'childTaskWorking'
 return <section className="th-child-detail" data-testid="child-detail" data-child-id={item.jobId} data-child-status={item.status}>
  <h2>{item.title}</h2>
  <div className="th-child-assignment" data-expanded={expanded}><ChatMarkdown text={assignment}/></div>
  {assignment.length>140&&<button className="th-child-more" type="button" aria-expanded={expanded} onClick={()=>setExpanded(!expanded)}>{t(expanded?'childShowLess':'childShowMore')} <Icon name="down" size={12}/></button>}
  {steps.length>0&&<details className="th-child-steps"><summary>{t('workedFor').replace('{duration}',compactWorkDuration(item.durationSeconds??0))} <Icon name="chevron" size={13}/></summary><ol>{steps.map((step,index)=><li key={index}>{step}</li>)}</ol></details>}
  <p className="th-child-status" data-status={item.status}><Icon name={item.status==='succeeded'?'check':'activity'} size={14}/> {t(status)}</p>
  {result&&<div className="th-child-result"><h3>{t('childTaskResult')}</h3><ChatMarkdown text={result}/>{item.resultPreviewTruncated&&<p>{t('jobGroupTruncated')}</p>}</div>}
 </section>
}
