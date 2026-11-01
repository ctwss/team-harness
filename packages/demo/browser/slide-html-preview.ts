import {htmlPreviewDocument} from '../conversation/html-preview'

/** The iframe is inert and network-restricted; remove redirects and preconnects as well. */
export function slideHtmlDocument(source:string):string {
 return htmlPreviewDocument(source.replace(/<(?:meta|link|base)\b(?:[^>'"]|"[^"]*"|'[^']*')*>/gi,''))
}

/** Keep the visible frame until a replacement has loaded, and discard stale loads. */
export function mountSlideHtml(root:HTMLElement,thumbnail:boolean,onState:(state:'loading'|'ready'|'error')=>void){
 let visible:HTMLIFrameElement|undefined,pending:HTMLIFrameElement|undefined,closed=false,last=''
 function resize(){
  const width=root.clientWidth,height=root.clientHeight
  if(!width||!height)return
  const scale=Math.min(width/1280,height/720),left=(width-1280*scale)/2,top=(height-720*scale)/2
  for(const frame of [visible,pending])if(frame)Object.assign(frame.style,{width:'1280px',height:'720px',left:left+'px',top:top+'px',transform:`scale(${scale})`})
 }
 const observer=typeof ResizeObserver==='undefined'?undefined:new ResizeObserver(resize)
 observer?.observe(root)
 if(!observer)window.addEventListener('resize',resize)
 return {
  update(source:string,title:string){
   const document=slideHtmlDocument(source),key=JSON.stringify([document,title])
   if(closed||key===last)return
   last=key;pending?.remove()
   const frame=window.document.createElement('iframe')
   frame.dataset.slideHtmlFrame='';frame.setAttribute('sandbox','');frame.setAttribute('referrerpolicy','no-referrer')
   frame.title=title;frame.tabIndex=-1;frame.setAttribute('aria-hidden',thumbnail?'true':'false')
   Object.assign(frame.style,{position:'absolute',border:'0',transformOrigin:'top left',visibility:'hidden',pointerEvents:'none'})
   frame.srcdoc=document;pending=frame
   frame.onload=()=>{if(closed||pending!==frame)return;frame.style.visibility='visible';visible?.remove();visible=frame;pending=undefined;onState('ready');resize()}
   frame.onerror=()=>{if(closed||pending!==frame)return;frame.remove();pending=undefined;last='';onState('error')}
   if(!visible)onState('loading')
   root.append(frame);resize()
  },
  dispose(){closed=true;observer?.disconnect();if(!observer)window.removeEventListener('resize',resize);pending?.remove();visible?.remove();pending=visible=undefined}
 }
}
