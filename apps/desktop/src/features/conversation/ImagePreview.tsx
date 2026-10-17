import {useEffect,useState} from 'react'
import {Button} from '@deepseek-ai/dsh-client-ui-primitives'
import type {ChatAttachment} from '../../../../../packages/demo/attachments'
import {imageFile} from '../../../../../packages/demo/browser/image-files'
import {text as t} from '../../../../../packages/demo/i18n'
import css from './ImagePreview.module.css'
export function ImagePreview({file}:{file:ChatAttachment}){
 const raw=imageFile(file)
 const [url,setUrl]=useState(''),[zoom,setZoom]=useState(1),[failed,setFailed]=useState(false)
 useEffect(()=>{setZoom(1);setFailed(false);if(!raw){setUrl('');return}const object=URL.createObjectURL(raw);setUrl(object);return()=>URL.revokeObjectURL(object)},[raw])
 return <section className={css.viewer} data-testid="image-preview">{url&&!failed?<><div className={css.tools}><Button aria-label={t('imageZoomOut')} disabled={zoom<=.5} onClick={()=>setZoom(v=>Math.max(.5,v-.25))}>−</Button><Button onClick={()=>setZoom(1)}>{t('imageFit')} · {Math.round(zoom*100)}%</Button><Button aria-label={t('imageZoomIn')} disabled={zoom>=3} onClick={()=>setZoom(v=>Math.min(3,v+.25))}>+</Button></div><div className={css.canvas} tabIndex={0} aria-label={file.name}><img src={url} alt={file.name} onError={()=>setFailed(true)} style={{width:zoom*100+'%',maxWidth:'none'}}/></div></>:<p>{t('imageUnavailable')}</p>}</section>
}
