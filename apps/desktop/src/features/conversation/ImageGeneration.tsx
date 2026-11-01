import {useEffect,useState} from 'react'
import {localFile} from '../../../../../packages/demo/browser/local-files'
import {generatedImageLabel,imageGenerationCard,imageGenerationSummary,type ImageGenerationEvent} from '../../../../../packages/demo/conversation/image-generation'
import {text as t} from '../../../../../packages/demo/i18n'
import {Icon} from '../../ui/Icon'
import {ImageLoading} from './ImageLoading'

type GeneratedImage=ImageGenerationEvent['images'][number]
export function ImageThumbnail({image,model}:{image:GeneratedImage;model?:string}){
 const file=image.file&&localFile(image.file),[source,setSource]=useState<{file:File;url:string}>(),[failed,setFailed]=useState(false)
 useEffect(()=>{setFailed(false);if(!file){setSource(undefined);return}const url=URL.createObjectURL(file);setSource({file,url});return()=>URL.revokeObjectURL(url)},[file])
 return <span className="th-generated-image" data-image-id={image.id} data-image-status={image.status} title={generatedImageLabel(image)}>{file&&source?.file===file&&!failed?<img className="th-generated-image-img" src={source.url} alt="" onError={()=>setFailed(true)}/>:image.status==='running'&&model==='gpt-image'?<ImageLoading/>:<span aria-hidden="true">{image.status==='running'?'…':'▧'}</span>}</span>
}
export function ImageGeneration({event,onOpen,onInspect}:{event:ImageGenerationEvent;onOpen?:()=>void;onInspect?:()=>void}){
 const {visible,hidden}=imageGenerationCard(event)
 if(!event.images.length)return null
 const step=visible.length>=3?15:16
 const content=<><span className="th-generated-image-icon"><Icon name="sparkles" size={16}/></span><span className="th-generated-image-copy"><strong>{event.model?t('imageGenerationModel').replace('{model}',event.model):t('imageGenerationTitle')}</strong><small>{imageGenerationSummary(event)}</small></span><span className="th-generated-image-stack" style={{width:32+Math.max(0,visible.length-1)*step}} aria-hidden="true">{visible.map((image,index)=><span key={image.id} className="th-generated-image-slot" style={{left:index*step,zIndex:index+1}}><ImageThumbnail image={image} model={event.model}/>{hidden>0&&index===visible.length-1&&<span className="th-generated-image-overflow">+{hidden}</span>}</span>)}</span></>
 return <section className="th-generated-images" data-testid="image-generation" data-step-item-id={event.id}>{onOpen?<button type="button" className="th-generated-image-card" data-image-gallery-open onClick={()=>{onInspect?.();onOpen()}}>{content}</button>:<div className="th-generated-image-card">{content}</div>}</section>
}
