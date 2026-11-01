import {useEffect,useState} from 'react'
import type {ChatAttachment} from '../../../../../packages/demo/attachments'
import {localFile} from '../../../../../packages/demo/browser/local-files'
import type {ArchivePreview as ArchiveData} from '../../../../../packages/demo/browser/archive-preview'
import {visibleArchiveNodes} from '../../../../../packages/demo/browser/archive-tree'
import {text as t} from '../../../../../packages/demo/i18n'
import {Icon} from '../../ui/Icon'

type Preview={kind:'text';text:string}|{kind:'image';url:string}|{kind:'error';message:string}|{kind:'loading'}
export function ArchivePreview({file}:{file:ChatAttachment}){
 const raw=localFile(file),[source,setSource]=useState<{file:File;data?:ArchiveData;failed?:boolean}>(),[expanded,setExpanded]=useState<Set<string>>(()=>new Set()),[selected,setSelected]=useState<string>(),[preview,setPreview]=useState<Preview>()
 const current=source?.file===raw?source:undefined,data=current?.data,failed=current?.failed
 useEffect(()=>{let active=true;setSource(raw?{file:raw}:undefined);setSelected(undefined);setPreview(undefined);setExpanded(new Set());if(raw)void import('../../../../../packages/demo/browser/archive-preview').then(module=>active?module.openArchive(raw):undefined).then(value=>{if(active&&value)setSource({file:raw,data:value})}).catch(()=>{if(active)setSource({file:raw,failed:true})});return()=>{active=false}},[raw])
 useEffect(()=>{if(!data||!selected){setPreview(undefined);return}let active=true,url:string|undefined;const abort=new AbortController();setPreview({kind:'loading'});void data.read(selected,abort.signal).then(value=>{if(!active)return;if(value.kind==='image'){url=URL.createObjectURL(value.blob);setPreview({kind:'image',url})}else setPreview(value)}).catch(error=>{if(active)setPreview({kind:'error',message:error instanceof Error?error.message:t('archiveInvalid')})});return()=>{active=false;abort.abort();if(url)URL.revokeObjectURL(url)}},[data,selected])
 function toggle(path:string){setExpanded(current=>{const next=new Set(current);next.has(path)?next.delete(path):next.add(path);return next})}
 return <section className="th-archive-preview" data-testid="attachment-reader-body" data-archive-preview>
  {!raw?<p>{t('mediaUnavailable')}</p>:failed?<p role="alert">{t('archiveInvalid')}</p>:!data?<p role="status">{t('archiveLoading')}</p>:<><nav className="th-archive-tree" data-archive-tree aria-label={t('archiveFiles')}>
   {data.tree.length===0?<p>{t('archiveEmpty')}</p>:visibleArchiveNodes(data.tree,expanded).map(({node,depth})=><button key={node.path} type="button" style={{paddingInlineStart:8+depth*14}} {...(node.directory?{'data-archive-toggle':node.path,'aria-expanded':expanded.has(node.path)}:{'data-archive-entry':node.path,'aria-current':selected===node.path?'true':undefined})} onClick={()=>node.directory?toggle(node.path):setSelected(node.path)}><Icon name={node.directory?'folder':'file'} size={16}/><span>{node.name}</span></button>)}
   {(data.truncated||data.skipped>0)&&<small>{t('archiveSkipped')}</small>}
  </nav><div className="th-archive-content" data-archive-content>{!selected?<p>{t('archiveSelect')}</p>:!preview||preview.kind==='loading'?<p role="status">{t('archiveLoading')}</p>:preview.kind==='error'?<p role="alert">{preview.message}</p>:preview.kind==='text'?<pre>{preview.text}</pre>:<img src={preview.url} alt={selected} onError={()=>setPreview({kind:'error',message:t('archiveImageInvalid')})}/>}</div><small className="th-archive-local">{t('archiveLocal')}</small></>}
 </section>
}
