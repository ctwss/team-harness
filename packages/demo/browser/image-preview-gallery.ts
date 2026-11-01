import type {AttachmentSelection} from '../conversation/attachment-reader'
import type {ImageGallery,ImageGalleryItem} from '../conversation/image-preview-gallery'
import {localFile} from './local-files'
import {text} from '../i18n'

interface Thumbnail {item:ImageGalleryItem;button:HTMLButtonElement;image:HTMLImageElement;fallback:HTMLElement;raw?:File;url?:string}
/** Shared local thumbnail and keyboard navigation; no remote image URL is fetched. */
export function mountImagePreviewGallery(root:HTMLElement,host:HTMLElement,onSelect:(selection:AttachmentSelection)=>void){
 const doc=root.ownerDocument,list=doc.createElement('div')
 list.className='th-image-gallery';list.dataset.imageGallery='';list.setAttribute('role','group');list.setAttribute('aria-label',text('imageGallery'));list.hidden=true;host.append(list)
 let gallery:ImageGallery|undefined,entries=new Map<string,Thumbnail>(),disposed=false,frame=0,lastActive:string|undefined
 const release=(entry:Thumbnail)=>{entry.image.onload=null;entry.image.onerror=null;if(entry.url)URL.revokeObjectURL(entry.url);entry.button.remove()}
 const add=(item:ImageGalleryItem):Thumbnail=>{
  const button=doc.createElement('button'),image=doc.createElement('img'),fallback=doc.createElement('span')
  button.type='button';button.dataset.imageGalleryFile=item.file.id;image.dataset.imageGalleryThumb='';image.alt='';image.draggable=false;fallback.dataset.imageGalleryFallback='';fallback.textContent=text('imageGalleryMissing');button.append(fallback)
  button.onclick=()=>{const current=entries.get(item.key);if(current)onSelect(current.item.selection)}
  return {item,button,image,fallback}
 }
 const update=(next:ImageGallery|undefined,available:boolean)=>{
  gallery=available?next:undefined;const wanted=new Set(gallery?.items.map(item=>item.key)??[])
  for(const [key,item] of entries)if(!wanted.has(key)){release(item);entries.delete(key)}
  if(!gallery){lastActive=undefined;list.hidden=true;return}
  list.hidden=false
  gallery.items.forEach((item,index)=>{
   let entry=entries.get(item.key);if(!entry){entry=add(item);entries.set(item.key,entry)}
   entry.item=item;const current=entry,raw=localFile(item.file)
   if(raw!==current.raw){if(current.url)URL.revokeObjectURL(current.url);current.raw=raw;current.url=undefined;current.image.remove();current.image.removeAttribute('src');current.fallback.hidden=false
    if(raw)try{const url=URL.createObjectURL(raw);current.url=url;current.image.onload=()=>{if(current.url===url){current.button.insertBefore(current.image,current.fallback);current.fallback.hidden=true}};current.image.onerror=()=>{if(current.url===url){current.image.remove();current.image.removeAttribute('src');current.fallback.hidden=false}};current.image.src=url}catch{/* Missing thumbnails remain readable and selectable. */}}
   current.button.title=item.file.name;current.button.setAttribute('aria-label',text('imageGallerySelect').replace('{name}',item.file.name));current.button.setAttribute('aria-pressed',String(gallery!.current===item.key))
   const at=list.children[index];if(at!==current.button)list.insertBefore(current.button,at??null)
  })
  if(lastActive!==gallery.current){lastActive=gallery.current;doc.defaultView?.cancelAnimationFrame(frame);frame=doc.defaultView?.requestAnimationFrame(()=>{if(!disposed)entries.get(gallery?.current??'')?.button.scrollIntoView({block:'nearest',inline:'nearest'})})??0}
 }
 const key=(event:KeyboardEvent)=>{
  if(!gallery||!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(event.key)||!(event.target instanceof Element)||!root.contains(event.target)||event.target.closest('input,textarea,select,button,[contenteditable]:not([contenteditable="false"]),[role="textbox"],[role="combobox"],[role="slider"],[role="menu"],[role="tab"],[role="grid"]'))return
  const index=gallery.items.findIndex(item=>item.key===gallery!.current);if(index<0)return
  const direction=event.key==='ArrowLeft'||event.key==='ArrowUp'?-1:1,target=gallery.items[(index+direction+gallery.items.length)%gallery.items.length]
  event.preventDefault();onSelect(target.selection);doc.defaultView?.requestAnimationFrame(()=>{if(!disposed&&root.isConnected)root.focus({preventScroll:true})})
 }
 root.addEventListener('keydown',key)
 return {update,dispose(){disposed=true;doc.defaultView?.cancelAnimationFrame(frame);root.removeEventListener('keydown',key);for(const entry of entries.values())release(entry);entries.clear();list.remove()}}
}
