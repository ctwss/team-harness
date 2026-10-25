/** Measure rendered lines; keep the same disclosure, resize and focus rules on both Web clients. */
export function observeMessageCollapse(root:HTMLElement){
 const content=root.querySelector('[data-message-content]') as HTMLElement,button=root.querySelector('[data-message-toggle]') as HTMLElement
 const saved=new Map<HTMLElement,string|null>()
 let frame=0,disposed=false
 const restore=()=>{for(const [node,value] of saved){if(value===null)node.removeAttribute('tabindex');else node.setAttribute('tabindex',value)}saved.clear()}
 const measure=()=>{
  frame=0
  if(disposed)return
  restore()
  const line=parseFloat(getComputedStyle(content)!.lineHeight),limit=line*12,long=content.scrollHeight>limit+1
  root.toggleAttribute('data-message-long',long)
  if(!long)root.setAttribute('data-message-expanded','false')
  const expanded=root.getAttribute('data-message-expanded')==='true'
  root.style.setProperty('--message-collapsed-height',limit+'px')
  root.style.setProperty('--message-expanded-height',content.scrollHeight+'px')
  button.setAttribute('aria-expanded',String(expanded))
  if(long&&!expanded){
   const bottom=content.getBoundingClientRect().top+limit
   for(const node of Array.from(content.querySelectorAll('a,button,[role=button],[tabindex]')) as HTMLElement[])if(node.getBoundingClientRect().bottom>bottom){saved.set(node,node.getAttribute('tabindex'));node.tabIndex=-1}
  }
 }
 const schedule=()=>{if(!frame&&!disposed)frame=requestAnimationFrame(measure)}
 // uni-app's dataset is a value projection; writes do not update the DOM attribute used by CSS.
 const toggle=()=>{root.setAttribute('data-message-expanded',String(root.getAttribute('data-message-expanded')!=='true'));measure()}
 button.addEventListener('click',toggle)
 const resize=new ResizeObserver(schedule),mutations=new MutationObserver(schedule)
 resize.observe(content);mutations.observe(content,{childList:true,subtree:true,characterData:true})
 measure()
 return ()=>{disposed=true;if(frame)cancelAnimationFrame(frame);resize.disconnect();mutations.disconnect();button.removeEventListener('click',toggle);restore()}
}
