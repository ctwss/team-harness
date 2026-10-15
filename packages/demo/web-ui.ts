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
export function observeWebRoute(page:string,changed:(query:{id:string;bot:string;machine:string;snapshot:string})=>void,left:()=>void=()=>{}){
 const sync=()=>{const [path,search='']=location.hash.slice(1).split('?');const expected='/pages/'+(page==='overview'?'index':page)+'/index';if(path!==expected&&!(page==='overview'&&path==='/')){left();return;}const query=new URLSearchParams(search);changed({id:query.get('id')??'',bot:query.get('bot')??'developer',machine:query.get('machine')??'workstation',snapshot:query.get('snapshot')??''})}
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

/** Follow the transcript after layout, without pulling a reader away from older turns. */
export function followChatTranscript(root:HTMLElement,onFollowing:(value:boolean)=>void){
 let viewport=root.parentElement
 while(viewport){const overflow=getComputedStyle(viewport)?.overflowY;if(overflow==='auto'||overflow==='scroll')break;viewport=viewport.parentElement}
 if(!viewport)return {jump:()=>{},dispose:()=>{}}
 const scrollport=viewport
 let following=true,disposed=false,touchY:number|undefined
 const pause=()=>{following=false;onFollowing(false)}
 const jump=()=>{
  if(disposed||!scrollport.clientHeight)return
  following=true;onFollowing(true)
  scrollport.scrollTop+=root.getBoundingClientRect().bottom-scrollport.getBoundingClientRect().bottom+12
 }
 // A reader opening process details owns the viewport until they return to the end.
 const disclose=(event:Event)=>{
  if(!(event.target instanceof Element)||!event.target.closest('[data-chat-disclosure]'))return
  pause()
 }
 const wheel=(event:WheelEvent)=>{if(event.deltaY<0||root.getBoundingClientRect().bottom-scrollport.getBoundingClientRect().bottom<event.deltaY-24)pause()}
 const touchstart=(event:TouchEvent)=>{touchY=event.touches[0]?.clientY}
 const touchmove=(event:TouchEvent)=>{const next=event.touches[0]?.clientY;if(next!==undefined&&touchY!==undefined){const movement=touchY-next;if(movement<-2||movement>2&&root.getBoundingClientRect().bottom-scrollport.getBoundingClientRect().bottom<movement-24)pause()}touchY=next}
 const keydown=(event:KeyboardEvent)=>{if(['ArrowUp','PageUp','Home'].includes(event.key)||['ArrowDown','PageDown','End'].includes(event.key)&&root.getBoundingClientRect().bottom-scrollport.getBoundingClientRect().bottom<100)pause()}
 const pointerdown=(event:PointerEvent)=>{if(event.clientX>=scrollport.getBoundingClientRect().right-16)pause()}
 const scroll=()=>{
  const distance=root.getBoundingClientRect().bottom-scrollport.getBoundingClientRect().bottom
  if(!following&&Math.abs(distance)<=24){following=true;onFollowing(true)}
 }
 const observer=new ResizeObserver(()=>{if(following)jump()})
 observer.observe(root);observer.observe(scrollport)
 root.addEventListener('click',disclose,true)
 scrollport.addEventListener('wheel',wheel,{passive:true})
 scrollport.addEventListener('touchstart',touchstart,{passive:true})
 scrollport.addEventListener('touchmove',touchmove,{passive:true})
 scrollport.addEventListener('keydown',keydown)
 scrollport.addEventListener('pointerdown',pointerdown)
 scrollport.addEventListener('scroll',scroll,{passive:true})
 return {jump,dispose:()=>{disposed=true;observer.disconnect();root.removeEventListener('click',disclose,true);scrollport.removeEventListener('wheel',wheel);scrollport.removeEventListener('touchstart',touchstart);scrollport.removeEventListener('touchmove',touchmove);scrollport.removeEventListener('keydown',keydown);scrollport.removeEventListener('pointerdown',pointerdown);scrollport.removeEventListener('scroll',scroll)}}
}

/** uni-app Web buttons need native keyboard activation on their role host. */
export function activateWebButton(event:KeyboardEvent){
 if(event.key!=='Enter'&&event.key!==' ')return
 event.preventDefault()
 const button=event.currentTarget as HTMLElement
 if(button.getAttribute('disabled')!=='true')button.click()
}
