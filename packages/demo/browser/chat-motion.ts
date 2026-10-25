import {motionTiming,processEasing} from '../visual/motion'

/** Animate newly arriving content only; history and existing streamed text stay still. */
export function observeChatMotion(root:HTMLElement,restoring:()=>boolean=()=>false){
 const seen=new WeakSet<Element>(),animations=new Set<Animation>()
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const selector='[data-user-message],[data-assistant-message],[data-testid=turn-completion],[data-task-result],[data-testid=development-card],[data-streaming=true] :is(p,h1,h2,h3,li,pre)'
 const animate=(node:HTMLElement)=>{
  if(reduced?.matches||!node.getClientRects().length||node.closest('[inert]')||getComputedStyle(node)?.visibility==='hidden')return
  const textBlock=node.matches('p,h1,h2,h3,li,pre')
  const animation=node.animate(textBlock?[{opacity:.35},{opacity:1}]:[{opacity:0,transform:'translateY(6px)'},{opacity:1,transform:'translateY(0)'}],{duration:textBlock?motionTiming.textBlock:motionTiming.messageEnter,easing:processEasing})
  animations.add(animation);animation.finished.then(()=>animations.delete(animation),()=>animations.delete(animation))
 }
 const scan=(container:HTMLElement,initial=false)=>{
  const nodes=[...(container.matches(selector)?[container]:[]),...container.querySelectorAll(selector)]
  for(const node of nodes as HTMLElement[]){
   if(seen.has(node))continue
   seen.add(node)
   if(!restoring()&&(!initial||node.closest('[data-state=streaming]')))animate(node)
  }
 }
 scan(root,true)
 const observer=new MutationObserver(records=>{for(const record of records)for(const node of record.addedNodes)if(node instanceof HTMLElement)scan(node)})
 observer.observe(root,{childList:true,subtree:true})
 const stop=()=>{for(const animation of animations)animation.cancel();animations.clear()}
 const preference=()=>{if(reduced?.matches)stop()}
 reduced?.addEventListener('change',preference)
 return()=>{observer.disconnect();reduced?.removeEventListener('change',preference);stop()}
}
