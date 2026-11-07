import {clearDisclosures} from './conversation/disclosure'
import {HISTORY_WINDOW,historyRange,historyForTurn,shiftHistory,type ChatHistoryWindow,type HistoryRange} from './conversation/history'
/** Browser adapters used only by the Web demo; native Vapor is not inferred. */
import {scrollingAncestor} from './browser/scrollport'
import {observeChatMotion} from './browser/chat-motion'
import {registerLayoutLock} from './browser/layout-lock'
import {observeProcessMotion} from './browser/process-motion'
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
  host.style.setProperty('--th-viewport-height',height+'px')
  host.style.transform=zoomed?'':`translateY(${viewport?.offsetTop??0}px)`
  onChange(!zoomed&&window.innerHeight-height>120)
 }
 viewport?.addEventListener('resize',update);viewport?.addEventListener('scroll',update);window.addEventListener('resize',update);update()
 return()=>{viewport?.removeEventListener('resize',update);viewport?.removeEventListener('scroll',update);window.removeEventListener('resize',update);host.style.removeProperty('height');host.style.removeProperty('transform');host.style.removeProperty('--th-viewport-height')}
}
const dialogStack:HTMLElement[]=[]
export function trapDialog(dialog:HTMLElement,close:()=>void,options:{focus?:boolean;restoreFocus?:()=>boolean}={}){
 dialogStack.push(dialog)
 const previous=document.activeElement
 const controls=()=>Array.from(dialog.querySelectorAll('button:not(:disabled),[role=button]:not([disabled=true]),textarea,input,[contenteditable=true],[tabindex="0"]')).filter((el):el is HTMLElement=>el instanceof HTMLElement&&el.getClientRects().length>0&&!el.closest('[inert]')&&getComputedStyle(el)?.visibility!=='hidden')
 const handler=(event:KeyboardEvent)=>{if(event.isComposing||dialogStack.at(-1)!==dialog)return;if(event.key==='Escape'){event.preventDefault();event.stopPropagation();close()}else if(event.key==='Tab'){const list=controls(),first=list[0],last=list.at(-1);if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus()}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus()}}}
 document.addEventListener('keydown',handler);if(options.focus!==false)controls()[0]?.focus()
 return()=>{const top=dialogStack.at(-1)===dialog,index=dialogStack.lastIndexOf(dialog);if(index>=0)dialogStack.splice(index,1);document.removeEventListener('keydown',handler);if(top&&options.restoreFocus?.()!==false&&previous instanceof HTMLElement&&previous.isConnected&&(!dialogStack.length||dialogStack.at(-1)!.contains(previous)))previous.focus({preventScroll:true})}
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
export interface ReadingPosition {following:boolean;reading?:{id:string;offset:number}}
export interface ChatReadingStorage {load:(scope:string)=>ReadingPosition|undefined;save:(scope:string,position:ReadingPosition)=>void;flush:()=>void}
const readingPositions=new Map<string,ReadingPosition>()
let readingGeneration=0
export function chatReadingAnchor(scope:string,storage?:ChatReadingStorage){const saved=readingPositions.get(scope)??storage?.load(scope);return saved?.following?undefined:saved?.reading?.id}
export function clearChatReadingPositions(){readingGeneration++;readingPositions.clear();clearDisclosures()}
/** One owner for tail following, explicit navigation and semantic reading anchors. */
export function followChatTranscript(root:HTMLElement,onFollowing:(value:boolean)=>void,onNavigation?:(value:ChatNavigationState)=>void,history?:ChatHistoryWindow,storage?:ChatReadingStorage){
 const viewport=scrollingAncestor(root)
 const noop={load:(_direction:'earlier'|'later')=>{},jump:()=>{},navigateToTurn:(_id:string,_focus=false,_signal?:AbortSignal)=>{},bookmark:():ReadingPosition=>({following:true}),restore:async(_position:ReadingPosition)=>{},revealElement:(_element:HTMLElement,_range?:Range)=>{},refresh:()=>{},dispose:()=>{}}
 if(!viewport)return noop
 const scrollport=viewport
 const generation=readingGeneration
 const layoutLocks=new Set<symbol>()
 const saved=readingPositions.get(root.dataset.readingScope??'')??storage?.load(root.dataset.readingScope??'')
 let following=saved?.following??true,disposed=false,touchY:number|undefined,frame=0,layoutFrame=0,navigating=false,transient=false
 let anchors:{id:string;top:number}[]=[],reading=saved?.reading,lastState='',pendingWindows=0,restoringWindows=0,intent=0
 const releaseMotion=observeChatMotion(root,()=>restoringWindows>0)
 const atTail=()=>!history||history.range().end===history.entries().length
 const changeWindow=async(range:HistoryRange,restoring=true)=>{
  if(!history||disposed)return
  const current=history.range();if(current.start===range.start&&current.end===range.end)return
  pendingWindows++;if(restoring)restoringWindows++;try{await history.render(range)}finally{pendingWindows--;if(restoring)restoringWindows--;if(!disposed)refresh()}
 }
 if(saved)onFollowing(following)
 const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)')?.matches===true
 const pause=()=>{if(following){following=false;onFollowing(false)}}
 const distance=()=>root.getBoundingClientRect().bottom-scrollport.getBoundingClientRect().bottom
 const inset=()=>16+Array.from(root.querySelectorAll<HTMLElement>('[data-chat-sticky]')).reduce((height,node)=>height+node.offsetHeight,0)
 const overflowingQuestion=()=>{const question=root.querySelector<HTMLElement>('[data-question-id]');return question&&question.offsetHeight>scrollport.clientHeight-inset()-24?question:undefined}
 const bookmark=():ReadingPosition=>transient?{following:true}:{following,reading:reading?{...reading}:undefined}
 const sample=()=>{
  frame=0;if(disposed||pendingWindows)return
  const top=scrollport.scrollTop,rect=scrollport.getBoundingClientRect()
  let low=0,high=anchors.length-1,index=0
  while(low<=high){const mid=(low+high)>>1;if(anchors[mid].top<=top+inset()+8){index=mid;low=mid+1}else high=mid-1}
  if(atTail()&&distance()<=24&&anchors.length)index=anchors.length-1
  const current=anchors[index]
  if(current&&!navigating)reading={id:current.id,offset:current.top-top}
  const scope=root.dataset.readingScope;if(scope&&generation===readingGeneration)storage?.save(scope,bookmark())
  const state={activeId:current?.id??'',overflow:root.offsetHeight>scrollport.clientHeight+1,top:rect.top,right:rect.right,width:rect.width,height:rect.height}
  const key=JSON.stringify(state);if(key!==lastState){lastState=key;onNavigation?.(state)}
 }
 const schedule=()=>{if(!frame)frame=requestAnimationFrame(sample)}
 const scrollTail=()=>{if(disposed||!scrollport.clientHeight)return;const question=overflowingQuestion(),bounds=scrollport.getBoundingClientRect();const top=question?scrollport.scrollTop+question.getBoundingClientRect().top-bounds.top-inset():scrollport.scrollTop+root.getBoundingClientRect().bottom-bounds.bottom+12;scrollport.scrollTo({top:Math.max(0,top),behavior:'instant'});schedule()}
 const jump=async(restoring=true)=>{const request=++intent;navigating=false;transient=false;following=true;onFollowing(true);if(history)await changeWindow(historyRange(history.entries().length),restoring);if(disposed||request!==intent)return;scrollTail()}
 const load=async(direction:'earlier'|'later')=>{if(!history||disposed)return;const request=++intent;pause();navigating=false;transient=false;sample();await changeWindow(shiftHistory(history.range(),history.entries().length,direction));if(disposed||request!==intent)return;measure();const control=root.querySelector<HTMLElement>('[data-history-load='+direction+']')??Array.from(root.querySelectorAll<HTMLElement>('[data-turn-id]')).find(node=>node.dataset.turnId===reading?.id);if(document.activeElement===document.body&&control){if(!control.matches('button,[role=button]'))control.tabIndex=-1;control.focus({preventScroll:true})}}
 const measure=()=>{
  layoutFrame=0;if(disposed||pendingWindows)return
  if(history){
   const entries=history.entries(),range=history.range()
   if(!navigating&&reading&&!entries.some(entry=>entry.turnIds.includes(reading!.id))){reading=undefined;following=true;onFollowing(true)}
   if(following&&!atTail()){void jump(false);return}
   if(range.end>entries.length||range.start>=entries.length&&entries.length){void changeWindow(historyForTurn(entries,reading?.id));return}
   if(range.end<entries.length&&range.end-range.start<HISTORY_WINDOW){void changeWindow({start:range.start,end:Math.min(entries.length,range.start+HISTORY_WINDOW)},false);return}
  }
  const origin=root.getBoundingClientRect().top-scrollport.getBoundingClientRect().top+scrollport.scrollTop
  anchors=Array.from(root.querySelectorAll('[data-turn-id]') as Iterable<HTMLElement>).filter(node=>node.getClientRects().length>0).map(node=>({id:node.dataset.turnId!,top:origin+node.getBoundingClientRect().top-root.getBoundingClientRect().top}))
  if(following&&!layoutLocks.size)scrollTail();else if(reading){const anchor=anchors.find(a=>a.id===reading?.id);if(anchor)scrollport.scrollTop=anchor.top-reading.offset;else{const stillMounted=Array.from(root.querySelectorAll<HTMLElement>('[data-turn-id]')).some(node=>node.dataset.turnId===reading?.id);reading=undefined;if(!stillMounted&&!history){following=true;onFollowing(true);scrollTail()}}}
  sample()
 }
 const refresh=()=>{if(!layoutFrame)layoutFrame=requestAnimationFrame(measure)}
 const navigateToTurn=async(id:string,focus=false,signal?:AbortSignal,transientPosition=false)=>{
  if(disposed||signal?.aborted)return
  const request=++intent;pause();navigating=true;transient=transientPosition
  if(history&&!history.entries().some(entry=>entry.turnIds.includes(id))){navigating=false;return}
  if(history&&!history.entries().slice(history.range().start,history.range().end).some(entry=>entry.turnIds.includes(id)))await changeWindow(historyForTurn(history.entries(),id))
  if(disposed||request!==intent||signal?.aborted){if(request===intent)navigating=false;return}
  const target=Array.from(root.querySelectorAll<HTMLElement>('[data-turn-id]')).find(node=>node.dataset.turnId===id);if(!target){navigating=false;return}
  pause();navigating=true
  for(let parent=target.parentElement;parent&&parent!==root;parent=parent.parentElement)if(parent instanceof HTMLDetailsElement&&parent.hasAttribute('data-chat-group')&&!parent.open){parent.open=true}
  measure()
  const anchor=anchors.find(a=>a.id===id);if(!anchor){navigating=false;return}
  const offset=inset();reading={id,offset}
  if(focus){target.tabIndex=-1;target.focus({preventScroll:true})}
  scrollport.scrollTo({top:Math.max(0,anchor.top-offset),behavior:reduced()?'instant':'smooth'});schedule()
 }
 const disclose=(event:Event)=>{if(event.target instanceof Element&&event.target.closest('[data-chat-disclosure]')){navigating=false;pause();if(frame)cancelAnimationFrame(frame);sample()}}
 const wheel=(event:WheelEvent)=>{navigating=false;transient=false;if(event.deltaY<0||event.deltaY>0&&(!!overflowingQuestion()||distance()<event.deltaY-24))pause()}
 const touchstart=(event:TouchEvent)=>{navigating=false;touchY=event.touches[0]?.clientY}
 const touchmove=(event:TouchEvent)=>{const next=event.touches[0]?.clientY;if(next!==undefined&&touchY!==undefined){const movement=touchY-next;if(Math.abs(movement)>2)transient=false;if(movement<-2||movement>2&&(!!overflowingQuestion()||distance()<movement-24))pause()}touchY=next}
 const keydown=(event:KeyboardEvent)=>{
  // An activated button may start a turn jump before the key bubbles here.
  if(event.defaultPrevented||!['ArrowUp','PageUp','Home','ArrowDown','PageDown','End',' '].includes(event.key)||event.target instanceof Element&&event.target.closest('input,textarea,select,[contenteditable=true]'))return
  navigating=false;transient=false
  if(['ArrowUp','PageUp','Home'].includes(event.key)||!!overflowingQuestion()||distance()<100)pause()
 }
 const pointerdown=(event:PointerEvent)=>{navigating=false;if(event.clientX>=scrollport.getBoundingClientRect().right-16)pause()}
 let lastTop=scrollport.scrollTop
 const scroll=()=>{const top=scrollport.scrollTop;if(!layoutLocks.size&&!navigating&&following&&top<lastTop-4&&distance()>24)pause();lastTop=top;if(!layoutLocks.size&&!navigating&&!following&&atTail()&&Math.abs(distance())<=24&&!overflowingQuestion()){following=true;onFollowing(true)}if(frame)cancelAnimationFrame(frame);sample()}
 const observer=new ResizeObserver(refresh);observer.observe(root);observer.observe(scrollport)
 const lock=()=>{const token=Symbol();layoutLocks.add(token);return()=>{layoutLocks.delete(token);if(!disposed)refresh()}}
 const releaseLayoutOwner=registerLayoutLock(root,lock)
 const releaseProcessMotion=observeProcessMotion(root,lock)
 const reveal=(event:Event)=>{
  const request=(event as CustomEvent<{id:string;handled:boolean}>).detail
  const owns=history?history.entries().some(entry=>entry.turnIds.includes(request.id)):anchors.some(anchor=>anchor.id===request.id)
  if(owns){request.handled=true;void navigateToTurn(request.id,true)}
 }
 root.addEventListener('team-chat-reveal',reveal)
 root.addEventListener('click',disclose,true)
 scrollport.addEventListener('wheel',wheel,{passive:true});scrollport.addEventListener('touchstart',touchstart,{passive:true});scrollport.addEventListener('touchmove',touchmove,{passive:true});scrollport.addEventListener('keydown',keydown);scrollport.addEventListener('pointerdown',pointerdown);scrollport.addEventListener('scroll',scroll,{passive:true});window.addEventListener('resize',refresh)
 refresh()
 const persist=()=>{if(generation!==readingGeneration)return;const scope=root.dataset.readingScope;if(scope)storage?.save(scope,bookmark());storage?.flush()}
 window.addEventListener('pagehide',persist)
 const restore=async(position:ReadingPosition)=>{if(position.following){await jump();return}if(!position.reading)return;await navigateToTurn(position.reading.id);if(disposed)return;reading={...position.reading};navigating=false;measure()}
 const revealElement=(element:HTMLElement,range?:Range)=>{pause();navigating=false;const target=element.closest<HTMLElement>('[data-turn-id]');if(!target)return;const bounds=range?.getBoundingClientRect(),top=bounds&&bounds.height>0?bounds.top:element.getBoundingClientRect().top,offset=inset();reading={id:target.dataset.turnId!,offset:target.getBoundingClientRect().top-top+offset};scrollport.scrollTo({top:Math.max(0,scrollport.scrollTop+top-scrollport.getBoundingClientRect().top-offset),behavior:'instant'});schedule()}
 return {load,jump,navigateToTurn,bookmark,restore,revealElement,refresh,dispose:()=>{persist();window.removeEventListener('pagehide',persist);const scope=root.dataset.readingScope;if(scope&&generation===readingGeneration){readingPositions.delete(scope);readingPositions.set(scope,bookmark());if(readingPositions.size>100)readingPositions.delete(readingPositions.keys().next().value!)}disposed=true;intent++;releaseMotion();releaseProcessMotion();releaseLayoutOwner();if(navigating)scrollport.scrollTo({top:scrollport.scrollTop,behavior:'instant'});cancelAnimationFrame(frame);cancelAnimationFrame(layoutFrame);observer.disconnect();root.removeEventListener('team-chat-reveal',reveal);root.removeEventListener('click',disclose,true);scrollport.removeEventListener('wheel',wheel);scrollport.removeEventListener('touchstart',touchstart);scrollport.removeEventListener('touchmove',touchmove);scrollport.removeEventListener('keydown',keydown);scrollport.removeEventListener('pointerdown',pointerdown);scrollport.removeEventListener('scroll',scroll);window.removeEventListener('resize',refresh)}}
}

/** uni-app Web buttons need native keyboard activation on their role host. */
export function activateWebButton(event:KeyboardEvent){
 if(event.key!=='Enter'&&event.key!==' ')return
 event.preventDefault()
 const button=event.currentTarget as HTMLElement
 if(button.getAttribute('disabled')!=='true')button.click()
}

/** The visible transcript owns loading, focus and navigation for its complete timeline. */
export function revealChatTurn(id:string):boolean {
 for(const root of document.querySelectorAll<HTMLElement>('[data-testid=chat-transcript]'))if(root.getClientRects().length){
  const request={id,handled:false};root.dispatchEvent(new CustomEvent('team-chat-reveal',{detail:request}));if(request.handled)return true
 }
 return false
}
