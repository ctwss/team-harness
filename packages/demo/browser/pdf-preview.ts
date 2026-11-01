/** Treat original bytes as PDF only after checking the header; never navigate to a supplied URL. */
export async function localPdfBlob(file:File):Promise<Blob|undefined> {
 const header=await file.slice(0,1024).text()
 if(!header.includes('%PDF-'))return undefined
 return new Blob([file],{type:'application/pdf'})
}

export interface PdfPaginationState {
 file:File
 page:number
 total:number
 goTo:(page:number)=>void
}

/** A previous reader must never control a different file. */
export function pdfPaginationForFile(file:File|undefined,state:PdfPaginationState|undefined):PdfPaginationState|undefined {
 return file&&state?.file===file?state:undefined
}

/** Use a local worker and the original bytes. No remote PDF or embedded action is opened. */
export function mountPdfViewer(container:HTMLDivElement,viewer:HTMLDivElement,file:File,onState:(value:PdfPaginationState|undefined)=>void,onError:()=>void):()=>void {
 let disposed=false,destroying=false,loading:import('pdfjs-dist').PDFDocumentLoadingTask|undefined
 let instance:import('pdfjs-dist/web/pdf_viewer.mjs').PDFViewer|undefined
 const abort=new AbortController()
 const destroyLoading=()=>{if(loading&&!destroying){destroying=true;void loading.destroy().catch(()=>{})}}
 void (async()=>{
  if(!await localPdfBlob(file))throw new Error('Invalid PDF header')
  const pdf=await import('pdfjs-dist')
  const worker=await import('pdfjs-dist/build/pdf.worker.min.mjs?url')
  if(disposed)return
  pdf.GlobalWorkerOptions.workerSrc=worker.default
  ;(globalThis as typeof globalThis&{pdfjsLib:typeof pdf}).pdfjsLib=pdf
  const {EventBus,PDFLinkService,PDFViewer}=await import('pdfjs-dist/web/pdf_viewer.mjs')
  if(disposed)return
  const bus=new EventBus(),links=new PDFLinkService({eventBus:bus})
  links.externalLinkEnabled=false
  const options:ConstructorParameters<typeof PDFViewer>[0]&{abortSignal:AbortSignal}={container,viewer,eventBus:bus,linkService:links,annotationMode:0,enableAutoLinking:false,abortSignal:abort.signal}
  instance=new PDFViewer(options)
  links.setViewer(instance)
  loading=pdf.getDocument({data:new Uint8Array(await file.arrayBuffer()),enableXfa:false,disableAutoFetch:true,verbosity:0})
  if(disposed){destroyLoading();return}
  const document=await loading.promise
  if(disposed){destroyLoading();return}
  const current=instance
  const goTo=(page:number)=>{if(!disposed&&Number.isInteger(page)&&page>=1&&page<=document.numPages)current.currentPageNumber=page}
  const notify=()=>{if(!disposed)onState({file,page:current.currentPageNumber,total:document.numPages,goTo})}
  bus.on('pagesinit',()=>{current.currentScaleValue='page-width';notify()},{signal:abort.signal})
  bus.on('pagechanging',notify,{signal:abort.signal})
  links.setDocument(document)
  current.setDocument(document)
 })().catch(()=>{if(!disposed){abort.abort();instance?.setDocument(null);destroyLoading();onState(undefined);onError()}})
 return()=>{if(disposed)return;disposed=true;abort.abort();onState(undefined);instance?.setDocument(null);destroyLoading()}
}
