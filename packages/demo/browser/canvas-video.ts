import type {ChatAttachment} from '../attachments'
import {mediaGenerationStatus,type MediaGenerationEvent} from '../conversation/media-generation'
import type {RecordedImageCanvasShape} from '../conversation/image-generation'
import {text} from '../i18n'
import {localFile} from './local-files'
import {snapCanvas,type CanvasGuide} from './image-canvas-snapping'
import type {CanvasShape} from './image-canvas-layout'

export interface CanvasVideoPosition extends RecordedImageCanvasShape {id:string;hidden:boolean;video:true;sizeLocked:true}
interface VideoEntry extends RecordedImageCanvasShape {
 id:string;event:MediaGenerationEvent;node:HTMLDivElement;label:HTMLElement;play:HTMLButtonElement;media?:HTMLVideoElement;raw?:File;url?:string;shapeKey:string;hidden:boolean
}
interface SavedVideo extends CanvasVideoPosition {shapeKey:string;fileKey?:string}
const views=new Map<string,SavedVideo[]>()
let pageActive=true
if(typeof window!=='undefined'){window.addEventListener('pagehide',()=>{views.clear();pageActive=false});window.addEventListener('pageshow',()=>{pageActive=true})}
const shapeKey=(shape:RecordedImageCanvasShape)=>[shape.x,shape.y,shape.width,shape.height].join(',')
const fileKey=(file:ChatAttachment|undefined)=>file?JSON.stringify([file.id,file.name,file.type,file.size]):undefined

function videoGeneratingIcon(doc:Document){
 const ns='http://www.w3.org/2000/svg',icon=doc.createElementNS(ns,'svg'),camera=doc.createElementNS(ns,'path')
 icon.dataset.canvasVideoGeneratingIcon='';icon.setAttribute('viewBox','0 0 24 24');icon.setAttribute('aria-hidden','true');camera.setAttribute('d','M3 5h12a2 2 0 0 1 2 2v2l4-2v10l-4-2v2a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Zm0 2v10h12V7H3Zm14 4v2l2 1v-4l-2 1Z');icon.append(camera);return icon
}

/** A draft-only video shape. It is never persisted as a result or added to canvas history. */
export function mountCanvasVideoPlaceholder(world:HTMLElement,cameraScale:()=>number){
 const doc=world.ownerDocument,node=doc.createElement('div'),label=doc.createElement('span'),icon=videoGeneratingIcon(doc)
 node.className='th-canvas-video th-canvas-video-placeholder';node.dataset.canvasVideoPlaceholder='';node.dataset.canvasVideoPhase='generating';node.setAttribute('role','status');node.setAttribute('aria-label',text('imageCanvasGenerateVideoMock'));label.className='th-canvas-video-label';label.append(icon);node.append(label)
 let current:RecordedImageCanvasShape|undefined
 const paint=()=>{if(!current)return;const scale=cameraScale(),size=Math.min(40/scale,.7*Math.min(current.width,current.height));icon.style.width=icon.style.height=size+'px';node.style.borderWidth=1.5/scale+'px'}
 return {
  update(shape?:RecordedImageCanvasShape){current=shape;if(!shape){node.remove();return}node.style.left=shape.x+'px';node.style.top=shape.y+'px';node.style.width=shape.width+'px';node.style.height=shape.height+'px';if(!node.isConnected)world.append(node);paint()},
  paint,
  dispose(){current=undefined;node.remove()},
 }
}

/** Preview an actual local video; closing releases the player without revoking the canvas-owned URL. */
function previewVideo(doc:Document,url:string,file:ChatAttachment,trigger:HTMLElement,onClose:()=>void){
 const dialog=doc.createElement('dialog'),header=doc.createElement('header'),title=doc.createElement('strong'),close=doc.createElement('button'),video=doc.createElement('video'),status=doc.createElement('p')
 dialog.className='th-canvas-video-preview';dialog.dataset.testid='canvas-video-preview';dialog.setAttribute('role','dialog');dialog.setAttribute('aria-modal','true');dialog.setAttribute('aria-label',file.name)
 title.textContent=file.name;close.type='button';close.textContent='×';close.setAttribute('aria-label',text('close'));video.controls=true;video.playsInline=true;video.preload='metadata';video.src=url;video.setAttribute('aria-label',file.name);status.setAttribute('role','status');video.onerror=()=>{status.textContent=text('imageCanvasVideoLoadFailed')};header.append(title,close);dialog.append(header,video,status);doc.body.append(dialog)
 let disposed=false
 const cleanup=()=>{if(disposed)return;disposed=true;doc.removeEventListener('keydown',key,true);video.pause();video.removeAttribute('src');video.load();dialog.remove();onClose();if(trigger.isConnected)trigger.focus({preventScroll:true})}
 const exit=()=>{if(dialog.open)dialog.close();else cleanup()}
 const key=(event:KeyboardEvent)=>{if(event.key==='Escape'&&dialog.open){event.preventDefault();event.stopPropagation();exit()}}
 close.onclick=exit;dialog.addEventListener('close',cleanup);dialog.addEventListener('cancel',event=>{event.preventDefault();exit()});try{dialog.showModal()}catch{dialog.setAttribute('open','')};doc.addEventListener('keydown',key,true);close.focus({preventScroll:true});return cleanup
}

/** Video objects share the existing canvas camera and history; recorded media stays in its own event. */
export function mountCanvasVideos(stage:HTMLElement,world:HTMLElement,options:{camera:()=>{x:number;y:number;scale:number};canSelect:()=>boolean;canDrag:()=>boolean;hasImages:()=>boolean;selected:()=>ReadonlySet<string>;select:(id:string,additive:boolean)=>void;clear:()=>void;removeSelection:(id:string)=>void;refreshSelection:()=>void;beginChange:()=>()=>void;onChanged:()=>void;targets:()=>CanvasShape[];guides:(values:CanvasGuide[])=>void}){
 const doc=stage.ownerDocument,toolbar=doc.createElement('div'),preview=doc.createElement('button'),download=doc.createElement('button'),remove=doc.createElement('button'),inline=doc.createElement('div'),inlineVideo=doc.createElement('video'),inlineClose=doc.createElement('button'),inlineError=doc.createElement('div'),inlineMessage=doc.createElement('p'),inlineRetry=doc.createElement('button')
 toolbar.className='th-canvas-video-tools';toolbar.dataset.canvasVideoTools='';toolbar.hidden=true;toolbar.setAttribute('role','group');toolbar.setAttribute('aria-label',text('imageCanvasVideoActions'))
 for(const button of [preview,download,remove])button.type='button'
 preview.textContent=text('imageCanvasVideoPreview');preview.dataset.canvasVideoPreview='';download.textContent=text('imageCanvasDownload');download.dataset.canvasVideoDownload='';remove.textContent=text('imageCanvasDelete');remove.dataset.canvasVideoDelete='';toolbar.append(preview,download,remove);toolbar.addEventListener('pointerdown',event=>event.stopPropagation());toolbar.addEventListener('click',event=>event.stopPropagation());stage.append(toolbar)
 inline.className='th-canvas-video-inline';inline.dataset.canvasVideoInline='';inline.hidden=true;inline.setAttribute('role','region');inline.setAttribute('aria-label',text('imageCanvasVideoPlayer'));inlineVideo.controls=true;inlineVideo.playsInline=true;inlineVideo.preload='auto';inlineClose.type=inlineRetry.type='button';inlineClose.textContent='×';inlineClose.dataset.canvasVideoInlineClose='';inlineClose.setAttribute('aria-label',text('imageCanvasVideoClose'));inlineError.className='th-canvas-video-inline-error';inlineError.hidden=true;inlineMessage.textContent=text('imageCanvasVideoLoadFailed');inlineRetry.textContent=text('retry');inlineRetry.dataset.canvasVideoRetry='';inlineError.append(inlineMessage,inlineRetry);inline.append(inlineVideo,inlineError,inlineClose);inline.addEventListener('pointerdown',event=>event.stopPropagation());inline.addEventListener('click',event=>event.stopPropagation());inline.addEventListener('wheel',event=>event.stopPropagation());stage.append(inline)
 let scope='',editable=false,disposed=false,inlineId:string|undefined,inlineTrigger:HTMLElement|undefined,items=new Map<string,VideoEntry>(),closePreview:(()=>void)|undefined,drag:{id:string;pointer:number;startX:number;startY:number;x:number;y:number;moved:boolean;blocked:boolean;commit:()=>void}|undefined
 const selectedItem=()=>options.selected().size===1&&!options.hasImages()?items.get(options.selected().values().next().value!):undefined
 const closeInline=(focus=false)=>{if(!inlineId)return;inlineId=undefined;inline.hidden=true;inlineVideo.pause();inlineVideo.removeAttribute('src');inlineVideo.load();inlineError.hidden=true;const trigger=inlineTrigger;inlineTrigger=undefined;positionToolbar();options.refreshSelection();if(focus&&trigger?.isConnected)trigger.focus({preventScroll:true})}
 const positionInline=()=>{if(!inlineId)return;const item=items.get(inlineId);if(!item||item.hidden||!item.url){closeInline();return}const camera=options.camera();inline.style.left=(camera.x+item.x*camera.scale)+'px';inline.style.top=(camera.y+item.y*camera.scale)+'px';inline.style.width=(item.width*camera.scale)+'px';inline.style.height=(item.height*camera.scale)+'px'}
 const openInline=(item:VideoEntry,trigger:HTMLElement)=>{if(!item.url||item.hidden)return;closePreview?.();closeInline();inlineId=item.id;options.select(item.id,false);inlineTrigger=trigger;inlineVideo.src=item.url;inlineVideo.setAttribute('aria-label',item.event.file?.name??text('imageCanvasVideoTitle'));inlineError.hidden=true;inline.hidden=false;positionInline();positionToolbar();void inlineVideo.play().catch(()=>{});inlineClose.focus({preventScroll:true})}
 inlineClose.onclick=()=>closeInline(true);inlineRetry.onclick=()=>{inlineError.hidden=true;inlineVideo.load();void inlineVideo.play().catch(()=>{})};inlineVideo.onerror=()=>{if(inlineId)inlineError.hidden=false};inlineVideo.onloadeddata=()=>{inlineError.hidden=true}
 const inlineKey=(event:KeyboardEvent)=>{if(event.key!=='Escape'||!inlineId||doc.fullscreenElement)return;const modal=[...doc.querySelectorAll<HTMLElement>('dialog[open], [role=dialog][aria-modal=true]')].some(node=>!node.contains(inline)&&!node.closest('[hidden],[inert],[aria-hidden=true]')&&node.getClientRects().length>0);if(modal)return;event.preventDefault();event.stopPropagation();closeInline(true)}
 const visibility=()=>{if(doc.hidden)closeInline()};doc.addEventListener('keydown',inlineKey,true);doc.addEventListener('visibilitychange',visibility)
 const cancelDrag=()=>{if(!drag)return false;const current=drag,item=items.get(current.id);drag=undefined;options.guides([]);delete stage.dataset.dragging;if(item){item.x=current.x;item.y=current.y;if(item.node.hasPointerCapture(current.pointer))item.node.releasePointerCapture(current.pointer)}paint();options.refreshSelection();return true}
 const save=()=>{if(scope&&pageActive)views.set(scope,[...items.values()].map(item=>({id:item.id,x:item.x,y:item.y,width:item.width,height:item.height,hidden:item.hidden,video:true,sizeLocked:true,shapeKey:item.shapeKey,fileKey:fileKey(item.event.file)})))}
 const positionToolbar=()=>{
  const item=selectedItem();toolbar.hidden=!item||item.hidden||!!drag?.moved||!!inlineId
  if(!item||toolbar.hidden)return
  const camera=options.camera(),left=camera.x+item.x*camera.scale,top=camera.y+item.y*camera.scale,center=left+item.width*camera.scale/2,above=top-toolbar.offsetHeight-12,below=top+item.height*camera.scale+12
  toolbar.style.left=Math.max(4,Math.min(stage.clientWidth-toolbar.offsetWidth-4,center-toolbar.offsetWidth/2))+'px';toolbar.style.top=Math.max(4,Math.min(stage.clientHeight-toolbar.offsetHeight-4,above>=4?above:below))+'px'
  preview.disabled=download.disabled=!item.url;remove.disabled=!editable
 }
 const paint=()=>{for(const item of items.values()){item.node.hidden=item.hidden;item.node.dataset.selected=String(options.selected().has(item.id));item.node.setAttribute('aria-pressed',String(options.selected().has(item.id)));item.node.style.left=item.x+'px';item.node.style.top=item.y+'px';item.node.style.width=item.width+'px';item.node.style.height=item.height+'px';const scale=options.camera().scale,playSize=Math.min(48/scale,.7*Math.min(item.width,item.height));item.play.style.width=item.play.style.height=playSize+'px';const icon=item.label.querySelector<SVGSVGElement>('[data-canvas-video-generating-icon]');if(icon){const size=Math.min(40/scale,.7*Math.min(item.width,item.height));icon.style.width=icon.style.height=size+'px';item.node.style.borderWidth=1.5/scale+'px'}else item.node.style.borderWidth=''}positionInline();positionToolbar()}
 const selectItem=(item:VideoEntry,additive=false)=>{if(!options.canSelect()||item.hidden)return false;options.select(item.id,additive);paint();return true}
 const clearSelection=()=>{const hadSelection=options.selected().size>0;options.clear();closeInline();paint();if(hadSelection)options.refreshSelection();return hadSelection}
 const open=(item:VideoEntry,trigger:HTMLElement)=>{if(!item.url||item.hidden)return;closeInline();closePreview?.();closePreview=previewVideo(doc,item.url,item.event.file!,trigger,()=>{closePreview=undefined})}
 preview.onclick=()=>{const item=selectedItem();if(item)open(item,preview)}
 download.onclick=()=>{const item=selectedItem();if(!item?.url||!item.event.file)return;const link=doc.createElement('a');link.href=item.url;link.download=item.event.file.name;link.click()}
 const hideSelected=()=>{if(!editable)return false;const chosen=[...items.values()].filter(item=>options.selected().has(item.id)&&!item.hidden);closeInline();for(const item of chosen)item.hidden=true;options.clear();paint();return chosen.length>0}
 const removeSelected=()=>{if(!editable||!options.selected().size)return false;const commit=options.beginChange();if(!hideSelected())return false;options.refreshSelection();commit();stage.focus({preventScroll:true});return true}
 remove.onclick=removeSelected
 const release=(item:VideoEntry)=>{if(inlineId===item.id)closeInline();item.media?.pause();if(item.media){item.media.onerror=null;item.media.onloadedmetadata=null;item.media.onloadeddata=null;item.media.removeAttribute('src');item.media.load()}if(item.url)URL.revokeObjectURL(item.url);item.node.remove()}
 const renderMedia=(item:VideoEntry)=>{
  const file=item.event.status==='succeeded'?item.event.file:undefined,raw=file&&localFile(file)
  if(item.raw!==raw){closePreview?.();if(inlineId===item.id)closeInline();if(drag?.id===item.id)cancelDrag();if(item.media){item.media.pause();item.media.onerror=null;item.media.onloadedmetadata=null;item.media.onloadeddata=null;item.media.removeAttribute('src');item.media.load();item.media.remove();item.media=undefined}if(item.url)URL.revokeObjectURL(item.url);delete item.node.dataset.previewState;item.raw=raw;item.url=raw?URL.createObjectURL(raw):undefined
   if(item.url){const video=doc.createElement('video');item.node.dataset.previewState='loading';video.muted=true;video.playsInline=true;video.preload='auto';video.src=item.url;video.setAttribute('aria-hidden','true');video.onloadedmetadata=()=>{try{if(Number.isFinite(video.duration)&&video.duration>0)video.currentTime=Math.min(.1,video.duration/2)}catch{/* The actual preview remains available. */}};video.onloadeddata=()=>{if(items.get(item.id)===item&&item.media===video){item.node.dataset.previewState='ready';item.label.hidden=true;item.play.hidden=false;options.refreshSelection()}};video.onerror=()=>{if(items.get(item.id)===item&&item.media===video){item.node.dataset.previewState='error';item.play.hidden=true;item.label.hidden=false;item.label.textContent=text('imageCanvasVideoLoadFailed');options.refreshSelection()}};item.node.prepend(video);item.media=video}}
  item.node.dataset.canvasVideoState=item.event.status;item.node.dataset.canvasVideoPhase=item.event.canvas?.phase??'';item.node.setAttribute('aria-label',item.event.canvas?.phase==='generating'?text('imageCanvasVideoGenerating'):file?.name??text('imageCanvasVideoTitle'))
  const playable=!!item.url&&item.node.dataset.previewState==='ready';item.play.hidden=!playable;item.label.hidden=playable
  if(item.event.canvas?.phase==='generating')item.label.replaceChildren(videoGeneratingIcon(doc));else item.label.textContent=item.url?(item.node.dataset.previewState==='error'?text('imageCanvasVideoLoadFailed'):text('imageCanvasVideoLoading')):item.event.status==='succeeded'?text('imageCanvasVideoMissing'):mediaGenerationStatus(item.event)
 }
 const add=(event:MediaGenerationEvent):VideoEntry=>{
  const shape=event.canvas!.shape,node=doc.createElement('div'),label=doc.createElement('span'),play=doc.createElement('button');node.className='th-canvas-video';node.dataset.canvasVideoId=event.id;node.tabIndex=0;node.setAttribute('role','button');label.className='th-canvas-video-label';play.className='th-canvas-video-play';play.dataset.canvasVideoPlay='';play.type='button';play.textContent='▶';play.setAttribute('aria-label',text('imageCanvasVideoPlay'));play.hidden=true;node.append(label,play);world.append(node)
  const item:VideoEntry={id:event.id,event,node,label,play,...shape,shapeKey:shapeKey(shape),hidden:false}
  play.onpointerdown=event=>event.stopPropagation();play.onclick=event=>{event.stopPropagation();if(options.canSelect())openInline(item,play)}
  let suppressClick=false
  node.onpointerdown=event=>{if(event.button!==0||drag||!item.url||!editable||!options.canSelect()||event.shiftKey||event.ctrlKey||event.metaKey)return;event.stopPropagation();suppressClick=false;if(!options.selected().has(item.id))selectItem(item);const blocked=!options.canDrag(),commit=options.beginChange();drag={id:item.id,pointer:event.pointerId,startX:event.clientX,startY:event.clientY,x:item.x,y:item.y,moved:false,blocked,commit};node.setPointerCapture(event.pointerId);paint()}
  node.onpointermove=event=>{if(!drag||drag.id!==item.id||drag.pointer!==event.pointerId)return;const camera=options.camera(),dx=(event.clientX-drag.startX)/camera.scale,dy=(event.clientY-drag.startY)/camera.scale;if(Math.hypot(dx*camera.scale,dy*camera.scale)<4&&!drag.moved)return;drag.moved=true;if(drag.blocked)return;stage.dataset.dragging='true';const targets=[...options.targets(),...[...items.values()].filter(other=>other!==item&&!other.hidden).map(({id,x,y,width,height})=>({id,x,y,width,height}))],snapped=snapCanvas([{id:item.id,x:drag.x,y:drag.y,width:item.width,height:item.height}],targets,{x:dx,y:dy},camera.scale);item.x=drag.x+snapped.x;item.y=drag.y+snapped.y;options.guides(snapped.guides);paint();options.onChanged()}
  node.onpointerup=event=>{if(!drag||drag.id!==item.id||drag.pointer!==event.pointerId)return;const current=drag;drag=undefined;options.guides([]);delete stage.dataset.dragging;if(current.moved){if(!current.blocked)current.commit();suppressClick=true}paint();options.refreshSelection();event.stopPropagation()}
  node.onpointercancel=()=>{if(!drag||drag.id!==item.id)return;item.x=drag.x;item.y=drag.y;drag=undefined;options.guides([]);delete stage.dataset.dragging;paint();options.onChanged()}
  node.onclick=event=>{if(suppressClick){suppressClick=false;event.stopPropagation();return}if(selectItem(item,event.shiftKey||event.ctrlKey||event.metaKey))event.stopPropagation()};node.onkeydown=event=>{if(event.target===node&&(event.key==='Enter'||event.key===' ')){event.preventDefault();event.stopPropagation();selectItem(item,event.shiftKey||event.ctrlKey||event.metaKey)}};node.ondblclick=event=>{if(!options.canSelect()||event.shiftKey)return;event.stopPropagation();openInline(item,node)}
  return item
 }
 return {
  update(nextScope:string,events:MediaGenerationEvent[],canEdit:boolean){
   let saved:SavedVideo[]|undefined
   if(scope!==nextScope){cancelDrag();save();closePreview?.();for(const item of items.values())release(item);items.clear();options.clear();scope=nextScope;saved=views.get(scope)}
   if(!canEdit)cancelDrag()
   editable=canEdit;const next=new Map<string,VideoEntry>(),recorded=events.filter(event=>event.mediaType==='video'&&!!event.canvas);let resetHistory=!!saved&&(saved.length!==recorded.length||saved.some(value=>!recorded.some(event=>event.id===value.id&&event.canvas&&shapeKey(event.canvas.shape)===value.shapeKey&&fileKey(event.file)===value.fileKey)))
   events.forEach(event=>{if(event.mediaType!=='video'||!event.canvas)return;const key=shapeKey(event.canvas.shape);let item=items.get(event.id);if(!item){item=add(event);const prior=saved?.find(value=>value.id===event.id&&value.shapeKey===key&&value.fileKey===fileKey(event.file));if(prior)Object.assign(item,{x:prior.x,y:prior.y,width:prior.width,height:prior.height,hidden:prior.hidden})}else{if(fileKey(item.event.file)!==fileKey(event.file))resetHistory=true;if(item.shapeKey!==key){if(drag?.id===item.id)cancelDrag();Object.assign(item,event.canvas.shape);item.shapeKey=key;resetHistory=true}}item.event=event;next.set(event.id,item);renderMedia(item)})
   for(const [id,item] of items)if(!next.has(id)){if(drag?.id===id)cancelDrag();closePreview?.();release(item);options.removeSelection(id);resetHistory=true}
   items=next;paint();return resetHistory
  },
  snapshot():CanvasVideoPosition[]{return [...items.values()].map(({id,x,y,width,height,hidden})=>({id,x,y,width,height,hidden,video:true,sizeLocked:true}))},
  restore(values:CanvasVideoPosition[]){for(const value of values){const item=items.get(value.id);if(item){item.x=value.x;item.y=value.y;item.width=value.width;item.height=value.height;item.hidden=value.hidden;if(item.hidden)options.removeSelection(item.id)}}paint()},
  changed(values:CanvasVideoPosition[]){return values.some(value=>{const item=items.get(value.id);return !!item&&(item.x!==value.x||item.y!==value.y||item.width!==value.width||item.height!==value.height||item.hidden!==value.hidden)})},
  resizableSelections():CanvasShape[]{return [...items.values()].filter(item=>options.selected().has(item.id)&&editable&&!item.hidden&&!inlineId&&!!item.url&&item.node.dataset.previewState==='ready').map(({id,x,y,width,height})=>({id,x,y,width,height}))},
  resize(shape:CanvasShape){const item=items.get(shape.id);if(!editable||!item||!options.selected().has(item.id)||item.hidden||inlineId||!item.url||item.node.dataset.previewState!=='ready')return false;Object.assign(item,{x:shape.x,y:shape.y,width:shape.width,height:shape.height});return true},
  visible(){return [...items.values()].filter(item=>!item.hidden)},selection(){const item=selectedItem();return item&&!item.hidden?item:undefined},selections(){return [...items.values()].filter(item=>options.selected().has(item.id)&&!item.hidden)},select(id:string){const item=items.get(id);return !!item&&selectItem(item)},canRemove(id:string){const item=items.get(id);return !!item&&!item.hidden&&editable},hideSelected,isDragging(){return !!drag?.moved},cancelDrag,clearSelection,removeSelected,paint,save,
  dispose(){if(disposed)return;cancelDrag();save();closeInline();disposed=true;closePreview?.();doc.removeEventListener('keydown',inlineKey,true);doc.removeEventListener('visibilitychange',visibility);inlineVideo.onerror=null;inlineVideo.onloadeddata=null;for(const item of items.values())release(item);items.clear();inline.remove();toolbar.remove()},
 }
}
