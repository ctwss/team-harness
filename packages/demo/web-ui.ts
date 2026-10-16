/** Browser adapters used only by the Web demo; native Vapor is not inferred. */
/** keyCode 229 covers browsers that clear isComposing on the confirming Enter. */
export function composerShortcut(event:Pick<KeyboardEvent,'key'|'shiftKey'|'ctrlKey'|'metaKey'|'altKey'|'isComposing'|'keyCode'>,draft:string,composing:boolean):'submit'|'context'|undefined{
 if(composing||event.isComposing||event.keyCode===229||event.ctrlKey||event.metaKey||event.altKey)return
 if(event.key==='Enter'&&!event.shiftKey)return 'submit'
 if(event.key==='/'&&!draft)return 'context'
}

export function observeKeyboard(host:HTMLElement,onChange:(open:boolean)=>void){
 const viewport=window.visualViewport
 const update=()=>{
  // Pinch zoom keeps its normal browser behaviour. The keyboard changes the
  // visible origin as well as its height on some mobile browsers.
  const zoomed=viewport!==null&&viewport!==undefined&&viewport.scale!==1
  const height=zoomed?window.innerHeight:viewport?.height??window.innerHeight
  host.style.height=height+'px'
  host.style.transform=zoomed?'':`translateY(${viewport?.offsetTop??0}px)`
  onChange(!zoomed&&window.innerHeight-height>120)
 }
 viewport?.addEventListener('resize',update);viewport?.addEventListener('scroll',update);window.addEventListener('resize',update);update()
 return()=>{viewport?.removeEventListener('resize',update);viewport?.removeEventListener('scroll',update);window.removeEventListener('resize',update);host.style.removeProperty('height');host.style.removeProperty('transform')}
}
export function trapDialog(dialog:HTMLElement,close:()=>void){
 const previous=document.activeElement
 const controls=()=>Array.from(dialog.querySelectorAll('button:not(:disabled),[role=button]:not([disabled=true]),textarea,input,[tabindex="0"]')).filter((el):el is HTMLElement=>el instanceof HTMLElement&&el.getClientRects().length>0)
 const handler=(event:KeyboardEvent)=>{if(event.isComposing)return;if(event.key==='Escape'){event.preventDefault();event.stopPropagation();close()}else if(event.key==='Tab'){const list=controls(),first=list[0],last=list.at(-1);if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus()}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus()}}}
 document.addEventListener('keydown',handler);controls()[0]?.focus()
 return()=>{document.removeEventListener('keydown',handler);if(previous instanceof HTMLElement&&previous.isConnected)previous.focus()}
}
export function observeWebRoute(page:string,changed:(query:{id:string;bot:string;machine:string;snapshot:string;section:string;search:boolean})=>void,left:()=>void=()=>{}){
 const sync=()=>{const [path,search='']=location.hash.slice(1).split('?');const expected='/pages/'+(page==='overview'?'index':page)+'/index';if(path!==expected&&!(page==='overview'&&path==='/')){left();return;}const query=new URLSearchParams(search);changed({id:query.get('id')??'',bot:query.get('bot')??'developer',machine:query.get('machine')??'workstation',snapshot:query.get('snapshot')??'',section:query.get('section')??'',search:query.get('search')==='1'})}
 window.addEventListener('hashchange',sync);sync();return()=>window.removeEventListener('hashchange',sync)
}

export async function copyBrowserText(value:string):Promise<boolean>{
 try{if(navigator.clipboard&&window.isSecureContext){await navigator.clipboard.writeText(value);return true}}catch{/* LAN HTTP uses the local selection fallback below. */}
 const input=document.createElement('textarea'),focus=document.activeElement
 input.value=value;input.style.cssText='position:fixed;opacity:0;pointer-events:none';document.body.append(input);input.select()
 let copied=false
 try{copied=document.execCommand('copy')}catch{copied=false}finally{input.remove();if(focus instanceof HTMLElement)focus.focus({preventScroll:true})}
 return copied
}

export interface ChatNavigationState {activeId:string;overflow:boolean;top:number;right:number;width:number;height:number}
interface ReadingPosition {following:boolean;reading?:{id:string;offset:number}}
const readingPositions=new Map<string,ReadingPosition>()
export function clearChatReadingPositions(){readingPositions.clear()}
/** One owner for tail following, explicit navigation and semantic reading anchors. */
export function followChatTranscript(root:HTMLElement,onFollowing:(value:boolean)=>void,onNavigation?:(value:ChatNavigationState)=>void){
 let viewport=root.parentElement
 while(viewport){if(['auto','scroll'].includes(getComputedStyle(viewport)?.overflowY??''))break;viewport=viewport.parentElement}
 const noop={jump:()=>{},navigateToTurn:(_id:string)=>{},refresh:()=>{},dispose:()=>{}}
 if(!viewport)return noop
 const scrollport=viewport
 const saved=readingPositions.get(root.dataset.readingScope??'')
 let following=saved?.following??true,disposed=false,touchY:number|undefined,frame=0,layoutFrame=0,navigating=false
 let anchors:{id:string;top:number}[]=[],reading=saved?.reading,lastState=''
 if(saved)onFollowing(following)
 const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)')?.matches===true
 const pause=()=>{if(following){following=false;onFollowing(false)}}
 const distance=()=>root.getBoundingClientRect().bottom-scrollport.getBoundingClientRect().bottom
 const sample=()=>{
  frame=0;if(disposed)return
  const top=scrollport.scrollTop,rect=scrollport.getBoundingClientRect()
  let low=0,high=anchors.length-1,index=0
  while(low<=high){const mid=(low+high)>>1;if(anchors[mid].top<=top+24){index=mid;low=mid+1}else high=mid-1}
  if(distance()<=24&&anchors.length)index=anchors.length-1
  const current=anchors[index]
  if(current&&!navigating)reading={id:current.id,offset:current.top-top}
  const state={activeId:current?.id??'',overflow:root.offsetHeight>scrollport.clientHeight+1,top:rect.top,right:rect.right,width:rect.width,height:rect.height}
  const key=JSON.stringify(state);if(key!==lastState){lastState=key;onNavigation?.(state)}
 }
 const schedule=()=>{if(!frame)frame=requestAnimationFrame(sample)}
 const jump=()=>{navigating=false;if(disposed||!scrollport.clientHeight)return;following=true;onFollowing(true);scrollport.scrollTo({top:scrollport.scrollTop+root.getBoundingClientRect().bottom-scrollport.getBoundingClientRect().bottom+12,behavior:'instant'});schedule()}
 const measure=()=>{
  layoutFrame=0;if(disposed)return
  const origin=root.getBoundingClientRect().top-scrollport.getBoundingClientRect().top+scrollport.scrollTop
  anchors=Array.from(root.querySelectorAll('[data-turn-id]') as Iterable<HTMLElement>).map(node=>({id:node.dataset.turnId!,top:origin+node.getBoundingClientRect().top-root.getBoundingClientRect().top}))
  if(following)jump();else if(reading){const anchor=anchors.find(a=>a.id===reading?.id);if(anchor)scrollport.scrollTop=anchor.top-reading.offset;else{reading=undefined;following=true;onFollowing(true);jump()}}
  sample()
 }
 const refresh=()=>{if(!layoutFrame)layoutFrame=requestAnimationFrame(measure)}
 const navigateToTurn=(id:string)=>{
  if(disposed)return
  const anchor=anchors.find(a=>a.id===id);if(!anchor)return
  pause();navigating=true;reading={id,offset:16}
  scrollport.scrollTo({top:Math.max(0,anchor.top-16),behavior:reduced()?'instant':'smooth'});schedule()
 }
 const disclose=(event:Event)=>{if(event.target instanceof HTMLElement&&(event.target as HTMLElement).closest('[data-chat-disclosure]'))pause()}
 const wheel=(event:WheelEvent)=>{navigating=false;if(event.deltaY<0||distance()<event.deltaY-24)pause()}
 const touchstart=(event:TouchEvent)=>{navigating=false;touchY=event.touches[0]?.clientY}
 const touchmove=(event:TouchEvent)=>{const next=event.touches[0]?.clientY;if(next!==undefined&&touchY!==undefined){const movement=touchY-next;if(movement<-2||movement>2&&distance()<movement-24)pause()}touchY=next}
 const keydown=(event:KeyboardEvent)=>{navigating=false;if(['ArrowUp','PageUp','Home'].includes(event.key)||['ArrowDown','PageDown','End'].includes(event.key)&&distance()<100)pause()}
 const pointerdown=(event:PointerEvent)=>{navigating=false;if(event.clientX>=scrollport.getBoundingClientRect().right-16)pause()}
 const scroll=()=>{if(!navigating&&!following&&Math.abs(distance())<=24){following=true;onFollowing(true)}schedule()}
 const observer=new ResizeObserver(refresh);observer.observe(root);observer.observe(scrollport)
 root.addEventListener('click',disclose,true)
 scrollport.addEventListener('wheel',wheel,{passive:true});scrollport.addEventListener('touchstart',touchstart,{passive:true});scrollport.addEventListener('touchmove',touchmove,{passive:true});scrollport.addEventListener('keydown',keydown);scrollport.addEventListener('pointerdown',pointerdown);scrollport.addEventListener('scroll',scroll,{passive:true});window.addEventListener('resize',refresh)
 refresh()
 return {jump,navigateToTurn,refresh,dispose:()=>{const scope=root.dataset.readingScope;if(scope){readingPositions.delete(scope);readingPositions.set(scope,{following,reading});if(readingPositions.size>100)readingPositions.delete(readingPositions.keys().next().value!)}disposed=true;if(navigating)scrollport.scrollTo({top:scrollport.scrollTop,behavior:'instant'});cancelAnimationFrame(frame);cancelAnimationFrame(layoutFrame);observer.disconnect();root.removeEventListener('click',disclose,true);scrollport.removeEventListener('wheel',wheel);scrollport.removeEventListener('touchstart',touchstart);scrollport.removeEventListener('touchmove',touchmove);scrollport.removeEventListener('keydown',keydown);scrollport.removeEventListener('pointerdown',pointerdown);scrollport.removeEventListener('scroll',scroll);window.removeEventListener('resize',refresh)}}
}

/** uni-app Web buttons need native keyboard activation on their role host. */
export function activateWebButton(event:KeyboardEvent){
 if(event.key!=='Enter'&&event.key!==' ')return
 event.preventDefault()
 const button=event.currentTarget as HTMLElement
 if(button.getAttribute('disabled')!=='true')button.click()
}
