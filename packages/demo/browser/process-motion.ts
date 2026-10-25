import {motionTiming,processEase,seconds} from '../visual/motion'
import {animate,type AnimationPlaybackControlsWithThen} from 'motion'

/** One animation owner for both Web clients; transcript owns reading-position locks. */
export function observeProcessMotion(root:HTMLElement,lock:()=>()=>void){
 interface Entry {open:boolean;height:number;animation?:AnimationPlaybackControlsWithThen;release?:()=>void;revision:number}
 const entries=new Map<HTMLElement,Entry>(),media=matchMedia('(prefers-reduced-motion: reduce)')
 let disposed=false
 const finish=(node:HTMLElement,entry:Entry)=>{entry.animation=undefined;entry.release?.();entry.release=undefined;node.style.removeProperty('height');node.style.removeProperty('opacity');node.style.removeProperty('grid-template-rows');node.style.removeProperty('visibility');node.removeAttribute('data-layout-animating')}
 const bodySize=new ResizeObserver(records=>{for(const record of records){const node=record.target.parentElement,entry=node&&entries.get(node);if(entry?.open&&!entry.animation)entry.height=record.target.scrollHeight}})
 const scan=()=>{
  for(const [node,entry] of entries)if(!root.contains(node)){entry.animation?.stop();finish(node,entry);bodySize.unobserve(node.firstElementChild!);entries.delete(node)}
  for(const node of root.querySelectorAll('[data-testid=turn-activity] .th-disclosure') as Iterable<HTMLElement>){
   const expanded=node.dataset.open==='true',body=node.firstElementChild as HTMLElement|null
   if(!body)continue
   let entry=entries.get(node)
   if(!entry){entry={open:expanded,height:expanded?body.scrollHeight:0,revision:0};entries.set(node,entry);node.dataset.motion='true';bodySize.observe(body);continue}
   if(entry.open===expanded)continue
   const from=entry.animation?node.getBoundingClientRect().height:entry.open?Math.max(entry.height,body.scrollHeight):0
   const fromOpacity=entry.animation?Number.parseFloat(getComputedStyle(node)?.opacity??(entry.open?'1':'0')):entry.open?1:0
   entry.animation?.stop();entry.release?.();entry.release=undefined
   entry.open=expanded;entry.revision++;const revision=entry.revision
   const to=expanded?body.scrollHeight:0
   entry.height=to
   if(media?.matches){finish(node,entry);continue}
   entry.release=lock();node.dataset.layoutAnimating='true';node.style.gridTemplateRows='1fr';node.style.visibility='visible'
   const active=entry
   active.animation=animate(node,{height:[from,to],opacity:[fromOpacity,expanded?1:0]},{duration:seconds(motionTiming.processFold),ease:processEase})
   void Promise.resolve(active.animation).then(()=>{if(!disposed&&active.revision===revision)finish(node,active)})
  }
 }
 const observer=new MutationObserver(scan)
 scan();observer.observe(root,{childList:true,subtree:true,attributes:true,attributeFilter:['data-open']})
 const reduce=()=>{if(media?.matches)for(const [node,entry] of entries){entry.revision++;entry.animation?.stop();finish(node,entry)}}
 media?.addEventListener('change',reduce)
 return()=>{disposed=true;observer.disconnect();bodySize.disconnect();media?.removeEventListener('change',reduce);for(const [node,entry] of entries){entry.revision++;entry.animation?.stop();finish(node,entry);node.removeAttribute('data-motion')}entries.clear()}
}
