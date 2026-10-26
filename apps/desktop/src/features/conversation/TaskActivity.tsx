import {readDisclosure,writeDisclosure} from '../../../../../packages/demo/conversation/disclosure'
import {useId,useState} from 'react'
import type {Machine} from '../../../../../packages/demo/model'
import {activityEventLabel,type TaskActivityView,type presentChatTurn} from '../../../../../packages/demo/conversation/presentation'
import type {WorkTraceGroupView} from '../../../../../packages/demo/conversation/work-trace'
import {text as t} from '../../../../../packages/demo/i18n'
import {Icon} from '../../ui/Icon'
import {WorkTrace} from './WorkTrace'
import css from './TaskActivity.module.css'

const eventTimeFormat=new Intl.DateTimeFormat('zh-CN',{hour:'2-digit',minute:'2-digit',hour12:false})
type Turn=ReturnType<typeof presentChatTurn>
interface ActivityProps {
 onTool?:(id:string)=>void;cacheKey?:string;detailed?:boolean;onDetails?:()=>void;groups:WorkTraceGroupView[]
 contributions:Turn['contributions'];dependencies:Turn['dependencies'];onNavigate?:(id:string)=>void
 activity:TaskActivityView;machine?:Machine;provider?:string;dark:boolean
 collaboration:Turn['collaboration'];collaborationStatus?:Turn['collaborationStatus']
}
/** The transcript shows public steps; the existing context surface owns full evidence. */
export function TaskActivity(props:ActivityProps) {
 const {groups,activity,detailed=false,onDetails}=props
 const [choice,updateChoice]=useState(()=>readDisclosure(props.cacheKey).process)
 const setChoice=(value:boolean)=>{writeDisclosure(props.cacheKey,{process:value});updateChoice(value)}
 const open=detailed||(choice??activity.defaultExpanded)
 const panelId=useId()
 return <section className={css.process} data-testid={detailed?'execution-activity':'turn-activity'} data-state={activity.state} data-detailed={detailed||undefined}>
  {!detailed&&<button type="button" className={css.summary} data-chat-disclosure data-testid="progress-toggle" aria-expanded={open} aria-label={activity.title+(activity.statistics?' · '+activity.statistics:'')} aria-controls={panelId} onClick={()=>setChoice(!open)}>
   <span className={css.stateIcon} aria-hidden="true"><Icon name={activity.state==='completed'?'check':activity.state==='running'?'sparkles':'info'} size={16}/></span>
   <span className={css.summaryCopy}><span>{activity.title}</span>{activity.statistics&&<small data-testid="process-summary">{activity.statistics}</small>}</span>
   <Icon name={open?'down':'chevron'} size={14}/>
  </button>}
  <div id={panelId} className="th-disclosure" data-open={open} aria-hidden={!open} {...(open?{}:{inert:''})}><div className={css.progressBody}>
   <WorkTrace onTool={props.onTool} cacheKey={props.cacheKey} groups={groups} onInspect={()=>setChoice(true)}/>
   {detailed?<ExecutionDetails {...props}/>:onDetails&&<button type="button" className={css.fullDetails} data-testid="execution-details" onClick={onDetails}>{t('processDetails')}<Icon name="external" size={13}/></button>}
  </div></div>
 </section>
}

function ExecutionDetails({collaboration,collaborationStatus,contributions,dependencies,onNavigate,activity,machine,provider}:ActivityProps){
 return <>
  {collaboration.length>0&&<details open className={css.collaboration} data-testid="collaboration-activity">
   <summary data-chat-disclosure data-testid="collaboration-toggle"><Icon name="team" size={15}/><span>{t('assistantCollaborators')} · {collaboration.length}</span><small>{collaborationStatus&&t(collaborationStatus)}</small><Icon name="down" size={14}/></summary>
   {collaboration.map(item=><div className={css.member} key={item.botId}><span className={css.avatar} style={{color:item.bot?.color}}>{(item.bot?.name??item.botId).slice(0,1)}</span><div><strong>{item.bot?.name??item.botId}</strong><span>{item.bot?.role}</span><p>{item.assignment}</p></div></div>)}
  </details>}
  {contributions.length>0&&<section className={css.dependencies} data-testid="collaboration-results"><strong>{t('collaborationResult')}</strong>{contributions.map(item=><button key={item.id} onClick={()=>onNavigate?.(item.id)}><span>{item.owner} · {item.title}</span><small>{t(item.status)}</small><Icon name="forward" size={14}/></button>)}</section>}
  {dependencies.length>0&&<section className={css.dependencies} data-testid="task-dependencies"><strong>{t('projectDependencies')}</strong>{dependencies.map(item=><button key={item.id} onClick={()=>onNavigate?.(item.id)}><span>{item.title}</span><small>{item.owner} · {t(item.status)}</small><Icon name="forward" size={14}/></button>)}</section>}
  <details className={css.details}>
   <summary data-chat-disclosure data-testid="execution-records">{t('assistantProcessDetails')}</summary>
   <ol className={css.processEvents} data-testid="execution-events">{activity.events.map(event=><li key={event.status+':'+event.at} data-testid="execution-event" data-status={event.status}><span>{t(activityEventLabel(event.status))}</span><time>{eventTimeFormat.format(event.at)}</time></li>)}</ol>
   <div className={css.environment}><span>{machine?.name} · {provider}</span><span>{machine?.host}{machine?.path?' · '+machine.path:''}</span></div>
  </details>
 </>
}
