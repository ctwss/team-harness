import {useMotionPreference} from '../../framework/useMotionPreference'
import {text as t} from '../../../../../packages/demo/i18n'
import {readDisclosure,writeDisclosure} from '../../../../../packages/demo/conversation/disclosure'
import {AnimatePresence,motion,useIsPresent} from 'motion/react'
import {lockLayout} from '../../../../../packages/demo/browser/layout-lock'
import {motionTiming,processEase,seconds} from '../../../../../packages/demo/visual/motion'
import {useId,useState,useRef,useLayoutEffect} from 'react'
import type {WorkTraceItem} from '../../../../../packages/demo/model'
import {visibleTraceItems,type WorkTraceGroupView} from '../../../../../packages/demo/conversation/work-trace'
import {Icon} from '../../ui/Icon'
import css from './Chat.module.css'

function CheckGlyph(){return <svg data-testid="step-status-glyph" width="9" height="9" viewBox="0 0 7 5" fill="none" style={{color:'var(--icon-tertiary)'}} aria-hidden="true"><path d="M5.83333 0.5L2.16667 4.16667L0.5 2.5" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round"/></svg>}
function Chevron({open}:{open:boolean}){return <svg data-testid="step-toggle-icon" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d={open?'M3.5 6L8 10.5L12.5 6':'M6 3.5L10.5 8L6 12.5'} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>}
function Loading(){return <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="5.5" fill="none" stroke="currentColor" strokeOpacity=".25" strokeWidth="2"/><path d="M8 2.5A5.5 5.5 0 0 1 13.5 8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/></svg>}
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
function TraceItem({item,state,onOpen}:{item:WorkTraceItem;state:WorkTraceGroupView['state'];onOpen:()=>void}){
 if(item.type==='chat')return <p className={css.traceChat} data-step-item-id={item.id}>{item.text}</p>
 return <button type="button" onClick={onOpen} title={t('openTool')} className={css.traceTool} data-step-item-id={item.id} data-tool-status={item.status==='running'?state:item.status} aria-busy={state==='running'&&item.status==='running'?'true':'false'}>{item.tool==='terminal'?<TerminalIcon/>:<span className={css.traceToolIcon} data-testid="step-tool-icon"><Icon name={item.tool==='file'?'tasks':item.tool==='team'?'team':'browser'} size={18}/></span>}<span className={css.traceToolTitle} data-testid="step-tool-title">{item.title}</span><Icon name="chevron" size={13}/></button>
}
export function WorkTrace({groups,onInspect,cacheKey,onTool}:{onTool?:(id:string)=>void;cacheKey?:string;groups:WorkTraceGroupView[];onInspect?:()=>void}){
 const [expanded,setExpanded]=useState(()=>readDisclosure(cacheKey).groups)
 if(!groups.length)return null
 return <div className={css.workTrace}>{groups.map(group=>{
  const open=expanded[group.id]===true,visible=visibleTraceItems(group,open)
  const header=<div className={css.traceHeader} data-testid="step-group-header">
   {group.state==='completed'?<span className={css.traceStatusDone} data-testid="step-status-indicator" aria-hidden="true"><CheckGlyph/></span>:<span className={css.traceStatusActive} data-testid="step-status-indicator" aria-hidden="true">{group.state==='running'?<Loading/>:<Icon name="info" size={16}/>}</span>}
   <span className={css.traceTitle} data-testid="step-group-title">{group.title}</span>
   {group.canToggle&&<span className={css.traceChevron}><Chevron open={open}/></span>}
  </div>
  return <section key={group.id} className={css.traceGroup} data-step-group-id={group.id} data-state={group.state} aria-label={group.title+' · '+group.statusLabel}>
   {group.canToggle?<button type="button" className={css.traceHeaderButton} data-chat-disclosure data-testid="step-group-toggle" aria-label={group.title+' · '+group.statusLabel} aria-expanded={open?'true':'false'} onClick={()=>{onInspect?.();setExpanded(current=>{const groups={...current,[group.id]:!open};writeDisclosure(cacheKey,{groups});return groups})}}>{header}</button>:header}
   <div className={css.traceRail} data-testid="step-timeline-rail"><span data-testid="step-timeline-line"/></div>
   <AnimatePresence initial={false} mode="wait">{visible.length>0&&<TraceSlice key={visible.map(item=>item.id).join(':')} items={visible} state={group.state} onTool={id=>{onInspect?.();onTool?.(id)}}/>}</AnimatePresence>
  </section>
 })}
</div>
}


function TraceSlice({items,state,onTool}:{items:WorkTraceItem[];state:WorkTraceGroupView['state'];onTool:(id:string)=>void}){
 const ref=useRef<HTMLDivElement>(null),release=useRef<(()=>void)|undefined>(undefined),present=useIsPresent(),reduced=useMotionPreference()
 const finish=()=>{release.current?.();release.current=undefined}
 useLayoutEffect(()=>{ref.current?.toggleAttribute('inert',!present);if(reduced)finish();return finish},[present,reduced])
 const folded=ref.current?.closest('.th-disclosure[data-open=false]')!==null&&ref.current!==null
 const duration=reduced||folded?0:seconds(present?motionTiming.traceEnter:motionTiming.traceExit)
 return <motion.div ref={ref} className={css.traceItems} data-trace-slice data-trace-motion={present?'enter':'exit'} aria-hidden={!present||undefined} initial={{opacity:.2,y:6,height:0}} animate={{opacity:1,y:0,height:'auto'}} exit={{opacity:0,y:-6,height:0}} transition={{duration,ease:processEase,height:{duration:reduced||folded?0:seconds(motionTiming.traceLayout)}}} style={{overflow:'hidden'}} onAnimationStart={()=>{finish();if(ref.current)release.current=lockLayout(ref.current)}} onAnimationComplete={finish}>{items.map(item=><TraceItem key={item.id} item={item} state={state} onOpen={()=>onTool(item.id)}/>)}</motion.div>
}
