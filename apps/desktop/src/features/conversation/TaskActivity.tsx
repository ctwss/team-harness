import {readDisclosure,writeDisclosure} from '../../../../../packages/demo/conversation/disclosure'
import {useId,useState} from 'react'
import type {Machine} from '../../../../../packages/demo/model'
import {activityEventLabel,ongoingWorkDuration,type TaskActivityView,type presentChatTurn} from '../../../../../packages/demo/conversation/presentation'
import type {WorkTraceGroupView} from '../../../../../packages/demo/conversation/work-trace'
import type {MarkdownResource,MarkdownResources} from '../../../../../packages/demo/conversation/markdown-resources'
import {text as t} from '../../../../../packages/demo/i18n'
import {Icon} from '../../ui/Icon'
import {WorkTrace} from './WorkTrace'
import css from './TaskActivity.module.css'
import type {WorkCardHandler} from '../../../../../packages/demo/conversation/work-card-action'

const eventTimeFormat=new Intl.DateTimeFormat('zh-CN',{hour:'2-digit',minute:'2-digit',hour12:false})
const containsRecordedSummary=(groups:WorkTraceGroupView[])=>groups.some(group=>group.items.some(item=>item.type==='tool'&&item.summaryOnly))
type Turn=ReturnType<typeof presentChatTurn>
interface ActivityProps {
 onTool?:(id:string)=>void;cacheKey?:string;detailed?:boolean;live?:boolean;onDetails?:()=>void;groups:WorkTraceGroupView[]
 contributions:Turn['contributions'];dependencies:Turn['dependencies'];onNavigate?:(id:string)=>void
 activity:TaskActivityView;machine?:Machine;provider?:string;dark:boolean
 resources?:MarkdownResources;onResource?:(resource:MarkdownResource,trigger:HTMLElement)=>void
 onProject?:()=>void
 onWorkCard?:WorkCardHandler
 collaboration:Turn['collaboration'];collaborationStatus?:Turn['collaborationStatus']
}
/** The transcript shows public steps; the existing context surface owns full evidence. */
export function TaskActivity(props:ActivityProps) {
 const {groups,activity,detailed=false,live=false,onDetails}=props
 const [choice,updateChoice]=useState(()=>readDisclosure(props.cacheKey).process)
 const setChoice=(value:boolean)=>{writeDisclosure(props.cacheKey,{process:value});updateChoice(value)}
 const open=detailed||live||(choice??activity.defaultExpanded)
 const compact=activity.compact
 const inlineRelations=!detailed&&!live&&groups.length===0&&(props.collaboration.length>0||props.contributions.length>0||props.dependencies.length>0)
 const panelId=useId()
 return <section className={css.process} data-testid={detailed?'execution-activity':'turn-activity'} data-state={activity.state} data-compact={compact||undefined} data-detailed={detailed||undefined} data-recorded={containsRecordedSummary(groups)||undefined}>
  {!detailed&&(live?<div className={css.liveSummary} data-testid="progress-live">{ongoingWorkDuration(activity.events,Date.now())}</div>:<button type="button" className={css.summary} data-chat-disclosure data-testid="progress-toggle" aria-expanded={open} aria-label={activity.title+(activity.statistics?' · '+activity.statistics:'')} aria-controls={panelId} onClick={()=>setChoice(!open)}>
   {!compact&&<span className={css.stateIcon} aria-hidden="true"><Icon name={activity.state==='running'?'sparkles':'info'} size={16}/></span>}
   <span className={css.summaryTitle}>{activity.title}</span>
   <Icon name={open?'down':'chevron'} size={14}/>
  </button>)}
  <div id={panelId} className="th-disclosure" data-open={open} aria-hidden={!open} {...(open?{}:{inert:''})}><div className={css.progressBody}>
   <WorkTrace onTool={props.onTool} onWorkCard={props.onWorkCard} cacheKey={props.cacheKey} groups={groups} onInspect={()=>setChoice(true)} resources={props.resources} onResource={props.onResource} onProject={props.onProject}/>
   {inlineRelations&&<TaskRelations {...props} inline/>}
   {live&&<div className="th-process-thinking" data-testid="process-thinking" role="status"><span aria-hidden="true"/><span>{t('processThinking')}</span></div>}
   {detailed?<ExecutionDetails {...props}/>:!live&&onDetails&&<button type="button" className={css.fullDetails} data-testid="execution-details" onClick={onDetails}>{t('processDetails')}<Icon name="external" size={13}/></button>}
  </div></div>
 </section>
}

function TaskRelations({collaboration,collaborationStatus,contributions,dependencies,onNavigate,inline=false}:ActivityProps&{inline?:boolean}){
 return <>
  {collaboration.length>0&&<details open className={css.collaboration} data-testid={inline?'inline-collaboration-activity':'collaboration-activity'}>
   <summary data-chat-disclosure data-testid="collaboration-toggle"><Icon name="team" size={15}/><span>{t('assistantCollaborators')} · {collaboration.length}</span><small>{collaborationStatus&&t(collaborationStatus)}</small><Icon name="down" size={14}/></summary>
   {collaboration.map(item=><div className={css.member} key={item.botId}><span className={css.avatar} style={{color:item.bot?.color}}>{(item.bot?.name??item.botId).slice(0,1)}</span><div><strong>{item.bot?.name??item.botId}</strong><span>{item.bot?.role}</span><p>{item.assignment}</p></div></div>)}
  </details>}
  {contributions.length>0&&<section className={css.dependencies} data-testid={inline?'inline-collaboration-results':'collaboration-results'}><strong>{t('collaborationResult')}</strong>{contributions.map(item=><button key={item.id} onClick={()=>onNavigate?.(item.id)}><span>{item.owner} · {item.title}</span><small>{t(item.status)}</small><Icon name="forward" size={14}/></button>)}</section>}
  {dependencies.length>0&&<section className={css.dependencies} data-testid={inline?'inline-task-dependencies':'task-dependencies'}><strong>{t('projectDependencies')}</strong>{dependencies.map(item=><button key={item.id} onClick={()=>onNavigate?.(item.id)}><span>{item.title}</span><small>{item.owner} · {t(item.status)}</small><Icon name="forward" size={14}/></button>)}</section>}
 </>
}
function ExecutionDetails(props:ActivityProps){
 const {activity,machine,provider}=props
 return <>
  <TaskRelations {...props}/>
  <details className={css.details}>
   <summary data-chat-disclosure data-testid="execution-records">{t('assistantProcessDetails')}</summary>
   <ol className={css.processEvents} data-testid="execution-events">{activity.events.map(event=><li key={event.status+':'+event.at} data-testid="execution-event" data-status={event.status}><span>{t(activityEventLabel(event.status))}</span><time>{eventTimeFormat.format(event.at)}</time></li>)}</ol>
   <div className={css.environment}><span>{machine?.name} · {provider}</span><span>{machine?.host}{machine?.path?' · '+machine.path:''}</span></div>
  </details>
 </>
}
