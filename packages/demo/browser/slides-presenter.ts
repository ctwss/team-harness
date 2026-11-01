/** One bounded presenter lifecycle for both Web clients. */
export function mountSlidesPresenter(dialog:HTMLDialogElement,scope:string,onMove:(direction:1|-1)=>void,onSelect:(slideId:string)=>boolean,onClose:()=>void){
 const trigger=document.activeElement instanceof HTMLElement?document.activeElement:undefined
 let disposed=false,enteredFullscreen=false,lastWheel=0,lastSlide='',closedByPeer=false,channel:BroadcastChannel|undefined
 try{
  channel=new BroadcastChannel('team-harness-slides-presenter')
  channel.onmessage=event=>{
   const value=event.data
   if(disposed||closedByPeer||!value||typeof value!=='object'||value.scope!==scope)return
   if(value.type==='slide'&&typeof value.slideId==='string'&&value.slideId.length<=200&&onSelect(value.slideId))lastSlide=value.slideId
   else if(value.type==='end'){closedByPeer=true;onClose()}
  }
 }catch{channel=undefined}
 const control=(target:EventTarget|null)=>target instanceof Element&&!!target.closest('[data-presentation-control]')
 const key=(event:KeyboardEvent)=>{
  if(event.key==='Escape'){event.preventDefault();event.stopPropagation();onClose();return}
  const direction=['ArrowRight','ArrowDown','Enter'].includes(event.key)?1:['ArrowLeft','ArrowUp','Backspace','Delete'].includes(event.key)?-1:0
  if(direction){event.preventDefault();event.stopPropagation();onMove(direction)}
 }
 const click=(event:MouseEvent)=>{if(!control(event.target))onMove(1)}
 const context=(event:MouseEvent)=>{if(control(event.target))return;event.preventDefault();onMove(-1)}
 const wheel=(event:WheelEvent)=>{if(Math.abs(event.deltaY)<20)return;event.preventDefault();const now=Date.now();if(now-lastWheel<400)return;lastWheel=now;onMove(event.deltaY>0?1:-1)}
 const fullscreen=()=>{if(document.fullscreenElement===dialog)enteredFullscreen=true;else if(enteredFullscreen&&!disposed)onClose()}
 dialog.addEventListener('keydown',key);dialog.addEventListener('click',click);dialog.addEventListener('contextmenu',context);dialog.addEventListener('wheel',wheel,{passive:false});document.addEventListener('fullscreenchange',fullscreen)
 dialog.showModal();dialog.focus({preventScroll:true})
 if(!document.fullscreenElement&&dialog.requestFullscreen)void dialog.requestFullscreen().then(()=>{if(disposed&&document.fullscreenElement===dialog)void document.exitFullscreen().catch(()=>{})}).catch(()=>{})
 return {
  publish(slideId:string){if(slideId===lastSlide)return;lastSlide=slideId;if(document.hasFocus())channel?.postMessage({type:'slide',scope,slideId})},
  dispose(){
   disposed=true;if(!closedByPeer)channel?.postMessage({type:'end',scope});channel?.close()
   dialog.removeEventListener('keydown',key);dialog.removeEventListener('click',click);dialog.removeEventListener('contextmenu',context);dialog.removeEventListener('wheel',wheel);document.removeEventListener('fullscreenchange',fullscreen)
   if(dialog.open)dialog.close()
   if(document.fullscreenElement===dialog)void document.exitFullscreen().catch(()=>{})
   requestAnimationFrame(()=>{if(trigger?.isConnected)trigger.focus({preventScroll:true})})
  },
 }
}
