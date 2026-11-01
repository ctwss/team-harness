import {useState} from 'react'
import {text as t} from '../../../../../packages/demo/i18n'
import {compactWorkDuration} from '../../../../../packages/demo/conversation/presentation'
import {jobStatusWord} from '../../../../../packages/demo/conversation/job-status'
import {jobGroupStatus} from '../../../../../packages/demo/conversation/work-trace'
import {jobPanelStopAction,type JobPanelEntry} from '../../../../../packages/demo/conversation/job-panel'
import type {WorkCardAction} from '../../../../../packages/demo/conversation/work-card-action'
import {Icon} from '../../ui/Icon'
import {JobStatusIcon} from './JobStatusIcon'
import {JobGroupDetail} from './JobGroupDetail'

type Props={running:JobPanelEntry[];finished:JobPanelEntry[];onOpen:(entry:JobPanelEntry,id?:string)=>void;canChange:(entry:JobPanelEntry)=>boolean;onChange:(entry:JobPanelEntry,action:WorkCardAction)=>Promise<boolean|undefined>}

function StopButton({entry,canChange,onChange}:Pick<Props,'canChange'|'onChange'>&{entry:JobPanelEntry}){
 const [stopping,setStopping]=useState(false),action=canChange(entry)?jobPanelStopAction(entry):undefined
 if(!action)return null
 const stop=async()=>{if(stopping)return;setStopping(true);try{await onChange(entry,action)}finally{setStopping(false)}}
 return <button type="button" className="th-group-stop" data-testid="job-list-stop" aria-label={t(entry.item.type==='job'?'childStop':'jobGroupStop')} disabled={stopping} onClick={()=>void stop()}>{stopping?<span className="th-spinning"><Icon name="loader" size={16}/></span>:<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="5" width="14" height="14" rx="3" fill="currentColor"/></svg>}</button>
}

function Row({entry,first,onOpen,canChange,onChange}:Pick<Props,'onOpen'|'canChange'|'onChange'>&{entry:JobPanelEntry;first:boolean}){
 const [expanded,setExpanded]=useState(entry.active&&first)
 const item=entry.item,status=item.type==='job'?item.status:jobGroupStatus(item)
 return <div className="th-cascade-entry" data-cascade-entry={item.id}>
  <div className="th-cascade-heading"><button className="th-cascade-main" type="button" data-testid="job-list-entry" aria-expanded={item.type==='job-group'?expanded:undefined} onClick={()=>item.type==='job-group'?setExpanded(!expanded):onOpen(entry)}>
   <Icon name={item.type==='job'&&item.kind==='exec'?'terminal':'subagents'} size={18}/><span className="th-cascade-title"><span title={item.title}>{item.title}</span>{item.type==='job'&&item.durationSeconds!==undefined&&<small>{compactWorkDuration(item.durationSeconds)}</small>}</span><span className="th-cascade-status"><JobStatusIcon status={status}/> {t(jobStatusWord(status))}</span>{item.type==='job-group'&&<span className="th-cascade-chevron" data-expanded={expanded}><Icon name="down" size={16}/></span>}</button>
   <StopButton entry={entry} canChange={canChange} onChange={onChange}/>
  </div>
  {item.type==='job-group'&&expanded&&<div className="th-cascade-body"><JobGroupDetail detail={{task:entry.task,item}} onOpen={id=>onOpen(entry,id)} onRetry={canChange(entry)?()=>{void onChange(entry,{kind:'job-group',childId:item.id,command:'retry'})}:undefined}/></div>}
 </div>
}

export function JobPanelList(props:Props){
 const section=(title:string,entries:JobPanelEntry[],active:boolean)=>entries.length>0&&<section className="th-cascade-section"><h3>{title} <span>{entries.length}</span></h3><div>{entries.map((entry,index)=><Row key={entry.key} {...props} entry={entry} first={active&&index===0}/>)}</div></section>
 return <div className="th-cascade-list" data-testid="job-panel-list" tabIndex={-1}>{!props.running.length&&!props.finished.length?<p className="th-cascade-empty">{t('jobListEmpty')}</p>:<>{section(t('jobRunning'),props.running,true)}{section(t('jobFinished'),props.finished,false)}</>}</div>
}
