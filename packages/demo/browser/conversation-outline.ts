import {scrollingAncestor} from './scrollport'
/** Own only the disclosure and its list scroll; transcript navigation stays in followChatTranscript. */
export function bindConversationOutline(menu: HTMLDetailsElement) {
 const list=menu.querySelector('nav'),summary=menu.querySelector('summary')
 if(!list||!summary)return ()=>{}
 const scrollport=scrollingAncestor(menu)
 const fit=()=>{
  if(!menu.open)return
  const bottom=Math.min(scrollport?.getBoundingClientRect().bottom??innerHeight,window.visualViewport?window.visualViewport.offsetTop+window.visualViewport.height:innerHeight)
  list.style.maxHeight=Math.max(0,Math.min(360,bottom-summary.getBoundingClientRect().bottom-12))+'px'
 }
 const toggle=()=>{
  if(!menu.open)return
  fit()
  const current=list.querySelector('[aria-current]') as HTMLElement|null
  if(current)list.scrollTop+=current.getBoundingClientRect().top-list.getBoundingClientRect().top-list.clientHeight/2+current.offsetHeight/2
 }
 const outside=(event:PointerEvent)=>{if(menu.open&&!menu.contains(event.target as Node))menu.open=false}
 const escape=(event:KeyboardEvent)=>{
  if(event.key!=='Escape'||!menu.open)return
  event.preventDefault();event.stopPropagation();menu.open=false;summary.focus({preventScroll:true})
 }
 const blur=(event:FocusEvent)=>{if(menu.open&&event.relatedTarget instanceof Node&&!menu.contains(event.relatedTarget))menu.open=false}
 menu.addEventListener('toggle',toggle);menu.addEventListener('keydown',escape);menu.addEventListener('focusout',blur)
 document.addEventListener('pointerdown',outside);window.addEventListener('resize',fit);window.visualViewport?.addEventListener('resize',fit)
 const observer=new ResizeObserver(fit);if(scrollport)observer.observe(scrollport)
 return ()=>{observer.disconnect();menu.removeEventListener('toggle',toggle);menu.removeEventListener('keydown',escape);menu.removeEventListener('focusout',blur);document.removeEventListener('pointerdown',outside);window.removeEventListener('resize',fit);window.visualViewport?.removeEventListener('resize',fit)}
}
