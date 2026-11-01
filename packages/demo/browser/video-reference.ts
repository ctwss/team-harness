import {anchorFloating,floatingPadding} from './floating'
import {text as t} from '../i18n'
import type {VideoReference} from '../conversation/video-reference'

/** Tooltip only shows recorded local data. All listeners and positioning are released on unmount. */
export function observeVideoReference(root:HTMLElement,tag:VideoReference){
 const trigger=root.querySelector<HTMLElement>('[data-video-reference-trigger]');if(!trigger)return()=>{}
 let panel:HTMLElement|undefined,release:(()=>void)|undefined,openTimer:ReturnType<typeof setTimeout>|undefined,closeTimer:ReturnType<typeof setTimeout>|undefined
 const previous=trigger.getAttribute('aria-describedby'),id='video-reference-'+Math.random().toString(36).slice(2)
 function cancel(){if(openTimer)clearTimeout(openTimer);if(closeTimer)clearTimeout(closeTimer);openTimer=undefined;closeTimer=undefined}
 function close(){cancel();release?.();release=undefined;panel?.remove();panel=undefined;if(previous)trigger!.setAttribute('aria-describedby',previous);else trigger!.removeAttribute('aria-describedby')}
 function show(){
  cancel();if(panel)return
  const box=document.createElement('div');panel=box;box.id=id;box.className='th-video-reference-preview';box.dataset.testid='video-reference-preview';box.dataset.videoReferenceKind=tag.referenceKind;box.setAttribute('role','tooltip')
  for(const key of ['--surface','--surface2','--line','--text','--secondary','--menu-shadow','--th-font'])box.style.setProperty(key,getComputedStyle(root).getPropertyValue(key))
  if(tag.thumbnail){const image=document.createElement('img');image.src=tag.thumbnail;image.alt='';image.addEventListener('error',()=>{image.remove();box.dataset.media='unavailable'},{once:true});box.append(image)}
  else box.dataset.media='unrecorded'
  const content=document.createElement('div'),title=document.createElement('strong'),description=document.createElement('p'),hint=document.createElement('small')
  title.textContent=tag.referenceKind==='template'?tag.title:t(tag.referenceKind==='motion-graphics'?'videoReferenceMotion':'videoReferenceModel')
  description.textContent=tag.referenceKind==='template'?tag.title:t(tag.referenceKind==='motion-graphics'?'videoReferenceMotionHint':'videoReferenceModelHint')
  hint.textContent=t('videoReferenceMock');content.append(title,description,hint);box.append(content)
  box.addEventListener('pointerenter',cancel);box.addEventListener('pointerleave',scheduleClose)
  const topSpace=Math.max(0,Math.floor(root.getBoundingClientRect().top-floatingPadding().top-8)),height=innerWidth<600&&topSpace>=120?Math.min(240,topSpace):Infinity
  if(Number.isFinite(height))box.style.maxHeight=height+'px'
  document.body.append(box);trigger!.setAttribute('aria-describedby',previous?previous+' '+id:id);release=anchorFloating(root,box,'top-start',height)
 }
 function scheduleClose(){cancel();closeTimer=setTimeout(()=>{if(!root.contains(document.activeElement))close()},150)}
 function enter(event:PointerEvent){if(event.pointerType==='touch')return;cancel();openTimer=setTimeout(show,300)}
 function leave(event:PointerEvent){if(event.pointerType==='touch'||event.relatedTarget instanceof Node&&panel?.contains(event.relatedTarget))return;scheduleClose()}
 function focusOut(event:FocusEvent){if(!(event.relatedTarget instanceof Node&&root.contains(event.relatedTarget)))close()}
 function outside(event:PointerEvent){if(!(event.target instanceof Node&&root.contains(event.target))&&!(event.target instanceof Node&&panel?.contains(event.target)))close()}
 function key(event:KeyboardEvent){if(event.key==='Escape'&&panel){event.preventDefault();event.stopPropagation();close()}}
 root.addEventListener('pointerenter',enter);root.addEventListener('pointerleave',leave);root.addEventListener('focusin',show);root.addEventListener('focusout',focusOut);trigger.addEventListener('click',show);document.addEventListener('pointerdown',outside);document.addEventListener('keydown',key,true)
 return()=>{root.removeEventListener('pointerenter',enter);root.removeEventListener('pointerleave',leave);root.removeEventListener('focusin',show);root.removeEventListener('focusout',focusOut);trigger.removeEventListener('click',show);document.removeEventListener('pointerdown',outside);document.removeEventListener('keydown',key,true);close()}
}
