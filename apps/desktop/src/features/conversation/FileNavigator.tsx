import {useEffect,useMemo,useRef,useState} from 'react'
import {fileNavigatorEntries,navigatorSelected} from '../../../../../packages/demo/conversation/file-navigator'
import type {AttachmentSelection} from '../../../../../packages/demo/conversation/attachment-reader'
import type {Snapshot} from '../../../../../packages/demo/model'
import {navigatorDownloads,observeNavigatorResize} from '../../../../../packages/demo/browser/file-navigator'
import {downloadRecordedFiles,MAX_ARCHIVE_FILES} from '../../../../../packages/demo/browser/download'
import {text as t} from '../../../../../packages/demo/i18n'
import {Icon} from '../../ui/Icon'
import '../../../../../packages/demo/visual/file-navigator.css'

export function FileNavigator({data,scope,selection,onOpen,onClose}:{data:Snapshot;scope:string;selection?:AttachmentSelection;onOpen:(selection:AttachmentSelection)=>void;onClose:()=>void}){
 const entries=useMemo(()=>fileNavigatorEntries(data,scope),[data,scope]),current=navigatorSelected(entries,selection)
 const [query,setQuery]=useState(''),[selecting,setSelecting]=useState(false),[selected,setSelected]=useState<string[]>([]),[width,setWidth]=useState(260),[error,setError]=useState('')
 const handle=useRef<HTMLDivElement>(null),downloads=useMemo(()=>navigatorDownloads(entries),[entries]),available=useMemo(()=>new Set(downloads.map(item=>item.key)),[downloads]),selectedKeys=useMemo(()=>new Set(selected),[selected]),visible=entries.filter(item=>item.file.name.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase())),selectedDownloads=downloads.filter(item=>selectedKeys.has(item.key))
 const visibleAvailable=visible.filter(item=>available.has(item.key)),all=visibleAvailable.length>0&&visibleAvailable.every(item=>selectedKeys.has(item.key))
 useEffect(()=>handle.current?observeNavigatorResize(handle.current,setWidth):undefined,[])
 function toggle(key:string){setSelected(previous=>{const live=previous.filter(item=>available.has(item));return live.includes(key)?live.filter(item=>item!==key):live.length<MAX_ARCHIVE_FILES?[...live,key]:live})}
 function toggleAll(){const keys=new Set(visibleAvailable.map(item=>item.key));setSelected(previous=>{const live=previous.filter(key=>available.has(key));return all?live.filter(key=>!keys.has(key)):[...new Set([...live,...keys])].slice(0,MAX_ARCHIVE_FILES)})}
 function download(){try{downloadRecordedFiles(selectedDownloads);setError('')}catch{setError(t('fileNavigatorDownloadFailed'))}}
 return <aside className="th-file-navigator" data-testid="file-navigator" aria-label={t('fileNavigatorTask')} style={{width}} onKeyDown={event=>{if(event.key==='Escape'){event.preventDefault();event.stopPropagation();if(query)setQuery('');else onClose()}}}>
  <div ref={handle} className="th-file-navigator-resize" role="separator" tabIndex={0} aria-label={t('fileNavigatorResize')} aria-orientation="vertical" aria-valuemin={208} aria-valuemax={420} aria-valuenow={width}/>
  <div className="th-file-navigator-inner"><input className="th-file-navigator-search" aria-label={t('fileNavigatorSearch')} placeholder={t('fileNavigatorSearch')} value={query} onChange={event=>setQuery(event.target.value)}/><div className="th-file-navigator-heading"><Icon name="folder" size={14}/><strong>{t('fileNavigatorTask')} · {entries.length}</strong><button type="button" className="th-file-navigator-action" aria-label={t(selecting?'fileNavigatorCancel':'fileNavigatorSelect')} aria-pressed={selecting} onClick={()=>{setSelecting(!selecting);setSelected([]);setError('')}}><Icon name={selecting?'close':'listChecks'} size={16}/></button></div>
   <div className="th-file-navigator-list">{visible.length?visible.map(item=><button type="button" key={item.key} className="th-file-navigator-row" data-navigator-file={item.key} data-navigator-file-id={item.file.id} aria-current={current===item.key?'true':undefined} role={selecting?'checkbox':undefined} aria-checked={selecting?selectedKeys.has(item.key):undefined} disabled={selecting&&!available.has(item.key)} onClick={()=>selecting?toggle(item.key):onOpen(item.selection)}>{selecting?<span className="th-file-navigator-box">{selectedKeys.has(item.key)&&<Icon name="check" size={12}/>}</span>:<Icon name="file" size={15}/>}<span>{item.file.name}</span></button>):<p className="th-file-navigator-empty">{t(entries.length?'fileNavigatorNoResults':'fileNavigatorEmpty')}</p>}</div>
   {selecting&&<><p className="th-file-navigator-hint">{t('fileNavigatorBatchHint')}</p>{error&&<p role="status" className="th-file-navigator-hint">{error}</p>}<div className="th-file-navigator-footer"><label><input type="checkbox" checked={all} disabled={!visibleAvailable.length} onChange={toggleAll}/>{t('fileNavigatorSelectAll')}</label><button type="button" className="th-file-navigator-action" aria-label={t('fileNavigatorDownload')} disabled={!selectedDownloads.length} onClick={download}><Icon name="download" size={16}/></button><button type="button" className="th-file-navigator-action" aria-label={t('fileNavigatorCancel')} onClick={()=>{setSelecting(false);setSelected([]);setError('')}}><Icon name="close" size={16}/></button></div></>}
  </div>
 </aside>
}
