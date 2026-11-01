import {useLayoutEffect,useRef,useState,type ReactNode} from 'react'
import type {MarkdownResource as Resource} from '../../../../../packages/demo/conversation/markdown-resources'
import {attachmentReady} from '../../../../../packages/demo/attachments'
import {localFile} from '../../../../../packages/demo/browser/local-files'
import {text as t} from '../../../../../packages/demo/i18n'
import '../../../../../packages/demo/visual/message-content.css'

export function MarkdownResource({resource,image=false,children,onOpen}:{resource:Resource;image?:boolean;children:ReactNode;onOpen:(resource:Resource,trigger:HTMLElement)=>void}){
 const raw=image&&resource.kind==='attachment'?localFile(resource.file):undefined
 const imageRef=useRef<HTMLImageElement>(null),[failed,setFailed]=useState(false)
 useLayoutEffect(()=>{if(!raw||!imageRef.current||failed)return;const node=imageRef.current,url=URL.createObjectURL(raw);node.src=url;return()=>{node.removeAttribute('src');URL.revokeObjectURL(url)}},[raw,failed])
 const title=resource.kind==='attachment'?resource.file.name:resource.reference.title+' · v'+resource.reference.version
 return <button type="button" className={'th-inline-resource'+(image?' th-message-image':'')} data-markdown-resource={resource.kind} aria-label={t('open')+' '+title} disabled={resource.kind==='attachment'&&!attachmentReady(resource.file)} onClick={event=>onOpen(resource,event.currentTarget)}>
  {raw&&!failed&&<img ref={imageRef} alt={title} onError={()=>setFailed(true)}/>}<span>{image?title:children||title}</span>
 </button>
}
