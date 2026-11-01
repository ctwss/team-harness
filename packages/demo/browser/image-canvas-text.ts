import {imageTextSignature,type RecordedImageText} from '../conversation/image-text'
import {text} from '../i18n'

interface Bounds {x:number;y:number;width:number;height:number;naturalWidth:number;naturalHeight:number;raw:File;ocr?:RecordedImageText}
interface Camera {x:number;y:number;scale:number}
interface TextEdit {index:number;text:string}
interface Draft {signature:string;fileIdentity:number;edits:TextEdit[];editing?:{index:number;value:string}}
const retained=new Map<string,Draft>()
const fileIdentities=new WeakMap<File,number>()
let nextIdentity=0,pageActive=true
const fileIdentity=(file:File)=>{let id=fileIdentities.get(file);if(id===undefined){id=++nextIdentity;fileIdentities.set(file,id)}return id}
if(typeof window!=='undefined'){window.addEventListener('pagehide',()=>{retained.clear();pageActive=false});window.addEventListener('pageshow',()=>{pageActive=true})}

/** Edits are local annotations over explicit mock OCR; the original image is never rewritten. */
export function mountCanvasText(stage:HTMLElement,world:HTMLElement,camera:()=>Camera,bounds:(id:string)=>Bounds|undefined,onExit:(restoreFocus:boolean)=>void,onNotice:(message:string)=>void){
 const doc=stage.ownerDocument,layer=doc.createElement('div'),panel=doc.createElement('div'),title=doc.createElement('strong'),summary=doc.createElement('span'),cancel=doc.createElement('button'),apply=doc.createElement('button')
 layer.className='th-canvas-text-layer';layer.dataset.canvasTextLayer='';layer.hidden=true;world.append(layer)
 panel.className='th-canvas-text-panel';panel.dataset.canvasTextPanel='';panel.setAttribute('role','group');panel.setAttribute('aria-label',text('imageCanvasEditText'));panel.hidden=true
 title.textContent=text('imageCanvasEditText')+' · '+text('imageCanvasTextMock');cancel.type=apply.type='button';cancel.textContent=text('cancel');apply.textContent=text('imageCanvasTextApply');cancel.dataset.canvasTextCancel='';apply.dataset.canvasTextApply='';panel.append(title,summary,cancel,apply);stage.append(panel)
 let current:{scope:string;id:string;signature:string;raw:File;data:RecordedImageText;edits:TextEdit[]}|undefined,popup:HTMLElement|undefined,popupIndex:number|undefined
 const key=()=>current?JSON.stringify([current.scope,current.id]):''
 const save=()=>{if(current&&pageActive){const input=popup?.querySelector('textarea');retained.set(key(),{signature:current.signature,fileIdentity:fileIdentity(current.raw),edits:current.edits.map(edit=>({...edit})),...(input&&popupIndex!==undefined?{editing:{index:popupIndex,value:input.value}}:{})})}}
 const closePopup=()=>{popup?.remove();popup=undefined;popupIndex=undefined}
 const finish=(notice?:string)=>{if(!current)return;const restoreFocus=doc.activeElement instanceof Node&&stage.contains(doc.activeElement);retained.delete(key());current=undefined;closePopup();layer.replaceChildren();layer.hidden=panel.hidden=true;if(notice)onNotice(notice);onExit(restoreFocus)}
 const stopEvents=(node:HTMLElement)=>{node.addEventListener('pointerdown',event=>event.stopPropagation());node.addEventListener('click',event=>event.stopPropagation());node.addEventListener('keydown',event=>{if(event.key==='Escape'){event.preventDefault();event.stopPropagation();if(popup){const index=popupIndex;closePopup();save();refresh();layer.querySelector<HTMLElement>(`[data-canvas-text-area="${index}"]`)?.focus({preventScroll:true})}else finish()}else event.stopPropagation()})}
 stopEvents(panel)
 const area=(index:number,shape:Bounds)=>{const entry=current!.data.annotations[index],xs=entry.vertices.map(point=>point.x),ys=entry.vertices.map(point=>point.y),left=Math.min(...xs)/current!.data.width*shape.width,top=Math.min(...ys)/current!.data.height*shape.height,right=Math.max(...xs)/current!.data.width*shape.width,bottom=Math.max(...ys)/current!.data.height*shape.height;return {left,top,right,bottom}}
 const refresh=()=>{
  if(!current)return
  const shape=bounds(current.id);if(!shape||shape.raw!==current.raw||shape.naturalWidth!==current.data.width||shape.naturalHeight!==current.data.height||!shape.ocr||imageTextSignature(shape.ocr)!==current.signature){finish(text('imageCanvasTextUnavailable'));return}
  const transform=camera();layer.style.left=shape.x+'px';layer.style.top=shape.y+'px';layer.style.width=shape.width+'px';layer.style.height=shape.height+'px'
  const edited=current.edits.map(edit=>edit.index);summary.textContent=edited.length?text('imageCanvasTextEditCount').replace('{count}',String(edited.length)):text('imageCanvasTextSelect');apply.disabled=!edited.length
  for(const element of layer.querySelectorAll<HTMLElement>('[data-canvas-text-area]')){const index=Number(element.dataset.canvasTextArea),box=area(index,shape);element.style.left=box.left+'px';element.style.top=box.top+'px';element.style.width=(box.right-box.left)+'px';element.style.height=(box.bottom-box.top)+'px';element.dataset.edited=String(edited.includes(index));element.dataset.selected=String(popupIndex===index);const badge=element.querySelector<HTMLElement>('span');if(badge){badge.hidden=!edited.includes(index);badge.textContent=String(edited.indexOf(index)+1);badge.style.transform=`translate(50%,50%) scale(${1/transform.scale})`}}
  const below=transform.y+(shape.y+shape.height)*transform.scale+10,above=transform.y+shape.y*transform.scale-panel.offsetHeight-10,center=transform.x+(shape.x+shape.width/2)*transform.scale
  panel.style.left=Math.max(4,Math.min(stage.clientWidth-panel.offsetWidth-4,center-panel.offsetWidth/2))+'px';panel.style.top=Math.max(4,Math.min(stage.clientHeight-panel.offsetHeight-4,below+panel.offsetHeight<=stage.clientHeight?below:above))+'px'
  if(popup&&popupIndex!==undefined){const box=area(popupIndex,shape),right=transform.x+(shape.x+box.right)*transform.scale+12,left=transform.x+(shape.x+box.left)*transform.scale-popup.offsetWidth-12,top=transform.y+(shape.y+box.top)*transform.scale;popup.style.left=Math.max(4,Math.min(stage.clientWidth-popup.offsetWidth-4,right+popup.offsetWidth<=stage.clientWidth?right:left))+'px';popup.style.top=Math.max(4,Math.min(stage.clientHeight-popup.offsetHeight-4,top))+'px'}
 }
 const open=(index:number,initial?:string)=>{
  if(!current)return
  closePopup();save();const original=current.data.annotations[index].description,previous=current.edits.find(edit=>edit.index===index)?.text??original,form=doc.createElement('form'),heading=doc.createElement('strong'),input=doc.createElement('textarea'),actions=doc.createElement('div'),dismiss=doc.createElement('button'),submit=doc.createElement('button')
  form.className='th-canvas-text-editor';form.dataset.canvasTextEditor='';form.setAttribute('role','dialog');form.setAttribute('aria-label',text('imageCanvasTextContent'));heading.textContent=text('imageCanvasTextContent');input.value=initial??previous;input.maxLength=1000;input.rows=3;input.setAttribute('aria-label',text('imageCanvasTextContent'));dismiss.type='button';dismiss.textContent=text('cancel');submit.type='submit';submit.textContent=text('save');submit.disabled=input.value===original
  input.oninput=()=>{submit.disabled=input.value===original;save()};dismiss.onclick=()=>{closePopup();save();refresh();layer.querySelector<HTMLElement>(`[data-canvas-text-area="${index}"]`)?.focus({preventScroll:true})}
  form.onsubmit=event=>{event.preventDefault();if(!current||submit.disabled)return;const edit=current.edits.find(item=>item.index===index);if(edit)edit.text=input.value;else current.edits.push({index,text:input.value});closePopup();save();refresh();layer.querySelector<HTMLElement>(`[data-canvas-text-area="${index}"]`)?.focus({preventScroll:true})}
  actions.append(dismiss,submit);form.append(heading,input,actions);stopEvents(form);stage.append(form);popup=form;popupIndex=index;refresh();input.focus({preventScroll:true})
 }
 cancel.onclick=()=>finish();apply.onclick=()=>{if(current?.edits.length)finish(text('imageCanvasTextApplied'))}
 return {
  start(scope:string,id:string,data:RecordedImageText){
   const shape=bounds(id);if(!shape||shape.naturalWidth!==data.width||shape.naturalHeight!==data.height||!shape.ocr||imageTextSignature(shape.ocr)!==imageTextSignature(data))return false
   if(current)save();closePopup();const signature=imageTextSignature(data),candidate=retained.get(JSON.stringify([scope,id])),stored=candidate?.signature===signature&&candidate.fileIdentity===fileIdentity(shape.raw)?candidate:undefined;current={scope,id,signature,raw:shape.raw,data,edits:(stored?.edits??[]).map(edit=>({...edit}))};layer.replaceChildren()
   data.annotations.forEach((annotation,index)=>{const button=doc.createElement('button'),badge=doc.createElement('span'),ns='http://www.w3.org/2000/svg',svg=doc.createElementNS(ns,'svg'),polygon=doc.createElementNS(ns,'polygon'),xs=annotation.vertices.map(point=>point.x),ys=annotation.vertices.map(point=>point.y),left=Math.min(...xs),top=Math.min(...ys);svg.setAttribute('viewBox',`${left} ${top} ${Math.max(...xs)-left} ${Math.max(...ys)-top}`);svg.setAttribute('preserveAspectRatio','none');svg.setAttribute('aria-hidden','true');polygon.setAttribute('points',annotation.vertices.map(point=>`${point.x},${point.y}`).join(' '));polygon.setAttribute('vector-effect','non-scaling-stroke');svg.append(polygon);button.type='button';button.className='th-canvas-text-area';button.dataset.canvasTextArea=String(index);button.setAttribute('aria-label',text('imageCanvasTextArea').replace('{number}',String(index+1))+' · '+annotation.description);badge.hidden=true;button.append(svg,badge);button.onclick=event=>{event.stopPropagation();open(index)};button.onpointerdown=event=>event.stopPropagation();button.onkeydown=event=>{if(event.key==='Escape'){event.preventDefault();event.stopPropagation();finish()}else event.stopPropagation()};layer.append(button)})
   layer.hidden=panel.hidden=false;refresh();if(stored?.editing&&data.annotations[stored.editing.index])open(stored.editing.index,stored.editing.value);else layer.querySelector<HTMLElement>('[data-canvas-text-area]')?.focus({preventScroll:true});return true
  },
  refresh,
  active(){return !!current},
  cancel(){finish()},
  suspend(){if(!current)return;save();current=undefined;closePopup();layer.replaceChildren();layer.hidden=panel.hidden=true},
  dispose(){if(current)save();current=undefined;closePopup();layer.remove();panel.remove()},
 }
}
