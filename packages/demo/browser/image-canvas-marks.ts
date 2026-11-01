import {canvasMarkToken,type CanvasDraftMark} from '../conversation/canvas-mark'
import {text} from '../i18n'

interface ImageBounds {x:number;y:number;width:number;height:number;image:HTMLImageElement;button:HTMLElement;file:{name:string}}
export interface CanvasMarkPort {insert:(mark:CanvasDraftMark)=>boolean;remove:(id:string)=>boolean}
const clamp=(n:number)=>Math.max(0,Math.min(1,n))

/** Image-relative point and region references; the composer owns their lifetime. */
export function mountCanvasMarks(stage:HTMLElement,world:HTMLElement,camera:()=>{scale:number},image:(id:string)=>ImageBounds|undefined,port:()=>CanvasMarkPort|undefined,notice:(message:string)=>void){
 const doc=stage.ownerDocument,layer=doc.createElement('div');layer.className='th-canvas-mark-layer';world.append(layer)
 let scope='',marks:CanvasDraftMark[]=[],draft=''
 const visible=()=>marks.filter(mark=>mark.canvasScope===scope&&draft.includes(canvasMarkToken(mark)))
 const draw=()=>{
  layer.replaceChildren();const zoom=camera().scale
  visible().forEach(mark=>{
   const entry=image(mark.imageId);if(!entry)return
   const left=entry.x+mark.x*entry.width,top=entry.y+mark.y*entry.height,width=mark.width*entry.width,height=mark.height*entry.height
   if(mark.kind==='selection'){const region=doc.createElement('div');region.className='th-canvas-mark-region';region.dataset.canvasMarkRegion=mark.tag.id;region.style.left=left+'px';region.style.top=top+'px';region.style.width=width+'px';region.style.height=height+'px';region.style.borderWidth=(1/zoom)+'px';layer.append(region)}
   const badge=doc.createElement('button');badge.type='button';badge.className='th-canvas-mark-badge';badge.dataset.canvasMarkId=mark.tag.id;badge.textContent=String(mark.tag.index);badge.disabled=!port();badge.setAttribute('aria-label',text(badge.disabled?'imageCanvasMarkName':'imageCanvasMarkRemove').replace('{number}',String(mark.tag.index)));badge.title=badge.getAttribute('aria-label')!;badge.style.left=(left+width)+'px';badge.style.top=(top+height)+'px';badge.style.transform=`translate(-50%,-100%) scale(${1/zoom})`
   badge.onpointerdown=event=>event.stopPropagation();badge.onclick=event=>{event.stopPropagation();if(!port()?.remove(mark.tag.id))notice(text('imageCanvasMarkUnavailable'))};layer.append(badge)
  })
 }
 return {
  update(nextScope:string,nextMarks:CanvasDraftMark[],nextDraft:string){scope=nextScope;marks=nextMarks;draft=nextDraft;draw()},
  refresh:draw,
  create(imageId:string,startX:number,startY:number,endX:number,endY:number){
   const entry=image(imageId),handler=port(),active=visible()
   if(!entry||!handler||!entry.image.complete||!entry.image.naturalWidth||!entry.image.naturalHeight){notice(text('imageCanvasMarkUnavailable'));return false}
   if(active.length>=10){notice(text('imageCanvasMarkLimit'));return false}
   const index=Math.max(0,...active.map(mark=>mark.tag.index??0))+1;if(index>999){notice(text('imageCanvasMarkLimit'));return false}
   const rect=entry.button.getBoundingClientRect();if(!rect.width||!rect.height)return false
   const x1=clamp((startX-rect.left)/rect.width),y1=clamp((startY-rect.top)/rect.height),x2=clamp((endX-rect.left)/rect.width),y2=clamp((endY-rect.top)/rect.height)
   const selection=Math.hypot(endX-startX,endY-startY)/camera().scale>=5&&x1!==x2&&y1!==y2
   const x=selection?Math.min(x1,x2):x1,y=selection?Math.min(y1,y2):y1,width=selection?Math.min(1-x,Math.abs(x2-x1)):0,height=selection?Math.min(1-y,Math.abs(y2-y1)):0
   try{
    const canvas=doc.createElement('canvas'),longest=Math.max(entry.image.naturalWidth,entry.image.naturalHeight),factor=Math.min(256/longest,Math.max(1,64/longest));canvas.width=Math.max(1,Math.round(entry.image.naturalWidth*factor));canvas.height=Math.max(1,Math.round(entry.image.naturalHeight*factor))
    const context=canvas.getContext('2d');if(!context)throw new Error('canvas unavailable')
    context.fillStyle='#fff';context.fillRect(0,0,canvas.width,canvas.height);context.drawImage(entry.image,0,0,canvas.width,canvas.height)
    const original=canvas.toDataURL('image/jpeg',.75),px=x*canvas.width,py=y*canvas.height,w=width*canvas.width,h=height*canvas.height
    context.strokeStyle='#387cff';context.lineWidth=2;context.setLineDash([4,3]);if(selection)context.strokeRect(px,py,w,h);context.setLineDash([])
    const bx=Math.min(canvas.width-8,Math.max(8,px+w)),by=Math.min(canvas.height-8,Math.max(8,py+h));context.fillStyle='#387cff';context.beginPath();context.arc(bx,by,8,0,Math.PI*2);context.fill();context.fillStyle='white';context.font='bold 10px sans-serif';context.textAlign='center';context.textBaseline='middle';context.fillText(String(index),bx,by)
    const markedImage=canvas.toDataURL('image/jpeg',.75),id='canvas-mark-'+(globalThis.crypto?.randomUUID?.()??Date.now()+'-'+Math.random().toString(36).slice(2))
    const left=Math.floor(x*canvas.width),top=Math.floor(y*canvas.height),right=Math.min(canvas.width,Math.ceil((x+width)*canvas.width)),bottom=Math.min(canvas.height,Math.ceil((y+height)*canvas.height))
    const mark:CanvasDraftMark={canvasScope:scope,imageId,kind:selection?'selection':'point',x,y,width,height,tag:{kind:'image-annotation',id,name:text('imageCanvasMarkName').replace('{number}',String(index)),image:original,markedImage,index,...(selection?{bounds:{x:left,y:top,width:right-left,height:bottom-top,imageWidth:canvas.width,imageHeight:canvas.height}}:{}),simulated:true}}
    if(!handler.insert(mark)){notice(text('imageCanvasMarkUnavailable'));return false}
    notice(text('imageCanvasMarkAdded'));return true
   }catch{notice(text('imageCanvasMarkUnavailable'));return false}
  },
  dispose(){layer.remove()},
 }
}
