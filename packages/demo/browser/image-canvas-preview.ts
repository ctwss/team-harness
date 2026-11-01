import {text} from '../i18n'
import {mountImagePreviewGestures} from './image-preview-gestures'

/** Preview a locally available canvas image without leaving the canvas or changing the composer file cache. */
export function openCanvasImagePreview(doc:Document,url:string,name:string,trigger:HTMLElement,onClose:()=>void){
 const dialog=doc.createElement('dialog'),header=doc.createElement('header'),title=doc.createElement('strong'),body=doc.createElement('div'),image=doc.createElement('img'),zoom=doc.createElement('span')
 dialog.className='th-canvas-upload-preview';dialog.dataset.testid='canvas-image-preview';dialog.setAttribute('role','dialog');dialog.setAttribute('aria-modal','true');dialog.setAttribute('aria-label',name);header.className='th-canvas-upload-preview-header';title.className='th-canvas-upload-preview-title';title.textContent=name;body.className='th-canvas-upload-preview-body';image.className='th-canvas-upload-preview-image';image.src=url;image.alt=name;zoom.textContent='100%'
 const control=(label:string,action:()=>void)=>{const button=doc.createElement('button');button.className='th-canvas-upload-preview-control';button.type='button';button.textContent=label;button.setAttribute('aria-label',label);button.onclick=action;return button}
 let scale=1,closed=false
 const gestures=mountImagePreviewGestures(body,image,value=>{scale=value;zoom.textContent=Math.round(value*100)+'%'})
 const key=(event:KeyboardEvent)=>{if(event.key==='Escape'&&dialog.hasAttribute('open')){event.preventDefault();event.stopPropagation();close()}}
 const cleanup=()=>{if(closed)return;closed=true;doc.removeEventListener('keydown',key,true);gestures.dispose();dialog.remove();onClose();if(trigger.isConnected)trigger.focus({preventScroll:true})}
 const close=()=>{if(dialog.open&&typeof dialog.close==='function')dialog.close();else cleanup()}
 const minus=control(text('imageCanvasZoomOut'),()=>gestures.setScale(scale/1.2)),plus=control(text('imageCanvasZoomIn'),()=>gestures.setScale(scale*1.2)),reset=control(text('imageCanvasZoomReset'),()=>gestures.reset()),download=control(text('imageCanvasDownload'),()=>{const link=doc.createElement('a');link.href=url;link.download=name;link.click()}),exit=control(text('close'),close)
 minus.textContent='−';plus.textContent='+';reset.textContent='100%';exit.textContent='×';header.append(title,minus,zoom,plus,reset,download,exit);body.append(image);dialog.append(header,body);dialog.addEventListener('close',cleanup);dialog.addEventListener('cancel',event=>{event.preventDefault();close()});doc.body.append(dialog)
 try{dialog.showModal()}catch{dialog.setAttribute('open','')}
 doc.addEventListener('keydown',key,true)
 exit.focus({preventScroll:true})
 return cleanup
}
