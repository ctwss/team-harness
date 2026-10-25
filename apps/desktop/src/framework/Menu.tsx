import {useMotionPreference} from './useMotionPreference'
import {useEffect,useLayoutEffect,useRef,useState,type ComponentProps,type RefObject} from 'react'
import {createPortal} from 'react-dom'
import {autoUpdate,useFloating} from '@floating-ui/react'
import {AnimatePresence,motion,useIsPresent} from 'motion/react'
import type {Menu as HarnessMenu,MenuEntry} from '@deepseek-ai/dsh-client-ui-primitives/src/Menu.tsx'
import {isBehindModal} from '@deepseek-ai/dsh-client-ui-primitives/src/useModalLayer.ts'
import {observeComposition} from '@deepseek-ai/dsh-client-ui-primitives/src/keyboard-composition.ts'
import {IconCheckOutlineRegular} from '@deepseek-ai/dsh-client-ui-primitives/src/icons/index.tsx'
import {floatingMiddleware} from '../../../../packages/demo/browser/floating'
import {motionTiming,processEase,seconds} from '../../../../packages/demo/visual/motion'
import css from './Overlay.module.css'

// This platform face exposes the product's actual menu contract. Nested trees and
// host-owned virtual anchors remain upstream capabilities, not silent fallbacks.
export type ProductMenuEntry=MenuEntry extends infer E?E extends {label:unknown}?Omit<E,'submenu'>&{submenu?:never}:E:never
type Props=Pick<ComponentProps<typeof HarnessMenu>,'open'|'anchor'|'children'|'selectedId'|'selectedIds'|'onSelect'|'onClose'|'align'|'side'|'portal'|'dense'|'compact'|'autoFocus'|'selection'|'className'|'listClassName'>&{items?:readonly ProductMenuEntry[]}
const rowSelector='button:not(:disabled):is([role="menuitem"],[role="menuitemcheckbox"],[role="menuitemradio"])'

export function Menu({anchor,className,open,...props}:Props){
 const root=useRef<HTMLSpanElement>(null)
 return <span ref={root} className={[css.anchor,className].filter(Boolean).join(' ')}>{anchor}<AnimatePresence>{open&&<MenuLayer key="menu" {...props} anchorRef={root}/>}</AnimatePresence></span>
}

function MenuLayer({anchorRef,items=[],children,selectedId,selectedIds,onSelect,onClose,align='start',side='bottom',portal=false,dense=false,compact=false,autoFocus=false,selection='check',listClassName}:Omit<Props,'anchor'|'className'|'open'>&{anchorRef:RefObject<HTMLSpanElement>}){
 const present=useIsPresent(),reduced=useMotionPreference(),list=useRef<HTMLDivElement>(null)
 const close=useRef(onClose),focused=useRef(false),triggerRef=useRef<HTMLElement|null>(null)
 const [positioned,setPositioned]=useState(false)
 useLayoutEffect(()=>{close.current=onClose},[onClose])
 const {refs,floatingStyles,placement,isPositioned}=useFloating({open:present,placement:`${side}-${align}`,strategy:'fixed',middleware:floatingMiddleware(),whileElementsMounted:present?autoUpdate:undefined})
 useLayoutEffect(()=>{refs.setReference(anchorRef.current)},[refs,anchorRef])
 useLayoutEffect(()=>{
  const panel=list.current,anchor=anchorRef.current
  if(!panel||!anchor)return
  const restore=()=>{const trigger=triggerRef.current,focus=document.activeElement;if(trigger?.isConnected&&!isBehindModal(trigger)&&(focus===document.body||focus===null||panel.contains(focus)))trigger.focus({preventScroll:true})}
  panel.toggleAttribute('inert',!present)
  if(!present){restore();return}
  const active=document.activeElement
  const trigger=active instanceof HTMLElement&&anchor.contains(active)?active:anchor.querySelector<HTMLElement>('button:not(:disabled)')
  triggerRef.current=trigger
  const composition=observeComposition(document)
  let walk=-1
  const keyboard=(event:KeyboardEvent)=>{
   if(event.defaultPrevented||composition.guards(event)||event.ctrlKey||event.altKey||event.metaKey||isBehindModal(anchor))return
   const foreground=[...document.querySelectorAll('[role="menu"], [role="dialog"][aria-modal="true"]')].at(-1)
   if(foreground!==panel)return
   const focused=document.activeElement,inside=panel.contains(focused),anchored=anchor.contains(focused)||inside
   if(event.key==='Escape'&&!event.shiftKey){event.preventDefault();if(!event.repeat)close.current();return}
   if(!anchored)return
   const rows=[...panel.querySelectorAll<HTMLButtonElement>(rowSelector)]
   if(event.key==='Tab'){
    if(event.shiftKey){event.preventDefault();close.current();return}
    if(inside){if(focused instanceof HTMLElement&&focused.matches(rowSelector)){event.preventDefault();focused.click()}return}
    if(rows[0]){event.preventDefault();rows[0].focus();walk=0}return
   }
   // Textbox cursor keys retain their editing meaning; Down enters the options.
   if(focused instanceof HTMLInputElement&&event.key!=='ArrowDown')return
   if(!['ArrowDown','ArrowUp','Home','End'].includes(event.key)||!rows.length)return
   event.preventDefault()
   const index=rows.findIndex(row=>row===focused),from=index<0?walk:index
   walk=event.key==='Home'?0:event.key==='End'?rows.length-1:from<0?(event.key==='ArrowDown'?0:rows.length-1):(from+(event.key==='ArrowDown'?1:-1)+rows.length)%rows.length
   rows[walk]?.focus()
  }
  const pointer=(event:PointerEvent)=>{if(event.target instanceof Node&&!anchor.contains(event.target)&&!panel.contains(event.target))close.current()}
  const blur=()=>{if(document.activeElement instanceof HTMLIFrameElement)close.current()}
  document.addEventListener('keydown',keyboard,true);document.addEventListener('pointerdown',pointer);window.addEventListener('blur',blur)
  return()=>{
   composition.dispose();document.removeEventListener('keydown',keyboard,true);document.removeEventListener('pointerdown',pointer);window.removeEventListener('blur',blur)
   // Unmounts also release focus, but after React restores its commit-time
   // selection. Retained exits restore in the next layout effect above.
   queueMicrotask(()=>{if(!panel.isConnected)restore()})
  }
 },[anchorRef,autoFocus,present])
 useLayoutEffect(()=>{
  if(!present){focused.current=false;return}
  if(positioned&&autoFocus&&!focused.current){focused.current=true;list.current?.querySelector<HTMLElement>('input:not(:disabled),'+rowSelector)?.focus({preventScroll:true})}
 },[present,positioned,autoFocus])
 useLayoutEffect(()=>{if(isPositioned)setPositioned(true)},[isPositioned])
 useEffect(()=>{
  if(!present)return
  const closeOnRoute=()=>close.current()
  window.addEventListener('hashchange',closeOnRoute)
  return()=>window.removeEventListener('hashchange',closeOnRoute)
 },[present])
 const renderEntry=(entry:ProductMenuEntry)=>{
  if('type' in entry)return entry.type==='separator'?<div key={entry.id} role="separator" className={css.separator}/>:<div key={entry.id} role="presentation" className={css.label}>{entry.text}</div>
  const selected=entry.id===selectedId||selectedIds?.includes(entry.id)
  return <button key={entry.id} type="button" role="menuitem" className={css.item} data-selected={selected?selection:undefined} data-danger={entry.danger||undefined} disabled={entry.disabled} aria-keyshortcuts={entry.shortcut?.aria} onClick={()=>onSelect?.(entry.id)}>{entry.icon&&<span className={css.itemIcon}>{entry.icon}</span>}<span className={css.itemLabel}>{entry.label}</span>{entry.shortcut&&<span className={css.shortcut} aria-hidden="true">{entry.shortcut.keys.join(' ')}</span>}{selected&&selection==='check'&&<IconCheckOutlineRegular size={14} className={css.check}/>}</button>
 }
 const offset=placement.startsWith('top')?4:-4
 const panel=<div ref={refs.setFloating} style={{...floatingStyles,visibility:positioned?'visible':'hidden'}} className={css.floating} data-placement={placement} data-overlay-state={present?'open':'exiting'} aria-hidden={!present||undefined}>
  <motion.div ref={list} role={present?'menu':undefined} className={[css.menu,dense&&css.dense,compact&&css.compact,listClassName].filter(Boolean).join(' ')} initial={reduced?false:{opacity:0,y:offset,scale:.98}} animate={{opacity:1,y:0,scale:1}} exit={{opacity:0,y:reduced?0:offset,scale:reduced?1:.98}} transition={{duration:reduced?0:seconds(motionTiming.menu),ease:processEase}} style={{transformOrigin:placement.startsWith('top')?'bottom':'top'}} onClick={event=>event.stopPropagation()}><div className={css.viewport}>{items.map(renderEntry)}{children}</div></motion.div>
 </div>
 return portal?createPortal(panel,document.body):panel
}
