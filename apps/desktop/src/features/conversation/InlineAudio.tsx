import {useEffect,useRef,useState,useSyncExternalStore} from 'react'
import {fileSize,type ChatAttachment} from '../../../../../packages/demo/attachments'
import {acquireLocalAudio,isLocalAudioPlaying,subscribeLocalAudio} from '../../../../../packages/demo/browser/local-audio'
import {localFile} from '../../../../../packages/demo/browser/local-files'
import {downloadLocalAttachment} from '../../../../../packages/demo/browser/download'
import {text as t} from '../../../../../packages/demo/i18n'
import {Icon} from '../../ui/Icon'

export function InlineAudio({file,onPreview}:{file:ChatAttachment;onPreview:(file:ChatAttachment,trigger:HTMLElement)=>void}){
 const raw=localFile(file),owned=useRef<{file:File;handle:ReturnType<typeof acquireLocalAudio>}>(),[failedFor,setFailedFor]=useState<File>()
 const playing=useSyncExternalStore(subscribeLocalAudio,()=>isLocalAudioPlaying(raw),()=>false),failed=!!raw&&failedFor===raw
 useEffect(()=>()=>{const current=owned.current;if(current&&current.file===raw){current.handle.release();owned.current=undefined}},[raw])
 async function toggle(){
  if(!raw)return
  if(owned.current&&owned.current.file!==raw){owned.current.handle.release();owned.current=undefined}
  const current=owned.current??(owned.current={file:raw,handle:acquireLocalAudio(raw)});setFailedFor(undefined)
  if(!current.handle.audio.paused){current.handle.audio.pause();return}
  try{await current.handle.audio.play()}catch(error){if(owned.current===current&&!(error instanceof DOMException&&error.name==='AbortError'))setFailedFor(raw)}
 }
 return <div className="th-inline-audio" data-inline-audio={file.id} data-audio-playing={playing||undefined}>
  <button type="button" data-inline-audio-toggle aria-label={t(playing?'mediaPause':'mediaPlay')+' · '+file.name} disabled={!raw} onClick={()=>void toggle()}><span aria-hidden="true">{playing?'❚❚':'▶'}</span></button>
  <button type="button" className="th-inline-audio-open" data-inline-audio-preview title={file.name} aria-label={t('attachmentPreview')+' '+file.name} onClick={event=>onPreview(file,event.currentTarget)}><span><strong>{file.name}</strong><small>{t('fileCardAudio')} · {fileSize(file.size)}{!raw?' · '+t('attachmentMediaUnavailable'):''}</small></span></button>
  {raw&&<button type="button" data-inline-audio-download aria-label={t('download')+' · '+file.name} onClick={()=>downloadLocalAttachment(file,raw)}><Icon name="download" size={16}/></button>}
  {failed&&<span role="alert" className="th-inline-audio-error">{t('mediaPlaybackFailed')}</span>}
 </div>
}
