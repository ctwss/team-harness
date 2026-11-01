/** Shared image-viewer gestures; all coordinates are local to the preview, never the source file. */
export function mountImagePreviewGestures(canvas:HTMLElement,image:HTMLImageElement,onScale:(scale:number)=>void){
 const points=new Map<number,{x:number;y:number}>()
 let scale=1,x=0,y=0,input:'guess'|'mouse'|'trackpad'='guess',drag:{x:number;y:number}|undefined,pinch:{distance:number;scale:number;x:number;y:number;cx:number;cy:number}|undefined
 const clamp=(value:number)=>Math.max(.1,Math.min(10,value))
 const paint=()=>{image.style.transform=`translate(${x}px, ${y}px) scale(${scale})`;image.style.cursor=points.size===1?'grabbing':scale!==1?'grab':'default'}
 function resize(value:number,clientX?:number,clientY?:number){
  const next=clamp(value);if(next===scale)return
  if(clientX!==undefined&&clientY!==undefined){const rect=canvas.getBoundingClientRect(),ratio=next/scale;x=x*ratio+(clientX-rect.left-rect.width/2)*(1-ratio);y=y*ratio+(clientY-rect.top-rect.height/2)*(1-ratio)}
  scale=next;paint();onScale(scale)
 }
 function begin(){
  const values=[...points.values()]
  if(values.length===1){drag={x:values[0].x-x,y:values[0].y-y};pinch=undefined}
  else if(values.length>=2){const [a,b]=values;const distance=Math.hypot(a.x-b.x,a.y-b.y);drag=undefined;pinch=distance?{distance,scale,x,y,cx:(a.x+b.x)/2,cy:(a.y+b.y)/2}:undefined}
  else {drag=undefined;pinch=undefined}
  paint()
 }
 function down(event:PointerEvent){
  if(event.button!==0||points.size>=2)return
  event.preventDefault();points.set(event.pointerId,{x:event.clientX,y:event.clientY})
  try{canvas.setPointerCapture(event.pointerId)}catch{/* A cancelled pointer may already have been released. */}
  begin()
 }
 function move(event:PointerEvent){
  if(!points.has(event.pointerId))return
  event.preventDefault();points.set(event.pointerId,{x:event.clientX,y:event.clientY})
  const values=[...points.values()]
  if(values.length===1&&drag){x=values[0].x-drag.x;y=values[0].y-drag.y;paint()}
  else if(values.length===2&&pinch){
   const [a,b]=values,rect=canvas.getBoundingClientRect(),cx=(a.x+b.x)/2,cy=(a.y+b.y)/2,next=clamp(pinch.scale*Math.hypot(a.x-b.x,a.y-b.y)/pinch.distance),ratio=next/pinch.scale
   x=pinch.x*ratio+(pinch.cx-rect.left-rect.width/2)*(1-ratio)+cx-pinch.cx
   y=pinch.y*ratio+(pinch.cy-rect.top-rect.height/2)*(1-ratio)+cy-pinch.cy
   const changed=next!==scale;scale=next;paint();if(changed)onScale(scale)
  }
 }
 function up(event:PointerEvent){if(!points.delete(event.pointerId))return;try{if(canvas.hasPointerCapture(event.pointerId))canvas.releasePointerCapture(event.pointerId)}catch{}begin()}
 function wheel(event:WheelEvent){
  if(!event.deltaX&&!event.deltaY)return
  event.preventDefault()
  if(event.deltaX&&event.deltaY||input==='guess'&&event.deltaX)input='trackpad'
  else if(input==='guess'&&event.deltaY)input='mouse'
  if(!event.ctrlKey&&!event.metaKey&&input==='trackpad'){x-=event.deltaX;y-=event.deltaY;paint();return}
  if(!event.deltaY)return
  const dx=Math.abs(event.deltaX),dy=Math.abs(event.deltaY),smooth=event.deltaMode===WheelEvent.DOM_DELTA_PIXEL&&(dx>0&&dy/dx<4||dy<50)
  const factor=smooth?Math.exp(Math.max(-2,Math.min(2,-event.deltaY*.01))):event.deltaY>0?1/1.2:1.2
  resize(scale*factor,event.clientX,event.clientY)
 }
 canvas.addEventListener('pointerdown',down);canvas.addEventListener('pointermove',move);canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);canvas.addEventListener('wheel',wheel,{passive:false});paint()
 return {
  setScale(value:number){if(Number.isFinite(value))resize(value)},
  reset(){x=0;y=0;scale=1;paint();onScale(scale)},
  dispose(){canvas.removeEventListener('pointerdown',down);canvas.removeEventListener('pointermove',move);canvas.removeEventListener('pointerup',up);canvas.removeEventListener('pointercancel',up);canvas.removeEventListener('wheel',wheel);for(const id of points.keys())try{if(canvas.hasPointerCapture(id))canvas.releasePointerCapture(id)}catch{}points.clear();image.style.removeProperty('transform');image.style.removeProperty('cursor')}
 }
}
