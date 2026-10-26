/** The two clients share keyboard behavior; each keeps its native tab rendering. */
export function navigateResourceTabs(event:{target:EventTarget|null;currentTarget:EventTarget|null;key:string;preventDefault:()=>void}){
 if(!(event.target instanceof HTMLElement)||!(event.currentTarget instanceof HTMLElement)||event.target.getAttribute('role')!=='tab')return
 const tabs=Array.from(event.currentTarget.querySelectorAll<HTMLElement>('[role=tab]')),index=tabs.indexOf(event.target)
 const next=event.key==='ArrowRight'?(index+1)%tabs.length:event.key==='ArrowLeft'?(index+tabs.length-1)%tabs.length:event.key==='Home'?0:event.key==='End'?tabs.length-1:undefined
 if(next!==undefined&&tabs[next]){event.preventDefault();tabs[next].click();tabs[next].focus();requestAnimationFrame(focusResourceTab)}
}
export function focusResourceTab(){
 const tab=Array.from(document.querySelectorAll<HTMLElement>('[data-resource-tab][aria-selected=true]')).find(node=>!node.closest('[inert],[aria-hidden=true]'))
 tab?.focus({preventScroll:true})
}
