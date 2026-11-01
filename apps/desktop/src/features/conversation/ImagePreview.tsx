import {useLayoutEffect,useRef,useState} from 'react'
import type {ChatAttachment} from '../../../../../packages/demo/attachments'
import type {AttachmentSelection} from '../../../../../packages/demo/conversation/attachment-reader'
import type {ImageGallery} from '../../../../../packages/demo/conversation/image-preview-gallery'
import {localFile} from '../../../../../packages/demo/browser/local-files'
import {mountImagePreviewGestures} from '../../../../../packages/demo/browser/image-preview-gestures'
import {mountImagePreviewGallery} from '../../../../../packages/demo/browser/image-preview-gallery'
import {text as t} from '../../../../../packages/demo/i18n'
import '../../../../../packages/demo/visual/image-preview.css'

export function ImagePreview({file,gallery,onSelect}:{file:ChatAttachment;gallery?:ImageGallery;onSelect?:(selection:AttachmentSelection)=>void}){
 const raw=localFile(file),root=useRef<HTMLElement>(null),galleryHost=useRef<HTMLDivElement>(null),canvas=useRef<HTMLDivElement>(null),image=useRef<HTMLImageElement>(null),gesture=useRef<ReturnType<typeof mountImagePreviewGestures>>(),galleryControl=useRef<ReturnType<typeof mountImagePreviewGallery>>()
 const [url,setUrl]=useState(''),[zoom,setZoom]=useState(1),[loaded,setLoaded]=useState(false),[failed,setFailed]=useState(false)
 const choose=useRef<(selection:AttachmentSelection)=>void>()
 useLayoutEffect(()=>{choose.current=selection=>{const selected=gallery?.items.find(item=>item.key===gallery.current);if(selected&&selected.selection.taskId===selection.taskId&&selected.selection.attempt===selection.attempt&&selected.selection.origin===selection.origin&&selected.selection.fileId===selection.fileId)gesture.current?.reset();else onSelect?.(selection)}},[gallery,onSelect])
 useLayoutEffect(()=>{setZoom(1);setLoaded(false);setFailed(false);if(!raw){setUrl('');return}const object=URL.createObjectURL(raw);setUrl(object);return()=>URL.revokeObjectURL(object)},[raw,file.id])
 useLayoutEffect(()=>{if(!url||failed||!canvas.current||!image.current)return;const controller=mountImagePreviewGestures(canvas.current,image.current,setZoom);gesture.current=controller;return()=>{controller.dispose();if(gesture.current===controller)gesture.current=undefined}},[url,failed])
 useLayoutEffect(()=>{if(!root.current||!galleryHost.current)return;const controller=mountImagePreviewGallery(root.current,galleryHost.current,selection=>choose.current?.(selection));galleryControl.current=controller;return()=>{controller.dispose();galleryControl.current=undefined}},[])
 useLayoutEffect(()=>{galleryControl.current?.update(gallery,!!raw&&!!onSelect)},[gallery,raw,onSelect])
 return <section className="th-image-preview" data-testid="image-preview" data-preview-failed={failed||undefined} tabIndex={-1} ref={root}>{raw&&url&&!failed?<><div className="th-image-preview-canvas" ref={canvas} tabIndex={0} aria-label={file.name}>
  <img key={url} ref={image} src={url} alt={file.name} draggable={false} onLoad={()=>setLoaded(true)} onError={()=>setFailed(true)} style={{visibility:loaded?'visible':'hidden'}}/>{!loaded&&<span role="status">{t('mediaPreparing')}</span>}
 </div><div className="th-image-preview-tools"><button type="button" aria-label={t('imageZoomOut')} disabled={!loaded||zoom<=.1} onClick={()=>gesture.current?.setScale(zoom-.25)}>−</button><button type="button" disabled={!loaded} onClick={()=>gesture.current?.reset()}>{t('imageFit')} · {Math.round(zoom*100)}%</button><button type="button" aria-label={t('imageZoomIn')} disabled={!loaded||zoom>=10} onClick={()=>gesture.current?.setScale(zoom+.25)}>+</button></div></>:<p role={failed?'alert':undefined}>{t(failed?'imageFailed':raw?'mediaPreparing':'imageUnavailable')}</p>}<div ref={galleryHost} className="th-image-gallery-host"/></section>
}
