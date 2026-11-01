import {anchorFloating} from './floating'

/** Dismiss a native details menu on outside interaction or Escape. */
export function observeDetailsMenu(node:HTMLDetailsElement):()=>void {
 let frame=0
 const pointer=(event:PointerEvent)=>{if(node.open&&event.target instanceof Node&&!node.contains(event.target))node.open=false}
 const key=(event:KeyboardEvent)=>{if(node.open&&event.key==='Escape'){event.preventDefault();event.stopPropagation();node.open=false;(node.querySelector('summary') as HTMLElement|null)?.focus({preventScroll:true})}}
 const blur=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>{if(node.open&&!node.contains(document.activeElement))node.open=false})}
 document.addEventListener('pointerdown',pointer);node.addEventListener('keydown',key);node.addEventListener('focusout',blur)
 return()=>{cancelAnimationFrame(frame);document.removeEventListener('pointerdown',pointer);node.removeEventListener('keydown',key);node.removeEventListener('focusout',blur)}
}
/** Place a native details popover only while it is open and release all observers on removal. */
export function observeFloatingDetails(node:HTMLDetailsElement,panelSelector:string,maxHeight=240):()=>void {
 let release:(()=>void)|undefined
 const toggle=()=>{release?.();release=undefined;const trigger=node.querySelector('summary') as HTMLElement|null,panel=node.querySelector(panelSelector) as HTMLElement|null;if(node.open&&trigger&&panel)release=anchorFloating(trigger,panel,'bottom-end',maxHeight)}
 const dismiss=observeDetailsMenu(node)
 node.addEventListener('toggle',toggle)
 return()=>{node.removeEventListener('toggle',toggle);release?.();dismiss()}
}
