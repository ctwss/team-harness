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
 const rail=useRef<HTMLDivElement>(null),pointer=useRef(false),buttons=useRef(new Map<number,HTMLButtonElement>())
 const [offset,setOffset]=useState(0),[focused,setFocused]=useState(-1),[preview,setPreview]=useState(-1)
 const active=items.findIndex(item=>item.id===state.activeId)
 const total=items.length*TURN_PITCH+TURN_INSET*2
 const height=Math.min(420,Math.max(0,state.height-64),total)
 const previewId='turn-preview-'+items[0].id
 useLayoutEffect(()=>{
  const node=rail.current
  if(!node||pointer.current||active<0)return
  const center=active*TURN_PITCH+TURN_INSET
  if(center<node.scrollTop+24||center>node.scrollTop+height-24){node.scrollTop=Math.max(0,Math.min(total-height,center-height/2));setOffset(node.scrollTop)}
 },[active,height,total])
 const focus=(index:number)=>{
  const next=Math.max(0,Math.min(items.length-1,index));setFocused(next);setPreview(next)
  if(rail.current)rail.current.scrollTop=Math.max(0,Math.min(total-height,next*TURN_PITCH+TURN_INSET-height/2))
  setOffset(rail.current?.scrollTop??0);requestAnimationFrame(()=>buttons.current.get(next)?.focus())
 }
 const indexes=turnWindow(items.length,offset,height,focused>=0?focused:active)
 return <nav className={css.rail} aria-label={t('turnNavigation')} style={{top:state.top+(state.height-height)/2,left:state.right-36,height}} onPointerEnter={()=>{pointer.current=true}} onPointerLeave={()=>{pointer.current=false;setPreview(focused)}}>
  <div ref={rail} className={css.scroller} style={{height}} data-fade-top={offset>1} data-fade-bottom={offset<total-height-1} onScroll={event=>setOffset(event.currentTarget.scrollTop)}><div style={{height:total,position:'relative'}}>
   {indexes.map(index=><TurnMark key={items[index].id} item={items[index]} index={index} active={active} focused={focused} preview={preview} previewId={previewId} buttons={buttons.current} onPreview={setPreview} onFocus={setFocused} onNavigate={onNavigate} focus={focus}/>)}
  </div></div>
  <TurnTooltip item={items[preview]} id={previewId} top={Math.max(0,Math.min(height-100,preview*TURN_PITCH+TURN_INSET-offset-40))}/>
 </nav>
}

function TurnMark({item,index,active,focused,preview,previewId,buttons,onPreview,onFocus,onNavigate,focus}:{item:TurnSummary;index:number;active:number;focused:number;preview:number;previewId:string;buttons:Map<number,HTMLButtonElement>;onPreview:(value:number)=>void;onFocus:(value:number)=>void;onNavigate:(id:string)=>void;focus:(index:number)=>void}){
 return <button ref={node=>{if(node)buttons.set(index,node);else buttons.delete(index)}} className={css.mark} style={{top:index*TURN_PITCH+TURN_INSET}} aria-label={turnNavigationLabel(item)} aria-current={index===active?'true':undefined} aria-describedby={index===preview?previewId:undefined} tabIndex={index===(focused>=0?focused:Math.max(0,active))?0:-1} onPointerMove={()=>onPreview(index)} onFocus={()=>{onFocus(index);onPreview(index)}} onBlur={()=>{onFocus(-1);onPreview(-1)}} onClick={()=>onNavigate(item.id)} onKeyDown={event=>{
  const target={ArrowUp:index-1,ArrowDown:index+1,Home:0,End:Number.MAX_SAFE_INTEGER}[event.key]
  if(target!==undefined){event.preventDefault();focus(target)}
 }}/>
}
function TurnTooltip({item,id,top}:{item:TurnSummary|undefined;id:string;top:number}){
 return item?<div id={id} role="tooltip" className={css.preview} style={{top}}><strong>{item.prompt||t('turnNavigation')+' '+item.number}</strong><p>{item.response}</p></div>:null
}
