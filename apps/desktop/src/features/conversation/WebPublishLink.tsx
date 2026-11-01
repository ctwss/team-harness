import {useEffect,useRef,useState} from 'react'
import {observeFloatingDetails} from '../../../../../packages/demo/browser/details-menu'
import {projectQrDataUrl,projectQrDisplaySize,type ProjectQr} from '../../../../../packages/demo/browser/project-qr'
import {copyBrowserText} from '../../../../../packages/demo/web-ui'
import {text as t} from '../../../../../packages/demo/i18n'
import {Icon} from '../../ui/Icon'
import '../../../../../packages/demo/visual/project-qr.css'

export function WebPublishLink({url}:{url:string}){
 const details=useRef<HTMLDetailsElement>(null),[open,setOpen]=useState(false),[copied,setCopied]=useState<boolean>(),[viewport,setViewport]=useState(()=>({width:window.innerWidth,height:window.innerHeight})),[qr,setQr]=useState<{url:string;value?:ProjectQr;failed?:boolean}>()
 useEffect(()=>details.current?observeFloatingDetails(details.current,'[data-project-qr-panel]',1000):undefined,[])
 useEffect(()=>{const resize=()=>setViewport({width:window.innerWidth,height:window.innerHeight});window.addEventListener('resize',resize);return()=>window.removeEventListener('resize',resize)},[])
 useEffect(()=>{setCopied(undefined);if(!open)return;let active=true;setQr({url});void projectQrDataUrl(url).then(value=>{if(active)setQr({url,value})}).catch(()=>{if(active)setQr({url,failed:true})});return()=>{active=false}},[url,open])
 const current=qr?.url===url?qr:undefined,size=current?.value?projectQrDisplaySize(current.value.modules,viewport.width,viewport.height):undefined
 async function copy(){try{setCopied(await copyBrowserText(url))}catch{setCopied(false)}}
 return <div className="th-publish-url"><a href={url} target="_blank" rel="noopener noreferrer">{url}</a><button type="button" data-project-url-copy aria-label={t('copy')} onClick={()=>void copy()}><Icon name="copy" size={16}/></button><details ref={details} open={open} onToggle={event=>setOpen(event.currentTarget.open)} onPointerEnter={event=>{if(event.pointerType==='mouse')setOpen(true)}} onPointerLeave={event=>{if(event.pointerType==='mouse')setOpen(false)}}><summary data-project-qr aria-label={t('projectQrOpen')}><Icon name="mobile" size={17}/></summary><div data-project-qr-panel role="tooltip" style={size?{width:size+26}:undefined}>{current?.value&&size?<img src={current.value.image} width={size} height={size} alt={t('projectQrAlt')}/>:<span role="status">{t(current?.failed?'projectQrFailed':current?.value?'projectQrTooDense':'projectQrLoading')}</span>}{current?.value&&size&&<p>{t('projectQrHint')}</p>}<small>{t('projectQrMock')}</small></div></details>{copied!==undefined&&<span className="th-publish-url-status" role="status">{t(copied?'copied':'projectUrlCopyFailed')}</span>}</div>
}
