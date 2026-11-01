import {ProjectIntegration} from './ProjectIntegration'
import {useMotionPreference} from '../../framework/useMotionPreference'
import {text as t} from '../../../../../packages/demo/i18n'
import {CreditNotice} from './CreditNotice'
import {AutomationTrigger} from './AutomationTrigger'
import {readDisclosure,writeDisclosure} from '../../../../../packages/demo/conversation/disclosure'
import {AnimatePresence,motion,useIsPresent} from 'motion/react'
import {lockLayout} from '../../../../../packages/demo/browser/layout-lock'
import {motionTiming,processEase,seconds} from '../../../../../packages/demo/visual/motion'
import {useId,useState,useRef,useLayoutEffect} from 'react'
import {recordedActionId,type RecordedTraceAction,type WorkTraceItem} from '../../../../../packages/demo/model'
import {cardEntries,jobGroupCounts,jobStatusWord,summaryJobTarget,toolIcon,workTraceBlocks,type WorkTraceGroupView} from '../../../../../packages/demo/conversation/work-trace'
import {compactWorkDuration} from '../../../../../packages/demo/conversation/presentation'
import {toolLabel} from '../../../../../packages/demo/conversation/tool-label'
import {toolApprovalLabel,toolCanOpen,toolDisplayStatus,toolShowsActivity} from '../../../../../packages/demo/conversation/tool-presentation'
import {Icon} from '../../ui/Icon'
import {ChatMarkdown} from './ChatMarkdown'
import {JobSummary} from './JobSummary'
import {ConnectorInspection} from './ConnectorInspection'
import {ResourceAccess} from './ResourceAccess'
import {MediaGeneration} from './MediaGeneration'
import {ImageGeneration} from './ImageGeneration'
import {IntegrationRead} from './IntegrationRead'
import {EmailDrafts} from './EmailDrafts'
import {CalendarCards} from './CalendarCards'
import {SlidesCard} from './SlidesCard'
import {MarkdownWriteCard} from './MarkdownWriteCard'
import {PlanCard} from './PlanCard'
import {ScheduledTask} from './ScheduledTask'
import {FeaturePlan} from './FeaturePlan'
import {ShopifyDelete} from './ShopifyDelete'
import {BrowserChoice} from './BrowserChoice'
import {AddonCard} from './AddonCard'
import {QualityAdvice} from './QualityAdvice'
import {SocialSearch} from './SocialSearch'
import {SocialPost} from './SocialPost'
import {MarketingCard} from './MarketingCard'
import {WideResearch} from './WideResearch'
import {projectCardStatus} from '../../../../../packages/demo/conversation/project-card'
import {planToolState} from '../../../../../packages/demo/conversation/plan-card'
import type {WorkCardHandler} from '../../../../../packages/demo/conversation/work-card-action'
import type {MarkdownResource,MarkdownResources} from '../../../../../packages/demo/conversation/markdown-resources'
import css from './Chat.module.css'

function Chevron({open}:{open:boolean}){return <svg data-testid="step-toggle-icon" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d={open?'M3.5 6L8 10.5L12.5 6':'M6 3.5L10.5 8L6 12.5'} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>}
function TerminalIcon(){const uid=useId().replace(/:/g,'');const filter=`r04-filter-${uid}`,paint=`r04-paint-${uid}`;return <svg data-testid="step-tool-icon" width="20" height="20" viewBox="0 0 18 18" fill="none" aria-hidden="true">
 <g filter={`url(#${filter})`}><path d="M2 4.7C2 3.20883 3.20883 2 4.7 2H13.3C14.7912 2 16 3.20883 16 4.7V13.3C16 14.7912 14.7912 16 13.3 16H4.7C3.20883 16 2 14.7912 2 13.3V4.7Z" fill={`url(#${paint})`}/></g>
 <path d="M2.42857 4.7C2.42857 3.44552 3.44552 2.42857 4.7 2.42857H13.3C14.5545 2.42857 15.5714 3.44552 15.5714 4.7V13.3C15.5714 14.5545 14.5545 15.5714 13.3 15.5714H4.7C3.44552 15.5714 2.42857 14.5545 2.42857 13.3V4.7Z" stroke="#B9B9B7" strokeWidth=".857143"/>
 <path d="M5.25 7L7 9L5.25 11" stroke="#535350" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
 <path d="M8.625 11H12" stroke="#535350" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
 <defs>
  <filter id={filter} x="1.5" y="1.5" width="15" height="15" filterUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
   <feFlood floodOpacity="0" result="BackgroundImageFix"/><feBlend mode="normal" in="SourceGraphic" in2="BackgroundImageFix" result="shape"/>
   <feColorMatrix in="SourceAlpha" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0" result="hardAlpha"/><feOffset dx="1" dy="1"/><feGaussianBlur stdDeviation=".25"/><feComposite in2="hardAlpha" operator="arithmetic" k2="-1" k3="1"/><feColorMatrix type="matrix" values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 0.6 0"/><feBlend mode="normal" in2="shape" result="effect1_innerShadow_1527_83555"/>
   <feColorMatrix in="SourceAlpha" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0" result="hardAlpha"/><feOffset dx="-1" dy="-1"/><feGaussianBlur stdDeviation=".25"/><feComposite in2="hardAlpha" operator="arithmetic" k2="-1" k3="1"/><feColorMatrix type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0.08 0"/><feBlend mode="normal" in2="effect1_innerShadow_1527_83555" result="effect2_innerShadow_1527_83555"/>
  </filter>
  <linearGradient id={paint} x1="9" y1="2" x2="9" y2="16" gradientUnits="userSpaceOnUse"><stop stopColor="white" stopOpacity="0"/><stop offset="1" stopOpacity="0.16"/></linearGradient>
 </defs>
</svg>}
function TraceItem({item,state,onOpen}:{item:Extract<WorkTraceItem,{type:'tool'}>;state:WorkTraceGroupView['state'];onOpen:()=>void}){
 const canOpen=toolCanOpen(item),active=toolShowsActivity(item,state),approval=toolApprovalLabel(item),status=toolDisplayStatus(item,state),icon=toolIcon(item)
 const content=<>{icon==='terminal'?<TerminalIcon/>:<span className={css.traceToolIcon} data-testid="step-tool-icon"><Icon name={icon} size={16}/></span>}<span className={css.traceToolTitle} data-testid="step-tool-title">{toolLabel(item)}</span>{active&&<span className={css.traceRunning} data-testid="tool-running-indicator" aria-label={t('running')}/>} {canOpen&&<Icon name="chevron" size={13}/>}</>
 return <div className="th-tool-action">{canOpen?<button type="button" onClick={onOpen} title={t('openTool')} className={css.traceTool} data-step-item-id={item.id} data-tool-status={status} aria-busy={active?'true':'false'}>{content}</button>:<div className={css.traceTool+' th-tool-static'} data-step-item-id={item.id} data-tool-status={status} aria-busy={active?'true':'false'}>{content}</div>}{approval&&<p className="th-tool-approval" data-tool-approval={item.presentation?.approval?.state}>{t(approval)}{item.presentation?.approval?.reason?' · '+item.presentation.approval.reason:''}</p>}</div>
}
function RecordedAction({action,onOpen}:{action:RecordedTraceAction;onOpen:()=>void}){
 const content=<>
  {action.icon==='terminal'?<TerminalIcon/>:action.icon==='browser'?<span className="th-recorded-browser-icon" aria-hidden="true"/>:action.icon==='file'?<span className={css.traceToolIcon}><span className={css.recordedEditIcon}><Icon name="edit" size={12}/></span></span>:<span className={css.traceToolIcon}><Icon name={action.icon==='diagnostics'?'sliders':action.icon} size={16}/></span>}
  <span className={css.traceToolTitle}>{action.title}</span>{action.file&&<span className={css.recordedFile}>{action.file.name} <span>+{action.file.added}</span></span>}
 </>
 return action.detail?<button type="button" className={css.recordedAction+' '+css.recordedActionButton} data-testid="recorded-action" onClick={onOpen}>{content}</button>:<div className={css.recordedAction} data-testid="recorded-action" title="仅回放已观察到的操作名称，未采集完整工具输出">{content}</div>
}
function JobCard({item,onOpen,compact=false}:{item:Extract<WorkTraceItem,{type:'job'}>;onOpen:()=>void;compact?:boolean}){
 return <div className="th-job" data-testid="job-card" data-step-item-id={item.id} data-job-id={item.jobId} data-job-status={item.status} data-compact={compact||undefined} data-recorded-duration={item.durationSeconds!==undefined||undefined}><button type="button" onClick={onOpen} title={item.title}><Icon name={item.kind==='exec'?'terminal':'subagents'} size={16}/><span className="th-job-title">{item.title}{!compact&&item.durationSeconds===undefined&&<small>{item.agent}</small>}</span>{compact?<span className="th-job-status" aria-label={t(jobStatusWord(item.status))} title={t(jobStatusWord(item.status))}><Icon name={item.status==='succeeded'?'check':item.status==='running'?'loader':item.status==='stopped'?'stop':'close'} size={14}/></span>:<span className="th-job-status">{item.status==='succeeded'&&item.durationSeconds!==undefined&&<Icon name="check" size={14}/>} {item.durationSeconds!==undefined&&compactWorkDuration(item.durationSeconds)+' '}{t(jobStatusWord(item.status))}</span>}</button></div>
}
export function WorkTrace({groups,onInspect,cacheKey,onTool,onWorkCard,resources,onResource,onProject}:{onTool?:(id:string)=>void;onWorkCard?:WorkCardHandler;cacheKey?:string;groups:WorkTraceGroupView[];onInspect?:()=>void;resources?:MarkdownResources;onResource?:(resource:MarkdownResource,trigger:HTMLElement)=>void;onProject?:()=>void}){
 const [expanded,setExpanded]=useState(()=>readDisclosure(cacheKey).groups)
 const [jobPages,setJobPages]=useState<Record<string,number>>({})
 if(!groups.length)return null
 return <div className={css.workTrace}>{groups.map(group=><section key={group.id} className={css.traceGroup} data-step-group-id={group.id} data-state={group.state} aria-label={group.title+' · '+group.statusLabel}>
  {workTraceBlocks(group).map(block=>{
   if(block.type==='chat')return <div key={block.id} className={css.traceChat} data-step-item-id={block.id}><CreditNotice notice={block.creditNotice}/><ChatMarkdown text={block.text} resources={resources} onResource={onResource}/></div>
   if(block.type==='status-update')return <p key={block.id} className="th-trace-status" data-testid="trace-status" data-step-item-id={block.id} data-severity={block.severity}>{block.description}</p>
   if(block.type==='card'&&block.kind==='project')return <div key={block.id} data-step-item-id={block.id}><div className={css.traceCard+' '+css.traceProject} data-trace-card={block.kind} data-project-status={block.project?.status}><div className={css.traceCardStatic}><span className={css.traceProjectIcon}><Icon name={block.project?.platform==='mobile'?'mobile':'browser'} size={16}/></span><div className={css.traceProjectCopy}><strong>{block.title}</strong><small>{block.project?projectCardStatus(block.project):block.summary}</small></div>{onProject&&(!block.project||block.project.status==='succeeded'&&!block.project.readOnly)&&<button type="button" className={css.traceProjectOpen} data-testid="trace-project-open" aria-label={t('open')+' '+block.title} onClick={()=>{onInspect?.();onProject()}}>{t('viewProject')}</button>}</div>{block.project?.sourceTitle&&<p className="th-project-source">{t('projectCopiedFrom')} · {block.project.sourceTitle}</p>}{block.project?.platform!=='mobile'&&!!block.project?.features?.length&&<div className="th-project-features"><small>{t('projectFeatures')}</small>{block.project.features.map(feature=><span key={feature}>{feature}</span>)}</div>}{!!block.items?.length&&<ul>{cardEntries(block.items).map(item=><li key={item.key}>{item.text}</li>)}</ul>}</div>{block.action&&<div className={css.traceCardAction} data-testid="trace-card-action"><Icon name="sliders" size={16}/><span>{block.action}</span></div>}</div>
   if(block.type==='card')return block.items?.length?<details key={block.id} className={css.traceCard+' '+css.traceBlueprint} data-step-item-id={block.id} data-trace-card={block.kind}><summary><Icon name="browser" size={16}/><span><strong>{block.title}</strong><small>{block.summary}</small></span><Icon name="down" size={14}/></summary><ul>{cardEntries(block.items).map(item=><li key={item.key}>{item.text}</li>)}</ul></details>:<div key={block.id} className={css.traceCard+' '+css.traceBlueprint} data-step-item-id={block.id} data-trace-card={block.kind}><div className={css.traceCardStatic}><Icon name="browser" size={16}/><span><strong>{block.title}</strong><small>{block.summary}</small></span></div></div>
   if(block.type==='job')return <JobCard key={block.id} item={block} onOpen={()=>{onInspect?.();onTool?.(block.id)}}/>
   if(block.type==='job-group'){
    const open=expanded[block.id]!==false,count=jobGroupCounts(block),pageSize=block.pageSize??5,visible=Math.min(jobPages[block.id]??pageSize,count.total)
    return <div key={block.id} className="th-job-group" data-testid="job-group" data-step-item-id={block.id}><button type="button" className="th-job-group-heading" data-chat-disclosure aria-expanded={open} onClick={()=>{onInspect?.();setExpanded(current=>{const groups={...current,[block.id]:!open};writeDisclosure(cacheKey,{groups});return groups})}}><Icon name="subagents" size={16}/><span>{block.title}</span><small>{count.done} / {count.total}</small>{count.failed>0&&<small className="th-job-group-failed">{t('jobGroupFailed').replace('{count}',String(count.failed))}</small>}<Chevron open={open}/></button>{open&&<div className="th-job-group-body">{onTool&&<button type="button" className="th-job-group-open" onClick={()=>{onInspect?.();onTool(block.id)}}>{t('jobGroupOpen')} <Icon name="chevron" size={14}/></button>}<div className="th-job-group-grid">{block.jobs.slice(0,visible).map(job=><JobCard compact key={job.id} item={job} onOpen={()=>{onInspect?.();onTool?.(job.id)}}/>)}</div>{block.loadState==='loading'?<p role="status">{t('jobGroupLoading')}</p>:block.loadState==='error'?<p role="status">{t('jobGroupLoadFailed')} <button type="button" disabled={!onWorkCard} className="th-job-group-retry" onClick={()=>{onInspect?.();void onWorkCard?.(block.id,{kind:'job-group',childId:block.id,command:'retry'})}}>{t('jobGroupRetry')}</button></p>:count.total===0?<p>{t('jobGroupEmpty')}</p>:null}{!block.loadState&&visible<count.total&&<button type="button" className="th-job-group-more" onClick={()=>setJobPages(current=>({...current,[block.id]:visible+pageSize}))}>{t('jobGroupMore').replace('{loaded}',String(visible)).replace('{total}',String(count.total))}</button>}</div>}</div>
   }
   if(block.type==='job-summary'){const target=summaryJobTarget(group,block.id);return <JobSummary key={block.id} item={block} resources={resources} onResource={onResource} onOpen={target&&onTool?()=>{onInspect?.();onTool(target)}:undefined}/>}
   if(block.type==='connector-inspection')return <ConnectorInspection key={block.id} event={block} onInspect={onInspect}/>
   if(block.type==='resource-access')return <ResourceAccess key={block.id} event={block} onInspect={onInspect}/>
   if(block.type==='media-generation')return <MediaGeneration key={block.id} event={block} onInspect={onInspect} onResource={onResource}/>
   if(block.type==='image-generation')return <ImageGeneration key={block.id} event={block} onInspect={onInspect} onOpen={onTool?()=>onTool(block.id):undefined}/>
   if(block.type==='integration-card')return <IntegrationRead key={block.id} item={block.item} onInspect={onInspect} onOpen={id=>onTool?.(id)}/>
   if(block.type==='slides-card')return <SlidesCard key={block.id} scope={cacheKey} item={block.item} state={group.state} onInspect={onInspect} onOpen={()=>onTool?.(block.item.id)}/>
   if(block.type==='markdown-write-card')return <MarkdownWriteCard key={block.id} item={block.item} state={group.state} onOpen={onTool?()=>{onInspect?.();onTool(block.item.id)}:undefined}/>
   if(block.type==='plan-card')return block.item.output?.kind==='plan'?<PlanCard key={block.id} eventId={block.item.id} output={block.item.output} toolState={planToolState(block.item.status,group.state)} onAction={onWorkCard&&!planToolState(block.item.status,group.state)?(eventId,action)=>{onInspect?.();return onWorkCard(eventId,action)}:undefined} onOpen={onTool?()=>{onInspect?.();onTool(block.item.id)}:undefined}/>:null
   if(block.type==='schedule-card')return block.item.output?.kind==='schedule'?<ScheduledTask key={block.id} eventId={block.item.id} output={block.item.output} compact onAction={onWorkCard?(eventId,action)=>{onInspect?.();return onWorkCard(eventId,action)}:undefined} onOpen={onTool?()=>{onInspect?.();onTool(block.item.id)}:undefined}/>:null
   if(block.type==='automation-card')return block.item.output?.kind==='automation'?<AutomationTrigger key={block.id} output={block.item.output} onOpen={onTool&&toolCanOpen(block.item)?()=>{onInspect?.();onTool(block.item.id)}:undefined}/>:null
   if(block.type==='email-drafts')return <EmailDrafts key={block.id} event={block} onAction={onWorkCard?(eventId,draftId,command)=>{onInspect?.();return onWorkCard(eventId,{kind:'email',childId:draftId,command})}:undefined}/>
   if(block.type==='calendar-cards')return <CalendarCards key={block.id} event={block} onAction={onWorkCard?(eventId,action)=>{onInspect?.();return onWorkCard(eventId,action)}:undefined}/>
   if(block.type==='feature-plan')return <FeaturePlan key={block.id} event={block} onAction={onWorkCard?(eventId,action)=>{onInspect?.();return onWorkCard(eventId,action)}:undefined}/>
   if(block.type==='shopify-delete')return <ShopifyDelete key={block.id} event={block} onAction={onWorkCard?(eventId,action)=>{onInspect?.();return onWorkCard(eventId,action)}:undefined}/>
   if(block.type==='browser-choice')return <BrowserChoice key={block.id} event={block} onAction={onWorkCard?(eventId,action)=>{onInspect?.();return onWorkCard(eventId,action)}:undefined}/>
   if(block.type==='addon-card')return <AddonCard key={block.id} item={block.item} state={group.state} onOpen={onTool?()=>{onInspect?.();onTool(block.item.id)}:undefined}/>
   if(block.type==='quality-advice')return <QualityAdvice key={block.id} event={block} onAction={onWorkCard?(eventId,action)=>{onInspect?.();return onWorkCard(eventId,action)}:undefined}/>
   if(block.type==='social-search')return <SocialSearch key={block.id} event={block} state={group.state} onInspect={onInspect} onResource={onResource}/>
   if(block.type==='social-post')return <SocialPost key={block.id} event={block} onInspect={onInspect} onResource={onResource} onAction={onWorkCard?(eventId,action)=>onWorkCard(eventId,action):undefined}/>
   if(block.type==='project-integration')return <ProjectIntegration key={block.id} event={block} onInspect={onInspect} onAction={onWorkCard} onOpen={onTool?()=>onTool(block.id):undefined}/>
   if(block.type==='marketing')return <MarketingCard key={block.id} event={block} state={group.state} onInspect={onInspect} onAction={onWorkCard}/>
   if(block.type==='wide-research')return <WideResearch key={block.id} event={block} onAction={onWorkCard} onOpen={onTool?()=>{onInspect?.();onTool(block.id)}:undefined}/>
   if(block.type==='recorded-summary'){
    const open=expanded[block.id]===true,active=block.item.status==='running'&&group.state==='running',actions=block.item.observedActions??[]
    return <div key={block.id} className={css.traceBatch+' '+css.recordedBatch} data-step-item-id={block.id} data-tool-status={block.item.status==='running'?group.state:block.item.status}><button type="button" className={css.traceHeaderButton} data-chat-disclosure data-testid="recorded-summary-toggle" aria-expanded={open} onClick={()=>{onInspect?.();setExpanded(current=>{const groups={...current,[block.id]:!open};writeDisclosure(cacheKey,{groups});return groups})}}><span className={css.traceHeader}><span className={css.traceTitle}>{block.title}</span><Chevron open={open}/></span></button>{(open||active)&&actions.map((action,index)=><RecordedAction key={recordedActionId(block.item.id,index)} action={action} onOpen={()=>{onInspect?.();onTool?.(recordedActionId(block.item.id,index))}}/>)}{open&&!actions.length&&<p className={css.recordedSummaryHint}>{t('recordedSummaryHint')}</p>}</div>
   }
   const open=expanded[block.id]===true,visible=open?block.items:block.items.filter(item=>block.visibleIds.includes(item.id))
   return <div key={block.id} className={css.traceBatch} data-tool-batch={block.id}>
    {block.canToggle&&<button type="button" className={css.traceHeaderButton} data-chat-disclosure data-testid="step-group-toggle" aria-label={(block.summary||group.title)+' · '+group.statusLabel} aria-expanded={open} onClick={()=>{onInspect?.();setExpanded(current=>{const groups={...current,[block.id]:!open};writeDisclosure(cacheKey,{groups});return groups})}}>
     <span className={css.traceHeader} data-testid="step-group-header"><span className={css.traceTitle} data-testid="step-group-title">{block.summary||group.title}</span><Chevron open={open}/></span>
    </button>}
    <AnimatePresence initial={false} mode="wait">{visible.length>0&&<TraceSlice key={visible.map(item=>item.id).join(':')} items={visible} state={group.state} onTool={id=>{onInspect?.();onTool?.(id)}}/>}</AnimatePresence>
   </div>
  })}
 </section>)}</div>
}


function TraceSlice({items,state,onTool}:{items:Extract<WorkTraceItem,{type:'tool'}>[];state:WorkTraceGroupView['state'];onTool:(id:string)=>void}){
 const ref=useRef<HTMLDivElement>(null),release=useRef<(()=>void)|undefined>(undefined),present=useIsPresent(),reduced=useMotionPreference()
 const finish=()=>{release.current?.();release.current=undefined}
 useLayoutEffect(()=>{ref.current?.toggleAttribute('inert',!present);if(reduced)finish();return finish},[present,reduced])
 const folded=ref.current?.closest('.th-disclosure[data-open=false]')!==null&&ref.current!==null
 const duration=reduced||folded?0:seconds(present?motionTiming.traceEnter:motionTiming.traceExit)
 return <motion.div ref={ref} className={css.traceItems} data-trace-slice data-trace-motion={present?'enter':'exit'} aria-hidden={!present||undefined} initial={{opacity:.2,y:6,height:0}} animate={{opacity:1,y:0,height:'auto'}} exit={{opacity:0,y:-6,height:0}} transition={{duration,ease:processEase,height:{duration:reduced||folded?0:seconds(motionTiming.traceLayout)}}} style={{overflow:'hidden'}} onAnimationStart={()=>{finish();if(ref.current)release.current=lockLayout(ref.current)}} onAnimationComplete={finish}>{items.map(item=><TraceItem key={item.id} item={item} state={state} onOpen={()=>onTool(item.id)}/>)}</motion.div>
}
