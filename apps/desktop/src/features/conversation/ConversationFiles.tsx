import {useRef,useState} from 'react'
import type {Artifact} from '../../../../../packages/demo/model'
import {attachmentReady,attachmentUploadLabel,fileSize,type ChatAttachment} from '../../../../../packages/demo/attachments'
import type {ArtifactFamily} from '../../../../../packages/demo/artifacts/queries'
import {fileLibraryView,saveFileLibraryView,attachmentKind,availableFileCategories,browseFileGroups,browseGroupLabel,downloadFileGroups,recordedDownloads,type FileLibraryView} from '../../../../../packages/demo/browser/file-library'
import {downloadArtifact,downloadRecordedFiles,MAX_ARCHIVE_FILES,type RecordedDownload} from '../../../../../packages/demo/browser/download'
import {text as t} from '../../../../../packages/demo/i18n'
import {Icon} from '../../ui/Icon'
import {AttachmentPreview} from './AttachmentPreview'
import type {ReplyFile,ReplyLink,ToolSelection} from '../../../../../packages/demo/conversation/tool-detail'
import type {AnswerLinkCommand} from '../../../../../packages/demo/conversation/answer-link'
import {ConversationLinkRow} from './ConversationLinkRow'
import type {AttachmentSource} from '../../../../../packages/demo/conversation/attachment-reader'

export interface ConversationFilesProps {
 scope?:string;compact?:boolean;groupByDate?:boolean;uploads:ChatAttachment[];families:ArtifactFamily[];replies?:ReplyFile[];links?:ReplyLink[]
 onOpenArtifact:(artifact:Artifact)=>void;onReferenceArtifact:(artifact:Artifact)=>void
 onUseFile:(file:ChatAttachment)=>void;onFileOrigin:(file:ChatAttachment)=>void
 onOpenFile?:(file:ChatAttachment,source?:AttachmentSource,trigger?:HTMLElement)=>boolean
 onOpenLink?:(selection:ToolSelection,trigger?:HTMLElement)=>void
 onLocateLink?:(reply:ReplyLink)=>void;onLinkAction?:(reply:ReplyLink,command:AnswerLinkCommand)=>Promise<boolean|undefined>
}
type ArtifactActions=Pick<ConversationFilesProps,'onOpenArtifact'|'onReferenceArtifact'>
function ArtifactRow({artifact,onOpenArtifact,onReferenceArtifact}:{artifact:Artifact}&ArtifactActions){
 return <div className="th-resource-row">
  <button type="button" className="th-resource-open" data-resource-artifact={artifact.id} onClick={()=>onOpenArtifact(artifact)}><Icon name={artifact.kind==='website'?'browser':'tasks'} size={18}/><span><strong>{artifact.title}</strong><small>v{artifact.version} · {t(artifact.kind==='website'?'website':'document')}</small></span></button>
  <button type="button" className="th-resource-action" aria-label={t('referenceFile')+' · '+artifact.title+' · v'+artifact.version} title={t('referenceFile')} onClick={()=>onReferenceArtifact(artifact)}><Icon name="plus" size={16}/></button>
  <button type="button" className="th-resource-action" aria-label={t('download')+' · '+artifact.title+' · v'+artifact.version} title={t('download')} onClick={()=>downloadArtifact(artifact)}><Icon name="download" size={16}/></button>
 </div>
}
function GeneratedFile({family,expanded,onExpand,...actions}:{family:ArtifactFamily;expanded:boolean;onExpand:(open:boolean)=>void}&ArtifactActions){
 const {artifact,versions}=family
 return <div className="th-resource-family" data-resource-family={artifact.id}>
  <ArtifactRow artifact={artifact} {...actions}/>
  {versions.length>1&&<details className="th-resource-versions" open={expanded} onToggle={event=>{if(event.currentTarget.open!==expanded)onExpand(event.currentTarget.open)}}><summary>{t('fileVersions')} · {versions.length}</summary>{versions.slice(1).map(version=><ArtifactRow key={version.id} artifact={version} {...actions}/>)}</details>}
 </div>
}
function FileControls({view,update,uploads,families,replies,links,kinds,kind}:{view:FileLibraryView;update:(patch:Partial<FileLibraryView>)=>void;uploads:ChatAttachment[];families:ArtifactFamily[];replies:ReplyFile[];links:ReplyLink[];kinds:ReturnType<typeof availableFileCategories>;kind:string}){
 return <><div className="th-resource-controls"><label className="th-resource-search"><Icon name="search" size={16}/><input type="search" value={view.query} onChange={event=>update({query:event.target.value})} aria-label={t('searchTaskFiles')} placeholder={t('searchTaskFiles')}/></label></div>
  <div className="th-file-kinds" role="group" aria-label={t('fileType')}><button type="button" data-file-kind="all" aria-pressed={kind==='all'} onClick={()=>update({kind:'all'})}>{t('allFileTypes')}</button>{kinds.map(category=><button type="button" key={category.id} data-file-kind={category.id} aria-pressed={kind===category.id} onClick={()=>update({kind:category.id})}>{t(category.label)}</button>)}</div>
  <div className="th-resource-filters" role="group" aria-label={t('files')}>{(['all','uploads','generated',...(replies.length||links.length?['replies' as const]:[])] as const).map(id=><button type="button" key={id} className="th-resource-filter" aria-pressed={view.filter===id} onClick={()=>update({filter:id})}>{t(id==='all'?'allResources':id==='uploads'?'uploadedFiles':id==='generated'?'generatedFiles':'replyFiles')}<span>{id==='uploads'?uploads.length:id==='generated'?families.length:id==='replies'?replies.length+links.length:uploads.length+families.length+replies.length+links.length}</span></button>)}</div>
 </>
}
function BatchDownload({items,picked,selected,onChange,onCancel}:{items:RecordedDownload[];picked:RecordedDownload[];selected:Set<string>;onChange:(ids:Set<string>)=>void;onCancel:()=>void}){
 const all=!!items.length&&picked.length===items.length
 return <section className="th-file-batch-mode" data-file-download-mode onKeyDown={event=>{if(event.key==='Escape'){event.preventDefault();event.stopPropagation();onCancel()}}}>
  <header className="th-resource-batch"><label><input type="checkbox" aria-label={t('selectAllFiles')} ref={node=>{if(node)node.indeterminate=picked.length>0&&!all}} checked={all} onChange={event=>onChange(new Set(event.target.checked?items.map(item=>item.key):[]))}/>{t('selectAllFiles')}</label><button type="button" data-file-batch-cancel onClick={onCancel}>{t('cancel')}</button></header>
  <p className="th-file-batch-hint">{t('fileBatchHint')}</p>
  {downloadFileGroups(items).map(group=><section className="th-resource-section" key={group.id}><h3>{t(group.id==='today'?'fileBatchToday':group.id==='yesterday'?'fileBatchYesterday':group.id==='earlier'?'fileBatchEarlier':'fileBatchUnknown')}</h3>{group.items.map(item=>{const name=item.kind==='artifact'?item.artifact.title:item.file.name;return <label className="th-resource-row th-file-batch-row" key={item.key} data-batch-entry={item.key} data-resource-family={item.kind==='artifact'?item.artifact.id:undefined}><input type="checkbox" aria-label={t(item.kind==='artifact'?'selectGeneratedFile':'selectRecordedFile')+' · '+name} checked={selected.has(item.key)} onChange={event=>{const next=new Set(selected);if(event.target.checked)next.add(item.key);else next.delete(item.key);onChange(next)}}/><Icon name={item.kind==='artifact'?(item.artifact.kind==='website'?'browser':'tasks'):'paperclip'} size={18}/><span><strong>{name}</strong><small>{item.kind==='artifact'?'v'+item.artifact.version:item.kind==='upload'?t('uploadedFiles'):t('replyFiles')+' · '+item.taskTitle+' · '+t('attempt')+' '+item.attempt}</small></span></label>})}</section>)}
  {!items.length&&<p className="th-resource-empty">{t('noFiles')}</p>}
  <footer className="th-file-batch-footer">{picked.length>MAX_ARCHIVE_FILES&&<span role="alert">{t('fileBatchLimit')}</span>}<button className="th-resource-export" data-download-archive type="button" disabled={!picked.length||picked.length>MAX_ARCHIVE_FILES} onClick={()=>downloadRecordedFiles(picked)}><Icon name="download" size={15}/>{t('downloadSelected')} {picked.length||''}</button></footer>
 </section>
}
export function ConversationFiles({scope='files',compact=false,groupByDate=false,uploads,families,replies=[],links=[],onUseFile,onFileOrigin,onOpenFile,onOpenLink,onLocateLink,onLinkAction,...actions}:ConversationFilesProps){
 const [view,setView]=useState(()=>fileLibraryView(scope)),[file,setFile]=useState<ChatAttachment>(),[selected,setSelected]=useState(new Set<string>()),[downloadMode,setDownloadMode]=useState(false)
 const root=useRef<HTMLElement>(null)
 function update(patch:Partial<FileLibraryView>){const next={...view,...patch};saveFileLibraryView(scope,next);setView(next)}
 const {query,filter}=view,expanded=new Set(view.expanded),kinds=availableFileCategories([...uploads,...replies.map(item=>item.file)],families,links),kind=kinds.some(item=>item.id===view.kind)?view.kind:'all'
 const match=(name:string)=>name.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase())
 const files=filter==='all'||filter==='uploads'?uploads.filter(file=>match(file.name)&&(kind==='all'||attachmentKind(file)===kind)):[]
 const results=filter==='all'||filter==='generated'?families.filter(family=>match(family.artifact.title)&&(kind==='all'||(family.artifact.kind??'document')===kind)):[]
 const replyResults=filter==='all'||filter==='replies'?replies.filter(item=>match(item.file.name)&&(kind==='all'||attachmentKind(item.file)===kind)):[]
 const linkResults=filter==='all'||filter==='replies'?links.filter(item=>(match(item.link.title)||match(item.link.url))&&(kind==='all'||kind==='link')):[]
 const groups=browseFileGroups(files,results,replyResults,linkResults,groupByDate)
 const downloads=recordedDownloads(families,uploads,replies),picked=downloads.filter(item=>selected.has(item.key))
 const batch=downloads.length>0&&!compact
 function openFile(file:ChatAttachment,source?:AttachmentSource,trigger?:HTMLElement){if(!onOpenFile?.(file,source,trigger))setFile(file)}
 function mode(active:boolean){setDownloadMode(active);setSelected(new Set());requestAnimationFrame(()=>root.current?.querySelector<HTMLElement>(active?'[aria-label="'+t('selectAllFiles')+'"]':'[data-file-batch-open]')?.focus({preventScroll:true}))}
 return <section ref={root} className="th-file-library" data-testid="conversation-file-library">
  {downloadMode?<BatchDownload items={downloads} picked={picked} selected={selected} onChange={setSelected} onCancel={()=>mode(false)}/>:<>
  {batch&&<div className="th-file-batch-entry"><button type="button" data-file-batch-open onClick={()=>mode(true)}><Icon name="download" size={16}/>{t('fileBatchOpen')}</button></div>}
  {(!compact||uploads.length+families.length+replies.length+links.length>1)&&<FileControls view={view} update={update} uploads={uploads} families={families} replies={replies} links={links} kinds={kinds} kind={kind}/>}
  {groups.map(group=><div className="th-resource-section" data-file-group={group.id} key={group.id}><h3>{t(browseGroupLabel(group.id))}</h3>{group.items.map(item=>item.kind==='upload'?<div className="th-resource-row" key={item.key}>
   <button type="button" className="th-resource-open" data-context-file-open={item.file.id} disabled={!attachmentReady(item.file)} onClick={event=>openFile(item.file,undefined,event.currentTarget)}><Icon name="paperclip" size={18}/><span><strong>{item.file.name}</strong><small>{attachmentUploadLabel(item.file)??(item.file.type+' · '+fileSize(item.file.size))}</small></span></button>
   <button type="button" className="th-resource-action" aria-label={t('useAttachment')} title={t('useAttachment')} disabled={!attachmentReady(item.file)} onClick={()=>onUseFile(item.file)}><Icon name="plus" size={16}/></button>
   <button type="button" className="th-resource-action" aria-label={t('attachmentOrigin')} title={t('attachmentOrigin')} onClick={()=>onFileOrigin(item.file)}><Icon name="external" size={15}/></button>
  </div>:item.kind==='artifact'?<GeneratedFile key={item.key} family={item.family} {...actions} expanded={expanded.has(item.family.artifact.id)} onExpand={open=>{const next=new Set(expanded);if(open)next.add(item.family.artifact.id);else next.delete(item.family.artifact.id);update({expanded:[...next]})}}/>:item.kind==='link'?<ConversationLinkRow key={item.key} reply={item.reply} onOpen={onOpenLink} onLocate={onLocateLink} onAction={onLinkAction}/>:<div className="th-resource-row" key={item.key}><button type="button" className="th-resource-open" data-reply-file={item.reply.file.id} data-reply-attempt={item.reply.attempt} onClick={event=>openFile(item.reply.file,{taskId:item.reply.taskId,attempt:item.reply.attempt,origin:'reply'},event.currentTarget)}><Icon name="paperclip" size={18}/><span><strong>{item.reply.file.name}</strong><small>{t('replyFileSummary')} · {item.reply.taskTitle} · {t('attempt')} {item.reply.attempt} · {fileSize(item.reply.file.size)}</small></span></button></div>)}</div>)}
  {!groups.length&&<p className="th-resource-empty">{t(uploads.length+families.length+replies.length+links.length?'noMatchingFiles':'noFiles')}</p>}
  </>}
  <AttachmentPreview file={file??null} onClose={()=>setFile(undefined)}/>
 </section>
}
