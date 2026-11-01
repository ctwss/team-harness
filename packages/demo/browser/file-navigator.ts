import type {NavigatorFile} from '../conversation/file-navigator'
import {recordedDownloads} from './file-library'
import type {RecordedDownload} from './download'

/** Batch export is limited to explicitly complete reconstructed text. */
export function navigatorDownloads(entries:readonly NavigatorFile[]):RecordedDownload[]{
 return entries.flatMap(entry=>recordedDownloads([], [entry.file], []).map(item=>({...item,key:entry.key})))
}
export function observeNavigatorResize(handle:HTMLElement,onWidth:(width:number)=>void){
 let startX=0,startWidth=260,active=false
 const width=()=>handle.parentElement?.getBoundingClientRect().width??260
 const limit=(value:number)=>Math.max(208,Math.min(420,value))
 const down=(event:PointerEvent)=>{const button=Reflect.get(event,'button'),pointerId=Reflect.get(event,'pointerId');if(button!==0||typeof pointerId!=='number')return;event.preventDefault();event.stopPropagation();startX=event.clientX;startWidth=width();active=true;try{handle.setPointerCapture(pointerId)}catch{active=false}}
 const move=(event:PointerEvent)=>{if(active)onWidth(limit(startWidth+startX-event.clientX))}
 const end=()=>{active=false}
 const key=(event:KeyboardEvent)=>{if(event.key!=='ArrowLeft'&&event.key!=='ArrowRight')return;event.preventDefault();event.stopPropagation();onWidth(limit(width()+(event.key==='ArrowLeft'?10:-10)))}
 handle.addEventListener('pointerdown',down);handle.addEventListener('pointermove',move);handle.addEventListener('pointerup',end);handle.addEventListener('pointercancel',end);handle.addEventListener('lostpointercapture',end);handle.addEventListener('keydown',key)
 return()=>{handle.removeEventListener('pointerdown',down);handle.removeEventListener('pointermove',move);handle.removeEventListener('pointerup',end);handle.removeEventListener('pointercancel',end);handle.removeEventListener('lostpointercapture',end);handle.removeEventListener('keydown',key)}
}
