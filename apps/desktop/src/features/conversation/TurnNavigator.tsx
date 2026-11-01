import {createPortal} from 'react-dom'
import {useCallback,useLayoutEffect,useRef,useState} from 'react'
import {Modal,Button} from '@deepseek-ai/dsh-client-ui-primitives'
import type {ChatNavigationState} from '../../../../../packages/demo/web-ui'
import {turnNavigationLabel,turnWindow,TURN_PITCH,TURN_INSET,type TurnSummary} from '../../../../../packages/demo/turn-navigation'
import {text as t} from '../../../../../packages/demo/i18n'
import css from './TurnNavigator.module.css'

type NavigationProps={scope:string;items:TurnSummary[];state?:ChatNavigationState;onNavigate:(id:string)=>void;onLatest:()=>void}
export function TurnNavigator({scope,items,state,onNavigate,onLatest}:NavigationProps){
 const [open,setOpen]=useState(false)
 if(items.length<2||!state)return null
 const wide=state.width>=560
 const entry=document.getElementById('turn-navigation-entry-'+scope)
 return <>
  {!wide&&entry&&createPortal(<button className={css.trigger} aria-label={t('turnNavigation')} aria-haspopup="dialog" aria-expanded={open} onClick={()=>setOpen(true)}>{t('turnNavigation')}</button>,entry)}
  {wide&&state.overflow&&<TurnRail items={items} state={state} onNavigate={onNavigate}/>}
  <TurnList items={items} activeId={state.activeId} open={open&&!wide} onClose={()=>setOpen(false)} onNavigate={onNavigate} onLatest={onLatest}/>
 </>
}

function TurnList({items,activeId,open,onClose,onNavigate,onLatest}:{items:TurnSummary[];activeId:string;open:boolean;onClose:()=>void;onNavigate:(id:string)=>void;onLatest:()=>void}){
 const revealCurrent=useCallback((node:HTMLDivElement|null)=>{
  node?.querySelector<HTMLElement>('[aria-current=true]')?.scrollIntoView({block:'center'})
 },[])
 return <Modal closeLabel={t('close')} open={open} onClose={onClose} title={t('turnNavigation')} className={css.dialog}>
  <div ref={revealCurrent} data-turn-list className={css.list}>{items.map(item=><button key={item.id} aria-current={item.id===activeId?'true':undefined} onClick={()=>{onClose();onNavigate(item.id)}}><small>{turnNavigationLabel(item)}</small><span><strong>{item.prompt}</strong><p>{item.response}</p></span></button>)}</div>
  <Button onClick={()=>{onClose();onLatest()}}>{t('chatLatest')}</Button>
 </Modal>
}

function TurnRail({items,state,onNavigate}:{items:TurnSummary[];state:ChatNavigationState;onNavigate:(id:string)=>void}){
 const rail=useRef<HTMLDivElement>(null),navigation=useRef<HTMLElement>(null),pointer=useRef(false),buttons=useRef(new Map<number,HTMLButtonElement>())
 const [offset,setOffset]=useState(0),[focused,setFocused]=useState(-1),[listOpen,setListOpen]=useState(false)
 const active=items.findIndex(item=>item.id===state.activeId)
 const total=items.length*TURN_PITCH+TURN_INSET*2
 const height=Math.min(window.innerHeight/2,Math.max(0,state.height-64),total)
 const top=state.top+(state.height-height)/2
 useLayoutEffect(()=>{
  const node=rail.current
  if(!node||pointer.current||active<0)return
  const center=active*TURN_PITCH+TURN_INSET
  if(center<node.scrollTop+24||center>node.scrollTop+height-24){node.scrollTop=Math.max(0,Math.min(total-height,center-height/2));setOffset(node.scrollTop)}
 },[active,height,total])
 const focus=(index:number)=>{
  const next=Math.max(0,Math.min(items.length-1,index));setFocused(next)
  if(rail.current)rail.current.scrollTop=Math.max(0,Math.min(total-height,next*TURN_PITCH+TURN_INSET-height/2))
  setOffset(rail.current?.scrollTop??0);requestAnimationFrame(()=>buttons.current.get(next)?.focus())
 }
 const indexes=turnWindow(items.length,offset,height,focused>=0?focused:active)
 return <nav ref={navigation} tabIndex={-1} className={css.rail} aria-label={t('turnNavigation')} style={{top,left:state.right-36,height}} onPointerEnter={()=>{pointer.current=true;setListOpen(true)}} onPointerLeave={event=>{pointer.current=false;if(!event.currentTarget.contains(document.activeElement))setListOpen(false)}} onFocus={()=>setListOpen(true)} onBlur={event=>{if(!event.currentTarget.contains(event.relatedTarget)&&!pointer.current)setListOpen(false)}} onKeyDown={event=>{if(event.key==='Escape'&&listOpen){event.preventDefault();event.stopPropagation();buttons.current.get(active)?.focus();setListOpen(false)}}}>
  <div ref={rail} className={css.scroller} style={{height}} data-fade-top={offset>1} data-fade-bottom={offset<total-height-1} onScroll={event=>setOffset(event.currentTarget.scrollTop)}><div style={{height:total,position:'relative'}}>
   {indexes.map(index=><TurnMark key={items[index].id} item={items[index]} index={index} active={active} focused={focused} buttons={buttons.current} onFocus={setFocused} onNavigate={onNavigate} focus={focus}/>)}
  </div></div>
  {listOpen&&<RailList items={items} active={active} railTop={top} railHeight={height} onNavigate={id=>{onNavigate(id);navigation.current?.focus({preventScroll:true});setListOpen(false)}}/>}
 </nav>
}

function TurnMark({item,index,active,focused,buttons,onFocus,onNavigate,focus}:{item:TurnSummary;index:number;active:number;focused:number;buttons:Map<number,HTMLButtonElement>;onFocus:(value:number)=>void;onNavigate:(id:string)=>void;focus:(index:number)=>void}){
 return <button ref={node=>{if(node)buttons.set(index,node);else buttons.delete(index)}} className={css.mark} style={{top:index*TURN_PITCH+TURN_INSET}} aria-label={turnNavigationLabel(item)} aria-current={index===active?'true':undefined} tabIndex={index===(focused>=0?focused:Math.max(0,active))?0:-1} onFocus={()=>onFocus(index)} onBlur={()=>onFocus(-1)} onClick={()=>onNavigate(item.id)} onKeyDown={event=>{
  const target={ArrowUp:index-1,ArrowDown:index+1,Home:0,End:Number.MAX_SAFE_INTEGER}[event.key]
  if(target!==undefined){event.preventDefault();focus(target)}
 }}/>
}
function RailList({items,active,railTop,railHeight,onNavigate}:{items:TurnSummary[];active:number;railTop:number;railHeight:number;onNavigate:(id:string)=>void}){
 const list=useRef<HTMLDivElement>(null),[offset,setOffset]=useState(0)
 const pitch=33,height=Math.min(window.innerHeight/2,Math.max(0,window.innerHeight-112),items.length*pitch+8),total=items.length*pitch
 const top=Math.max(8-railTop,Math.min((railHeight-height)/2,window.innerHeight-8-railTop-height))
 useLayoutEffect(()=>{
  const node=list.current
  if(!node||active<0)return
  node.scrollTop=Math.max(0,Math.min(total-height,active*pitch-height/2+pitch/2));setOffset(node.scrollTop)
 },[active,height,total])
 const start=Math.max(0,Math.floor(offset/pitch)-2),end=Math.min(items.length,Math.ceil((offset+height)/pitch)+2)
 return <div className={css.railList} style={{top,height}} ref={list} data-testid="turn-rail-list" onScroll={event=>setOffset(event.currentTarget.scrollTop)}><div style={{height:total,position:'relative'}}>
  {items.slice(start,end).map((item,index)=><button key={item.id} style={{top:(start+index)*pitch}} data-turn-rail-id={item.id} aria-label={turnNavigationLabel(item)+' · '+item.prompt} aria-current={start+index===active?'true':undefined} onClick={()=>onNavigate(item.id)}><span>{item.prompt||t('turnNavigation')+' '+item.number}</span></button>)}
 </div></div>
}
