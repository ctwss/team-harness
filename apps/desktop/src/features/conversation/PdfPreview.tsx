import {useEffect,useLayoutEffect,useRef,useState} from 'react'
import type {ChatAttachment} from '../../../../../packages/demo/attachments'
import {localFile} from '../../../../../packages/demo/browser/local-files'
import {loadChunk} from '../../framework/chunks'
import type {PdfPaginationState} from '../../../../../packages/demo/browser/pdf-preview'
import {text as t} from '../../../../../packages/demo/i18n'
import 'pdfjs-dist/web/pdf_viewer.css'

export function PdfPagination({state,compact=false}:{state:PdfPaginationState;compact?:boolean}){
 const [value,setValue]=useState(String(state.page)),input=useRef<HTMLInputElement>(null)
 useEffect(()=>{if(document.activeElement!==input.current)setValue(String(state.page))},[state.page])
 useEffect(()=>{
  const page=Number(value)
  if(!/^\d+$/.test(value)||!Number.isSafeInteger(page)||page<1||page>state.total||page===state.page)return
  const timer=window.setTimeout(()=>state.goTo(page),300)
  return()=>window.clearTimeout(timer)
 },[value,state])
 return <div className={'th-pdf-pagination'+(compact?' th-pdf-pagination-mini':'')} data-pdf-pagination={compact?'mini':'full'}>
  {!compact&&<button className="th-pdf-page-button" type="button" aria-label={t('pdfPrevious')} disabled={state.page<=1} onClick={()=>state.goTo(state.page-1)}>‹</button>}
  <input className="th-pdf-page-input" ref={input} aria-label={t('pdfPage')} inputMode="numeric" value={value} onChange={event=>setValue(event.target.value)} onBlur={()=>{const page=Number(value);if(/^\d+$/.test(value)&&Number.isSafeInteger(page)&&page>=1&&page<=state.total)state.goTo(page);else setValue(String(state.page))}} onKeyDown={event=>{if(event.key==='Enter')event.currentTarget.blur()}}/><span>/ {state.total}</span>
  {!compact&&<button className="th-pdf-page-button" type="button" aria-label={t('pdfNext')} disabled={state.page>=state.total} onClick={()=>state.goTo(state.page+1)}>›</button>}
 </div>
}

export function PdfPreview({file,onPagination}:{file:ChatAttachment;onPagination?:(value:PdfPaginationState|undefined)=>void}){
 const raw=localFile(file),container=useRef<HTMLDivElement>(null),viewer=useRef<HTMLDivElement>(null),callback=useRef(onPagination)
 useLayoutEffect(()=>{callback.current=onPagination},[onPagination])
 const [nativeFile,setNativeFile]=useState<File>(),[failed,setFailed]=useState(false),[page,setPage]=useState<PdfPaginationState>(),[nativeUrl,setNativeUrl]=useState('')
 const native=!!raw&&nativeFile===raw
 useEffect(()=>{
  setFailed(false);setPage(undefined);setNativeUrl('')
  if(!raw)return
  let active=true,url='',dispose:(()=>void)|undefined
  void loadChunk<typeof import('../../../../../packages/demo/browser/pdf-preview')>('pdf-preview').then(async module=>{
   if(!active)return
   if(native){
    const blob=await module.localPdfBlob(raw)
    if(!active)return
    if(!blob){setFailed(true);return}
    url=URL.createObjectURL(blob);setNativeUrl(url)
    return
   }
   if(!container.current||!viewer.current)return
   dispose=module.mountPdfViewer(container.current,viewer.current,raw,value=>{setPage(value);callback.current?.(value)},()=>setFailed(true))
  }).catch(()=>{if(active)setFailed(true)})
  return()=>{active=false;dispose?.();if(url)URL.revokeObjectURL(url)}
},[raw,native])
 return <div className="th-pdf-preview" data-testid="attachment-reader-body" data-pdf-preview>
  {!raw?<p>{t('mediaUnavailable')}</p>:<>
   <div className="th-pdf-toolbar">{!native&&page&&<PdfPagination state={page}/>}<button className="th-pdf-native-button" type="button" data-pdf-native onClick={()=>setNativeFile(native?undefined:raw)}>{t(native?'pdfIntegrated':'pdfNative')}</button></div>
   {!native&&<div className="th-pdf-viewer-host" hidden={failed}><div ref={container} className="th-pdf-viewer-container" data-testid="pdf-viewer"><div ref={viewer} className="pdfViewer"/></div></div>}
   {failed?<p role="alert">{t('pdfInvalid')}</p>:native?nativeUrl?<iframe data-testid="pdf-frame" title={file.name} src={nativeUrl} referrerPolicy="no-referrer" onError={()=>setFailed(true)}/>:<p role="status">{t('pdfPreparing')}</p>:!page&&<p role="status">{t('pdfPreparing')}</p>}
   <small>{t('pdfLocalOnly')}</small>
  </>}
 </div>
}
