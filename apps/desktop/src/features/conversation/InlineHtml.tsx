import {useEffect,useRef,useState} from 'react'
import type {ChatAttachment} from '../../../../../packages/demo/attachments'
import {localFile} from '../../../../../packages/demo/browser/local-files'
import {downloadLocalAttachment,downloadReconstructedAttachment} from '../../../../../packages/demo/browser/download'
import {htmlPreviewDocument} from '../../../../../packages/demo/conversation/html-preview'
import {fileActionOptions} from '../../../../../packages/demo/conversation/file-action-menu'
import type {ProjectFileSaveState} from '../../../../../packages/demo/conversation/project-files'
import {text as t} from '../../../../../packages/demo/i18n'
import {Menu} from '../../framework/Menu'
import {Icon} from '../../ui/Icon'

export function InlineHtml({file,onPreview,onQuote,onShare,onPublish,saveState='none',onSave}:{file:ChatAttachment;onPreview:(file:ChatAttachment,trigger:HTMLElement)=>void;onQuote?:()=>void;onShare?:()=>void;onPublish?:()=>void;saveState?:ProjectFileSaveState;onSave?:()=>Promise<boolean|undefined>}){
 const raw=localFile(file),trigger=useRef<HTMLButtonElement>(null),menuTrigger=useRef<HTMLButtonElement>(null),[open,setOpen]=useState(false),[saving,setSaving]=useState(false)
 const key=JSON.stringify([file.id,file.name,file.size,file.type,file.excerpt,file.reconstructedText])
 const [loaded,setLoaded]=useState<{key:string;raw:File|undefined;source:{text:string;complete:boolean}|null}>()
 const source=loaded?.key===key&&loaded.raw===raw?loaded.source:undefined
 useEffect(()=>{
  let live=true
  const fallback=()=>file.excerpt===undefined?null:{text:file.excerpt,complete:file.reconstructedText===true}
  if(!raw){setLoaded({key,raw,source:fallback()});return()=>{live=false}}
  raw.text().then(text=>{if(live)setLoaded({key,raw,source:{text,complete:true}})},()=>{if(live)setLoaded({key,raw,source:fallback()})})
  return()=>{live=false}
 },[raw,key,file.excerpt,file.reconstructedText])
 const items=fileActionOptions({openWorkspace:true,publishWebsite:!!onPublish&&(!!raw||file.reconstructedText===true),quote:!!onQuote,share:!!onShare,saveState:onSave?saveState:'none',saving,download:raw?'original':file.reconstructedText?'reconstructed':undefined}).map(item=>({...item,icon:<Icon name={item.icon} size={16}/>}))
 async function save(){if(saving||saveState!=='available'||!onSave)return;setSaving(true);try{await onSave()}finally{setSaving(false)}}
 return <div className="th-inline-html" data-testid="inline-html-card">
  <div className="th-inline-html-content"><div className="th-inline-html-header"><Icon name="browser" size={20}/><strong>{file.name}</strong></div>{source?<div className="th-inline-html-preview" aria-hidden="true"><iframe tabIndex={-1} title="" sandbox="" srcDoc={htmlPreviewDocument(source.text)}/>{!source.complete&&<span>{t('htmlExcerpt')}</span>}</div>:<p>{t(source===undefined?'htmlLoading':'htmlUnavailable')}</p>}<button ref={trigger} type="button" className="th-inline-html-open" aria-label={t('attachmentPreview')+' '+file.name} onClick={event=>onPreview(file,event.currentTarget)}/></div>
  <Menu open={open} onClose={()=>setOpen(false)} portal autoFocus side="bottom" align="end" items={items} onSelect={id=>{setOpen(false);if(id==='open'&&trigger.current)onPreview(file,trigger.current);else if(id==='publish')onPublish?.();else if(id==='quote')onQuote?.();else if(id==='save')void save();else if(id==='share'){menuTrigger.current?.focus({preventScroll:true});onShare?.()}else if(id==='download'){if(raw)downloadLocalAttachment(file,raw);else downloadReconstructedAttachment(file)}}} anchor={<button ref={menuTrigger} type="button" className="th-inline-html-menu" data-inline-html-menu aria-label={t('htmlFileActions')} aria-haspopup="menu" aria-expanded={open} onClick={()=>setOpen(value=>!value)}><Icon name="more" size={16}/></button>}/>
 </div>
}
