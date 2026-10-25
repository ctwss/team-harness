import {useState} from 'react'
import type {Artifact} from '../../../../../packages/demo/model'
import {fileSize,type ChatAttachment} from '../../../../../packages/demo/attachments'
import type {ArtifactFamily} from '../../../../../packages/demo/artifacts/queries'
import {fileLibraryView,saveFileLibraryView,attachmentKind,type FileLibraryView} from '../../../../../packages/demo/browser/file-library'
import {downloadArtifact,downloadArtifacts} from '../../../../../packages/demo/browser/download'
import {text as t} from '../../../../../packages/demo/i18n'
import {Icon} from '../../ui/Icon'
import {AttachmentPreview} from './AttachmentPreview'

export interface ConversationFilesProps {
 scope?:string;compact?:boolean;uploads:ChatAttachment[];families:ArtifactFamily[]
 onOpenArtifact:(artifact:Artifact)=>void;onReferenceArtifact:(artifact:Artifact)=>void
 onUseFile:(file:ChatAttachment)=>void;onFileOrigin:(file:ChatAttachment)=>void
}
type ArtifactActions=Pick<ConversationFilesProps,'onOpenArtifact'|'onReferenceArtifact'>
function ArtifactRow({artifact,onOpenArtifact,onReferenceArtifact,children}:{artifact:Artifact;children?:React.ReactNode}&ArtifactActions){
 return <div className="th-resource-row">{children}
  <button type="button" className="th-resource-open" data-resource-artifact={artifact.id} onClick={()=>onOpenArtifact(artifact)}><Icon name={artifact.kind==='website'?'browser':'tasks'} size={18}/><span><strong>{artifact.title}</strong><small>v{artifact.version} · {t(artifact.kind==='website'?'website':'document')}</small></span></button>
  <button type="button" className="th-resource-action" aria-label={t('referenceFile')+' · '+artifact.title+' · v'+artifact.version} title={t('referenceFile')} onClick={()=>onReferenceArtifact(artifact)}><Icon name="plus" size={16}/></button>
  <button type="button" className="th-resource-action" aria-label={t('download')+' · '+artifact.title+' · v'+artifact.version} title={t('download')} onClick={()=>downloadArtifact(artifact)}><Icon name="download" size={16}/></button>
 </div>
}
function GeneratedFile({family,expanded,onExpand,selected,onSelect,...actions}:{family:ArtifactFamily;expanded:boolean;onExpand:(open:boolean)=>void;selected?:boolean;onSelect:(checked:boolean)=>void}&ArtifactActions){
 const {artifact,versions}=family
 return <div className="th-resource-family" data-resource-family={artifact.id}>
  <ArtifactRow artifact={artifact} {...actions}>{selected!==undefined&&<label className="th-resource-check"><input type="checkbox" aria-label={t('selectGeneratedFile')+' · '+artifact.title} checked={selected} onChange={event=>onSelect(event.target.checked)}/></label>}</ArtifactRow>
  {versions.length>1&&<details className="th-resource-versions" open={expanded} onToggle={event=>{if(event.currentTarget.open!==expanded)onExpand(event.currentTarget.open)}}><summary>{t('fileVersions')} · {versions.length}</summary>{versions.slice(1).map(version=><ArtifactRow key={version.id} artifact={version} {...actions}/>)}</details>}
 </div>
}
function FileControls({view,update,uploads,families}:{view:FileLibraryView;update:(patch:Partial<FileLibraryView>)=>void;uploads:ChatAttachment[];families:ArtifactFamily[]}){
 const kinds=[...new Set([...uploads.map(attachmentKind),...families.map(f=>f.artifact.kind??'document')])]
 return <><div className="th-resource-controls"><label className="th-resource-search"><Icon name="search" size={16}/><input type="search" value={view.query} onChange={event=>update({query:event.target.value})} aria-label={t('searchTaskFiles')} placeholder={t('searchTaskFiles')}/></label>{kinds.length>1&&<select aria-label={t('fileType')} value={view.kind} onChange={event=>update({kind:event.target.value})}><option value="all">{t('allFileTypes')}</option>{kinds.map(kind=><option value={kind} key={kind}>{t(kind==='image'?'attachmentImage':kind==='website'?'website':kind==='pdf'?'filePdf':'document')}</option>)}</select>}</div>
  <div className="th-resource-filters" role="group" aria-label={t('files')}>{(['all','uploads','generated'] as const).map(id=><button type="button" key={id} className="th-resource-filter" aria-pressed={view.filter===id} onClick={()=>update({filter:id})}>{t(id==='all'?'allResources':id==='uploads'?'uploadedFiles':'generatedFiles')}<span>{id==='uploads'?uploads.length:id==='generated'?families.length:uploads.length+families.length}</span></button>)}</div>
 </>
}
function BatchDownload({results,picked,selected,onChange}:{results:ArtifactFamily[];picked:Artifact[];selected:Set<string>;onChange:(ids:Set<string>)=>void}){
 function all(checked:boolean){const next=new Set(selected);for(const family of results){if(checked)next.add(family.artifact.id);else next.delete(family.artifact.id)}onChange(next)}
 return <div className="th-resource-batch"><label><input type="checkbox" aria-label={t('selectAllFiles')} checked={!!results.length&&results.every(f=>selected.has(f.artifact.id))} onChange={event=>all(event.target.checked)}/>{t('selectAllFiles')}</label><button className="th-resource-export" data-download-archive type="button" disabled={!picked.length} onClick={()=>downloadArtifacts(picked)}><Icon name="download" size={15}/>{t('downloadSelected')} {picked.length||''}</button></div>
}
export function ConversationFiles({scope='files',compact=false,uploads,families,onUseFile,onFileOrigin,...actions}:ConversationFilesProps){
 const [view,setView]=useState(()=>fileLibraryView(scope)),[file,setFile]=useState<ChatAttachment>(),[selected,setSelected]=useState(new Set<string>())
 function update(patch:Partial<FileLibraryView>){const next={...view,...patch};saveFileLibraryView(scope,next);setView(next)}
 const {query,filter,kind}=view,expanded=new Set(view.expanded)
 const match=(name:string)=>name.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase())
 const files=filter==='generated'?[]:uploads.filter(file=>match(file.name)&&(kind==='all'||attachmentKind(file)===kind))
 const results=filter==='uploads'?[]:families.filter(family=>match(family.artifact.title)&&(kind==='all'||(family.artifact.kind??'document')===kind))
 const picked=families.filter(f=>selected.has(f.artifact.id)).map(f=>f.artifact)
 const batch=families.length>1&&!compact
 return <section className="th-file-library" data-testid="conversation-file-library">
  {(!compact||uploads.length+families.length>1)&&<FileControls view={view} update={update} uploads={uploads} families={families}/>}
  {batch&&<BatchDownload results={results} picked={picked} selected={selected} onChange={setSelected}/>}
  {files.length>0&&<div className="th-resource-section"><h3>{t('uploadedFiles')}</h3>{files.map(file=><div className="th-resource-row" key={file.id}>
   <button type="button" className="th-resource-open" data-context-file-open={file.id} onClick={()=>setFile(file)}><Icon name="paperclip" size={18}/><span><strong>{file.name}</strong><small>{file.type} · {fileSize(file.size)}</small></span></button>
   <button type="button" className="th-resource-action" aria-label={t('useAttachment')} title={t('useAttachment')} onClick={()=>onUseFile(file)}><Icon name="plus" size={16}/></button>
   <button type="button" className="th-resource-action" aria-label={t('attachmentOrigin')} title={t('attachmentOrigin')} onClick={()=>onFileOrigin(file)}><Icon name="external" size={15}/></button>
  </div>)}</div>}
  {results.length>0&&<div className="th-resource-section"><h3>{t('generatedFiles')}</h3>{results.map(family=><GeneratedFile key={family.artifact.id} family={family} {...actions} selected={batch?selected.has(family.artifact.id):undefined} onSelect={checked=>{const next=new Set(selected);if(checked)next.add(family.artifact.id);else next.delete(family.artifact.id);setSelected(next)}} expanded={expanded.has(family.artifact.id)} onExpand={open=>{const next=new Set(expanded);if(open)next.add(family.artifact.id);else next.delete(family.artifact.id);update({expanded:[...next]})}}/>)}</div>}
  {!files.length&&!results.length&&<p className="th-resource-empty">{t(uploads.length+families.length?'noMatchingFiles':'noFiles')}</p>}
  <AttachmentPreview file={file??null} onClose={()=>setFile(undefined)}/>
 </section>
}
