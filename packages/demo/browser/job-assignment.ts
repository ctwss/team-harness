/** Match the recorded child reader: measure rendered height, not character count. */
export function observeJobAssignment(root:HTMLElement){
 const viewport=root.querySelector<HTMLElement>('[data-child-assignment]')
 const content=root.querySelector<HTMLElement>('[data-child-assignment-content]')
 const button=root.querySelector<HTMLElement>('[data-child-assignment-toggle]')
 if(!viewport||!content||!button)return ()=>{}
 let disposed=false,frame=0
 const expand=(value:boolean)=>{viewport.setAttribute('data-expanded',String(value));button.setAttribute('aria-expanded',String(value))}
 const measure=()=>{frame=0;if(!disposed)root.toggleAttribute('data-child-overflow',content.offsetHeight>60)}
 const schedule=()=>{if(!frame&&!disposed)frame=requestAnimationFrame(measure)}
 const toggle=()=>expand(viewport.getAttribute('data-expanded')!=='true')
 const focus=()=>{if(root.hasAttribute('data-child-overflow'))expand(true)}
 const resize=new ResizeObserver(schedule),mutations=new MutationObserver(schedule)
 resize.observe(content);mutations.observe(content,{childList:true,subtree:true,characterData:true})
 button.addEventListener('click',toggle);viewport.addEventListener('focusin',focus)
 measure()
 return ()=>{disposed=true;if(frame)cancelAnimationFrame(frame);resize.disconnect();mutations.disconnect();button.removeEventListener('click',toggle);viewport.removeEventListener('focusin',focus)}
}
