import {useEffect,useRef,useState} from 'react'
import {Modal} from '@deepseek-ai/dsh-client-ui-primitives'
import {observeReferenceHover} from '../../../../../packages/demo/browser/reference-hover'
import type {MessageInlineTag} from '../../../../../packages/demo/conversation/message-inline'
import {text as t} from '../../../../../packages/demo/i18n'
import {Icon} from '../../ui/Icon'
import '../../../../../packages/demo/visual/image-annotation.css'
import '../../../../../packages/demo/visual/reference-hover.css'
type Annotation=Extract<MessageInlineTag,{kind:'image-annotation'}>
export function ImageAnnotationReference({tag}:{tag:Annotation}){
 const root=useRef<HTMLSpanElement>(null),[open,setOpen]=useState(false),[marked,setMarked]=useState(false),[failed,setFailed]=useState<Set<string>>(new Set())
 useEffect(()=>root.current?observeReferenceHover(root.current):undefined,[])
 const crop=tag.bounds&&tag.markedImage&&tag.markedImage!==tag.image?tag.bounds:undefined,hover=crop?tag.image:tag.markedImage||tag.image,active=marked&&tag.markedImage?tag.markedImage:tag.image
 const bounds=crop?[crop.x,crop.y,crop.width,crop.height,crop.imageWidth,crop.imageHeight].join(','):undefined
 const fail=(source:string)=>setFailed(previous=>new Set([...previous,source]))
 return <span ref={root} className="th-annotation-reference" data-inline-kind="image-annotation" data-reference-hover-anchor data-hover-kind="annotation" data-hover-title={tag.name} data-hover-summary={t('annotationMock')} data-hover-image={hover} data-hover-bounds={bounds}>
  <button type="button" data-reference-open onClick={()=>{setMarked(false);setOpen(true)}}>{failed.has(tag.image)?<Icon name="image" size={20}/>:<img src={tag.image} alt="" onError={()=>fail(tag.image)}/>}{tag.index&&<small>{tag.index}</small>}<span>{tag.name}</span></button>
  <Modal open={open} title={t('annotationDetails')} onClose={()=>setOpen(false)} headless backdropBlur={false} className="th-annotation-dialog"><div data-testid="image-annotation-dialog"><header><h2>{tag.name}</h2><button type="button" aria-label={t('close')} onClick={()=>setOpen(false)}><Icon name="close" size={18}/></button></header>{tag.markedImage&&<nav><button type="button" aria-pressed={!marked} onClick={()=>setMarked(false)}>{t('annotationOriginal')}</button><button type="button" aria-pressed={marked} onClick={()=>setMarked(true)}>{t('annotationMarked')}</button></nav>}<div className="th-annotation-view">{failed.has(active)?<span>{t('annotationUnavailable')}</span>:<img src={active} alt={tag.name} onError={()=>fail(active)}/>}</div><small>{t('annotationMock')}</small></div></Modal>
 </span>
}
