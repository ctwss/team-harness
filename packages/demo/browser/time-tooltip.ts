import {anchorFloating} from './floating'

/** One delegated tooltip per transcript, even when a long history has many timestamps. */
export function observeTimelineTooltips(root:HTMLElement){
 let anchor:HTMLElement|undefined,panel:HTMLElement|undefined,release:(()=>void)|undefined,timer:ReturnType<typeof setTimeout>|undefined,prior:string|null=null
 const id='timeline-time-'+Math.random().toString(36).slice(2)
 function cancel(){if(timer)clearTimeout(timer);timer=undefined}
 function close(){cancel();release?.();release=undefined;panel?.remove();panel=undefined;if(anchor){if(prior)anchor.setAttribute('aria-describedby',prior);else anchor.removeAttribute('aria-describedby')}anchor=undefined;prior=null}
 function show(node:HTMLElement){
  if(node===anchor&&panel){cancel();return}
  close();if(!root.contains(node))return
  const value=node.dataset.timelineTooltip;if(!value)return
  anchor=node;prior=node.getAttribute('aria-describedby')
  const box=document.createElement('div');panel=box;box.id=id;box.dataset.testid='timeline-time-tooltip';box.className='th-timeline-time-tooltip';box.setAttribute('role','tooltip');box.textContent=value
  const style=getComputedStyle(node);for(const key of ['--surface','--text','--line','--menu-shadow','--th-font'])box.style.setProperty(key,style.getPropertyValue(key))
  document.body.append(box);node.setAttribute('aria-describedby',prior?prior+' '+id:id);release=anchorFloating(node,box,'top')
 }
 function target(event:Event){return event.target instanceof Element?event.target.closest<HTMLElement>('[data-timeline-tooltip]'):null}
 function over(event:PointerEvent){const node=target(event);if(!node||event.pointerType==='touch')return;cancel();timer=setTimeout(()=>show(node),200)}
 function out(event:PointerEvent){const node=target(event);if(!node||event.relatedTarget instanceof Node&&node.contains(event.relatedTarget))return;cancel();if(anchor===node&&!node.contains(document.activeElement))timer=setTimeout(close,120)}
 function focusIn(event:FocusEvent){const node=target(event);if(node)show(node);else if(anchor)close()}
 function focusOut(event:FocusEvent){if(anchor&&event.target===anchor&&!(event.relatedTarget instanceof Node&&anchor.contains(event.relatedTarget)))close()}
 function click(event:MouseEvent){const node=target(event);if(node)show(node)}
 function pointer(event:PointerEvent){if(anchor&&!(event.target instanceof Node&&anchor.contains(event.target)))close()}
 function key(event:KeyboardEvent){if(event.key==='Escape'&&panel){event.preventDefault();event.stopPropagation();close()}}
 const changed=new MutationObserver(()=>{if(!anchor)return;if(!anchor.isConnected||!anchor.dataset.timelineTooltip){close();return}if(panel)panel.textContent=anchor.dataset.timelineTooltip});changed.observe(root,{childList:true,subtree:true,attributes:true,attributeFilter:['data-timeline-tooltip']})
 root.addEventListener('pointerover',over);root.addEventListener('pointerout',out);root.addEventListener('focusin',focusIn);root.addEventListener('focusout',focusOut);root.addEventListener('click',click);document.addEventListener('pointerdown',pointer);document.addEventListener('keydown',key,true)
 return()=>{root.removeEventListener('pointerover',over);root.removeEventListener('pointerout',out);root.removeEventListener('focusin',focusIn);root.removeEventListener('focusout',focusOut);root.removeEventListener('click',click);document.removeEventListener('pointerdown',pointer);document.removeEventListener('keydown',key,true);changed.disconnect();close()}
}
