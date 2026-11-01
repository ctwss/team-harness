import {useEffect,useRef,useState} from 'react'
import type {SlideImageState,SlidePage} from '../../../../../packages/demo/conversation/slides'
import type {StructuredSlide} from '../../../../../packages/demo/conversation/structured-slide'
import {renderStructuredSlide,slidePageView} from '../../../../../packages/demo/conversation/slides-view'
import {text as t} from '../../../../../packages/demo/i18n'
import {HtmlSlidePreview} from './HtmlSlidePreview'
import {createSlideStream,initialSlideStreamView,type SlideStreamView} from '../../../../../packages/demo/browser/slide-stream'

function SlideImage({page,view,onState}:{page?:SlidePage;view:ReturnType<typeof slidePageView>;onState:(state:SlideImageState)=>void}){
 return <><img src={view.source} alt={page?.title??''} draggable={false} onLoad={event=>onState({source:event.currentTarget.getAttribute('src')??'',status:'loaded'})} onError={event=>onState({source:event.currentTarget.getAttribute('src')??'',status:'error'})}/>{view.imageState==='loading'&&<div className="th-slide-image-loading" role="status">{t('slidesLoadingPreview')}</div>}{view.generating&&<small className="th-slide-image-progress" role="status">{t('slidesGeneratingPreview')}</small>}</>
}
function StructuredSlidePreview({page,thumbnail}:{page:SlidePage;thumbnail:boolean}){
 const controller=useRef<ReturnType<typeof createSlideStream>>(),motionRef=useRef<MediaQueryList>(),[stream,setStream]=useState<SlideStreamView|undefined>(()=>page.structured?initialSlideStreamView(page.structured,page.previewState==='generating',typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches):undefined)
 const [render,setRender]=useState<{source?:StructuredSlide;html?:string;error?:boolean}>({})
 useEffect(()=>{
  const instance=createSlideStream(setStream),motion=typeof matchMedia==='function'?matchMedia('(prefers-reduced-motion: reduce)'):undefined,onMotion=()=>instance.setReduced(!!motion?.matches)
  controller.current=instance;motionRef.current=motion;onMotion();motion?.addEventListener('change',onMotion)
  return ()=>{motion?.removeEventListener('change',onMotion);instance.dispose();if(controller.current===instance)controller.current=undefined;if(motionRef.current===motion)motionRef.current=undefined}
 },[])
 useEffect(()=>{controller.current?.setReduced(!!motionRef.current?.matches);controller.current?.update(page.structured,page.previewState==='generating')},[page.structured,page.previewState])
 useEffect(()=>{
  let active=true;const source=stream?.slide
  if(source)void renderStructuredSlide(source).then(html=>{if(active)setRender({source,html})}).catch(()=>{if(active)setRender({source,error:true})})
  return ()=>{active=false}
 },[stream?.slide])
 const failed=render.error&&render.source===stream?.slide,frame=stream?.active,bounds=frame?.bounds,size=stream?.slide.size
 return <div className="th-slide-stream" data-slide-stream-active={frame?.id} data-slide-stream-count={stream?.slide.page.elements.length} data-slide-stream-reduced={stream?.reduced?'true':'false'}>{failed||render.html===undefined?<div className="th-slide-html" data-slide-html-state={failed?'error':'loading'}><div className="th-slide-image-loading" role={failed?'alert':'status'}>{t(failed?'slidesUnavailablePreview':'slidesLoadingPreview')}</div></div>:<HtmlSlidePreview html={render.html} title={page.title} thumbnail={thumbnail}/>} {bounds&&size&&<svg className="th-slide-stream-overlay" viewBox={`0 0 ${size[0]} ${size[1]}`} preserveAspectRatio="xMidYMid meet" aria-hidden="true"><rect x={bounds[0]} y={bounds[1]} width={bounds[2]} height={bounds[3]} rx="8"/></svg>}</div>
}
function SlideBody({page,placeholder,view,onState,mode}:{page?:SlidePage;placeholder?:string;view:ReturnType<typeof slidePageView>;onState:(state:SlideImageState)=>void;mode:'thumb'|'page'}){
 if(view.kind==='placeholder')return <span>{placeholder}</span>
 if(view.kind==='unavailable')return <div className="th-slide-state"><strong>{t('slidesPreviewType')}</strong><span>{t('slidesUnavailablePreview')}</span></div>
 if(view.kind==='generating')return <div className="th-slide-state" role="status"><span>{t('slidesGeneratingPreview')}</span></div>
 if(view.kind==='image')return <SlideImage page={page} view={view} onState={onState}/>
 if(view.kind==='html'||view.kind==='structured')return <>{view.kind==='structured'&&page?<StructuredSlidePreview key={page.id} page={page} thumbnail={mode==='thumb'}/>:<HtmlSlidePreview key={page?.id} html={view.html!} title={page?.title??''} thumbnail={mode==='thumb'}/>}{view.generating&&<small className="th-slide-image-progress" role="status">{t('slidesGeneratingPreview')}</small>}</>
 return <><strong>{page?.title}</strong><p>{page?.content??page?.description??''}</p>{view.generating&&<small className="th-slide-generating" role="status">{t('slidesGeneratingPreview')}</small>}</>
}
/** The same recorded page state is shown in the tool card and its workspace. */
export function SlideSurface({page,mode,placeholder}:{page?:SlidePage;mode:'thumb'|'page';placeholder?:string}){
 const [imageState,setImageState]=useState<SlideImageState>(),view=slidePageView(page,placeholder,imageState,mode)
 return <div className={'th-slide-surface '+(mode==='thumb'?'th-slide-thumb':'th-slide-page')} data-slide-id={mode==='page'?page?.id:undefined} data-preview-state={page?.previewState} data-has-image={view.kind==='image'||undefined} data-has-html={view.kind==='html'||undefined} data-has-structured={view.kind==='structured'||undefined} data-image-state={view.imageState}>
  <SlideBody page={page} placeholder={placeholder} view={view} onState={setImageState} mode={mode}/>
 </div>
}
