import type {StructuredSlideElement} from '../conversation/structured-slide'
import {text} from '../i18n'
import {canCropSlideImage,normalizeSlideCrop,resizeSlideCropFrame,resizeSlideCropImage,slideCropFromRects,slideCropImageRect,type CropBounds,type CropHandle,type CropInsets,type CropRect} from '../conversation/slide-crop-geometry'

const record=(value:unknown):value is Record<string,unknown>=>!!value&&typeof value==='object'&&!Array.isArray(value)
const copy=<T>(value:T):T=>JSON.parse(JSON.stringify(value)) as T
const clamp=(value:number,min:number,max:number)=>Math.max(min,Math.min(value,max))
const handles:CropHandle[]=['nw','n','ne','e','se','s','sw','w']
const valueAt=(rect:CropRect,handle:CropHandle)=>({x:handle.includes('w')?rect.x:handle.includes('e')?rect.x+rect.width:rect.x+rect.width/2,y:handle.includes('n')?rect.y:handle.includes('s')?rect.y+rect.height:rect.y+rect.height/2})
const cursor=(handle:CropHandle)=>handle==='n'||handle==='s'?'ns-resize':handle==='e'||handle==='w'?'ew-resize':handle==='ne'||handle==='sw'?'nesw-resize':'nwse-resize'

/** Draft crop geometry is local until Apply; pointer cancellation and Escape discard the draft. */
export function mountSlideImageCrop(host:HTMLElement,size:[number,number],element:StructuredSlideElement,apply:(next:StructuredSlideElement)=>Promise<boolean>,onClose:(restore:boolean)=>void){
 if(!canCropSlideImage(element))throw new Error('图片无法裁剪')
 const doc=host.ownerDocument,overlay=doc.createElement('div'),full=doc.createElement('img'),windowBox=doc.createElement('div'),clipped=doc.createElement('img'),controls=doc.createElement('div'),cancel=doc.createElement('button'),save=doc.createElement('button'),status=doc.createElement('span')
 overlay.className='th-slide-crop-overlay';overlay.dataset.slideCropOverlay='';overlay.tabIndex=-1;overlay.setAttribute('role','region');overlay.setAttribute('aria-label',text('slidesCropTitle'));full.className='th-slide-crop-full';windowBox.className='th-slide-crop-frame';clipped.className='th-slide-crop-image';controls.className='th-slide-crop-controls';status.setAttribute('role','status')
 full.alt='';full.draggable=false;clipped.alt='';clipped.draggable=false;windowBox.append(clipped);cancel.type='button';cancel.textContent=text('cancel');cancel.dataset.slideCropCancel='';save.type='button';save.textContent=text('slidesCropApply');save.dataset.slideCropApply='';controls.append(status,cancel,save);overlay.append(full,windowBox)
 let bounds=copy(element.bounds) as CropBounds,image=slideCropImageRect(bounds,record(element.crop)?element.crop as Partial<CropInsets>:{}),alive=true,busy=false,imageState:'loading'|'loaded'|'error'='loading',drag:{pointer:number;mode:'frame'|'image'|'move';handle?:CropHandle;x:number;y:number;bounds:CropBounds;image:CropRect;scale:number}|undefined
 const points:{node:HTMLButtonElement;mode:'frame'|'image';handle:CropHandle}[]=[]
 ;(['image','frame'] as const).forEach(mode=>handles.forEach(handle=>{const button=doc.createElement('button');button.type='button';button.className='th-slide-crop-handle';button.dataset.slideCropHandle=handle;button.dataset.slideCropMode=mode;button.setAttribute('aria-label',text(mode==='frame'?'slidesCropFrameHandle':'slidesCropImageHandle')+' '+handle);button.style.cursor=cursor(handle);overlay.append(button);points.push({node:button,mode,handle})}))
 host.append(overlay);doc.body.append(controls)
 const metrics=()=>{const width=host.clientWidth,height=host.clientHeight,scale=Math.min(width/size[0],height/size[1]);return {scale,left:(width-size[0]*scale)/2,top:(height-size[1]*scale)/2}}
 const frameRect=()=>({x:bounds[0],y:bounds[1],width:bounds[2],height:bounds[3]})
 const place=(node:HTMLElement,rect:CropRect,scale:number,left:number,top:number)=>Object.assign(node.style,{left:(left+rect.x*scale)+'px',top:(top+rect.y*scale)+'px',width:(rect.width*scale)+'px',height:(rect.height*scale)+'px'})
 const render=()=>{
  if(!alive)return;const {scale,left,top}=metrics();if(!scale)return
  place(full,image,scale,left,top);place(windowBox,frameRect(),scale,left,top)
  Object.assign(clipped.style,{left:((image.x-bounds[0])*scale)+'px',top:((image.y-bounds[1])*scale)+'px',width:(image.width*scale)+'px',height:(image.height*scale)+'px'})
  const fit=record(element.fit)&&['fill','contain','cover'].includes(String(element.fit.mode))?String(element.fit.mode):'cover';full.style.objectFit=fit;clipped.style.objectFit=fit
  points.forEach(({node,mode,handle})=>{const point=valueAt(mode==='frame'?frameRect():image,handle);node.style.left=(left+point.x*scale)+'px';node.style.top=(top+point.y*scale)+'px';node.disabled=busy||imageState!=='loaded'})
  save.disabled=busy||imageState!=='loaded';cancel.disabled=busy;status.textContent=imageState==='loaded'?'':text(imageState==='error'?'slidesCropUnavailable':'slidesCropLoading')
  const hostRect=host.getBoundingClientRect(),view=doc.defaultView,viewportWidth=view?.innerWidth??doc.documentElement.clientWidth,viewportHeight=view?.innerHeight??doc.documentElement.clientHeight,frameLeft=hostRect.left+left+bounds[0]*scale,frameTop=hostRect.top+top+bounds[1]*scale,frameRight=frameLeft+bounds[2]*scale,frameBottom=frameTop+bounds[3]*scale,panelWidth=controls.offsetWidth,panelHeight=controls.offsetHeight,above=frameTop-8,below=viewportHeight-frameBottom-8
  let panelLeft=clamp(frameLeft,8,Math.max(8,viewportWidth-panelWidth-8)),panelTop=below>=panelHeight?frameBottom+8:above>=panelHeight?frameTop-panelHeight-8:clamp(above>below?frameTop-panelHeight-8:frameBottom+8,8,Math.max(8,viewportHeight-panelHeight-8))
  if(above<panelHeight&&below<panelHeight){if(frameLeft>=panelWidth+8)panelLeft=frameLeft-panelWidth-8;else if(viewportWidth-frameRight>=panelWidth+8)panelLeft=frameRight+8;panelTop=clamp(frameTop,8,Math.max(8,viewportHeight-panelHeight-8))}
  controls.style.left=panelLeft+'px';controls.style.top=panelTop+'px'
 }
 const close=(restore=true)=>{if(!alive)return;alive=false;doc.removeEventListener('keydown',keys,true);doc.defaultView?.removeEventListener('scroll',render,true);doc.defaultView?.removeEventListener('resize',render);observer.disconnect();overlay.remove();controls.remove();onClose(restore)}
 const update=(mode:'frame'|'image'|'move',handle:CropHandle|undefined,dx:number,dy:number,startBounds:CropBounds,startImage:CropRect)=>{
  if(mode==='frame'&&handle)bounds=resizeSlideCropFrame(startBounds,startImage,handle,dx,dy)
  else if(mode==='image'&&handle)image=resizeSlideCropImage(startBounds,startImage,handle,dx,dy)
  else if(mode==='move')image={...startImage,x:clamp(startImage.x+dx,startBounds[0]+startBounds[2]-startImage.width,startBounds[0]),y:clamp(startImage.y+dy,startBounds[1]+startBounds[3]-startImage.height,startBounds[1])}
  render()
 }
 const start=(event:PointerEvent,mode:'frame'|'image'|'move',handle?:CropHandle)=>{if(event.button!==0||busy||imageState!=='loaded')return;event.preventDefault();event.stopPropagation();const {scale}=metrics();if(!scale)return;drag={pointer:event.pointerId,mode,handle,x:event.clientX,y:event.clientY,bounds:copy(bounds),image:copy(image),scale};overlay.setPointerCapture(event.pointerId)}
 windowBox.onpointerdown=event=>start(event,'move')
 points.forEach(({node,mode,handle})=>{node.onpointerdown=event=>start(event,mode,handle);node.onkeydown=event=>{if(busy||imageState!=='loaded'||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key))return;event.preventDefault();event.stopPropagation();const n=event.shiftKey?10:1,dx=event.key==='ArrowLeft'?-n:event.key==='ArrowRight'?n:0,dy=event.key==='ArrowUp'?-n:event.key==='ArrowDown'?n:0;update(mode,handle,dx,dy,copy(bounds),copy(image))}})
 overlay.onpointermove=event=>{if(!drag||drag.pointer!==event.pointerId)return;update(drag.mode,drag.handle,(event.clientX-drag.x)/drag.scale,(event.clientY-drag.y)/drag.scale,drag.bounds,drag.image)}
 const end=(event:PointerEvent)=>{if(!drag||drag.pointer!==event.pointerId)return;if(event.type==='pointercancel'){bounds=drag.bounds;image=drag.image;render()}drag=undefined;if(overlay.hasPointerCapture(event.pointerId))overlay.releasePointerCapture(event.pointerId)}
 overlay.onpointerup=end;overlay.onpointercancel=end
 const submit=()=>{if(!alive||busy||imageState!=='loaded')return;const next=copy(element),crop=normalizeSlideCrop(slideCropFromRects(bounds,image));next.bounds=copy(bounds);if(Object.values(crop).every(value=>Math.abs(value)<1e-8))delete next.crop;else next.crop=crop;busy=true;render();void apply(next).then(ok=>{if(!alive)return;if(ok)close();else{busy=false;render()}}).catch(()=>{if(alive){busy=false;render()}})}
 const keys=(event:KeyboardEvent)=>{if(busy)return;if(event.key==='Escape'){event.preventDefault();event.stopPropagation();close()}else if(event.key==='Enter'&&event.target instanceof Element&&!event.target.closest('button')){event.preventDefault();event.stopPropagation();submit()}}
 cancel.onclick=()=>close();save.onclick=submit;full.onload=()=>{imageState=full.naturalWidth>0?'loaded':'error';render()};full.onerror=()=>{imageState='error';render()};full.src=String(element.src);clipped.src=String(element.src);doc.addEventListener('keydown',keys,true)
 const observer=new ResizeObserver(render);observer.observe(host);doc.defaultView?.addEventListener('scroll',render,true);doc.defaultView?.addEventListener('resize',render);render();overlay.focus({preventScroll:true})
 return {dispose:()=>close(false)}
}
