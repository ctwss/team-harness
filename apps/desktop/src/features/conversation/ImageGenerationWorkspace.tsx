import type {ImageGenerationEvent} from '../../../../../packages/demo/conversation/image-generation'
import {useEffect,useLayoutEffect,useRef} from 'react'
import {generatedImageLabel,imageGenerationSummary} from '../../../../../packages/demo/conversation/image-generation'
import type {ChatAttachment} from '../../../../../packages/demo/attachments'
import {mountImageCanvas} from '../../../../../packages/demo/browser/image-canvas'
import type {CanvasGeneratorSend,CanvasVideoGeneratorSend} from '../../../../../packages/demo/browser/image-canvas-generator'
import type {MediaGenerationEvent} from '../../../../../packages/demo/conversation/media-generation'
import type {CanvasDraftMark} from '../../../../../packages/demo/conversation/canvas-mark'
import type {CanvasMarkPort} from '../../../../../packages/demo/browser/image-canvas-marks'
import {text as t} from '../../../../../packages/demo/i18n'
import {ImageThumbnail} from './ImageGeneration'

export function ImageGenerationWorkspace({event,videos,scope,onOpen,onGenerate,onGenerateVideo,onMark,canvasMarks,draft=''}:{event:ImageGenerationEvent;videos:MediaGenerationEvent[];scope:string;onOpen?:(file:ChatAttachment,trigger:HTMLElement)=>void;onGenerate?:CanvasGeneratorSend;onGenerateVideo?:CanvasVideoGeneratorSend;onMark?:CanvasMarkPort;canvasMarks?:CanvasDraftMark[];draft?:string}){
 const host=useRef<HTMLDivElement>(null),canvas=useRef<ReturnType<typeof mountImageCanvas>>(),generate=useRef(onGenerate),generateVideo=useRef(onGenerateVideo),mark=useRef(onMark),canGenerate=!!onGenerate,canGenerateVideo=!!onGenerateVideo
 useLayoutEffect(()=>{generate.current=onGenerate;generateVideo.current=onGenerateVideo;mark.current=onMark},[onGenerate,onGenerateVideo,onMark])
 useEffect(()=>{if(!host.current)return;const instance=mountImageCanvas(host.current,(eventId,command)=>generate.current?.(eventId,command)??Promise.resolve(false),(eventId,command)=>generateVideo.current?.(eventId,command)??Promise.resolve(false),()=>mark.current);canvas.current=instance;return()=>{instance.dispose();canvas.current=undefined}},[])
 useEffect(()=>{canvas.current?.update(event,scope,canGenerate,videos,canGenerateVideo,canvasMarks,draft)},[event,videos,scope,canGenerate,canGenerateVideo,onMark,canvasMarks,draft])
 return <section className="th-image-generation-workspace" data-testid="tool-detail" data-tool-id={event.id}><header><h2>{t('imageGenerationWorkspace')}</h2><p>{imageGenerationSummary(event)}</p></header><div ref={host}/><div className="th-image-generation-gallery">{event.images.map(image=><button type="button" key={image.id} data-gallery-image={image.id} disabled={!image.file||!onOpen} onClick={click=>{if(image.file)onOpen?.(image.file,click.currentTarget)}}><ImageThumbnail image={image} model={event.model}/><span>{generatedImageLabel(image)}</span></button>)}</div><small>{t('imageGenerationWorkspaceMock')}</small></section>
}
