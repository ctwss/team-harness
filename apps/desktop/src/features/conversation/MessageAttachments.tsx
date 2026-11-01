import {useEffect,useState} from 'react'
import {attachmentReady,type ChatAttachment} from '../../../../../packages/demo/attachments'
import {localFile} from '../../../../../packages/demo/browser/local-files'
import {messageAttachments} from '../../../../../packages/demo/conversation/attachment-grid'
import {text as t} from '../../../../../packages/demo/i18n'
import {Icon} from '../../ui/Icon'
import {InlineAudio} from './InlineAudio'
import {MessageFile} from './MessageFile'
import {InlineHtml} from './InlineHtml'
import {VoiceMessage} from './VoiceMessage'

function Media({file,hidden,onPreview,onExpand}:{file:ChatAttachment;hidden:number;onPreview:(file:ChatAttachment,trigger:HTMLElement)=>void;onExpand:()=>void}){
 const raw=localFile(file),[url,setUrl]=useState(''),[failed,setFailed]=useState(false)
 useEffect(()=>{setFailed(false);if(!raw){setUrl('');return}const object=URL.createObjectURL(raw);setUrl(object);return()=>URL.revokeObjectURL(object)},[raw])
 const video=file.type.startsWith('video/'),available=!!url&&!failed
 return <button type="button" className="th-message-media" data-message-media={file.id} title={file.name} aria-label={hidden?t('attachmentMoreMedia').replace('{count}',String(hidden)):t('attachmentPreview')+' '+file.name} onClick={event=>hidden?onExpand():onPreview(file,event.currentTarget)}>
  {available?(video?<video src={url} muted preload="metadata" onError={()=>setFailed(true)}/>:<img src={url} alt={file.name} draggable={false} onError={()=>setFailed(true)}/>):<span className="th-media-missing"><Icon name={video?'browser':'artifacts'} size={18}/><small>{t(failed?'attachmentMediaError':'attachmentMediaUnavailable')}</small></span>}
  {available&&video&&<span className="th-media-play" aria-hidden="true">▶</span>}{hidden>0&&<span className="th-media-overflow" aria-hidden="true">+{hidden}</span>}
 </button>
}

export function MessageAttachments({files,onPreview,alignEnd=true,separatePlans=false}:{files:ChatAttachment[];onPreview:(file:ChatAttachment,trigger?:HTMLElement)=>void;alignEnd?:boolean;separatePlans?:boolean}){
 const [expanded,setExpanded]=useState(false),[mobile,setMobile]=useState(()=>matchMedia('(max-width: 560px)').matches)
 useEffect(()=>{const query=matchMedia('(max-width: 560px)'),change=()=>setMobile(query.matches);query.addEventListener('change',change);return()=>query.removeEventListener('change',change)},[])
 if(!files.length||separatePlans&&files.every(file=>file.userPlan&&attachmentReady(file)))return null
 const view=messageAttachments(files,mobile,expanded,separatePlans)
 return <div className="th-message-attachments" data-testid="message-attachments" data-align={alignEnd?'end':'start'}>
  {!!view.media.length&&<div className="th-message-media-grid" style={{gridTemplateColumns:`repeat(${view.mediaColumns},minmax(0,88px))`}}>{view.media.map((file,index)=><Media key={file.id} file={file} hidden={index===view.media.length-1?view.hiddenMedia:0} onPreview={onPreview} onExpand={()=>setExpanded(true)}/>)}</div>}
  {!!view.voices.length&&<div className="th-message-voices">{view.voices.map(file=><VoiceMessage key={file.id} file={file}/>)}</div>}
  {view.html&&<InlineHtml file={view.html} onPreview={onPreview}/>}
  {!!view.files.length&&<div className="th-message-file-list">{view.files.map(file=>attachmentReady(file)&&file.type.startsWith('audio/')?<InlineAudio key={file.id} file={file} onPreview={onPreview}/>:<MessageFile key={file.id} file={file} onPreview={onPreview}/>)}</div>}
  {(view.hiddenFiles>0||expanded)&&<button type="button" className="th-message-attachments-toggle" aria-expanded={expanded} onClick={()=>setExpanded(!expanded)}>{t(expanded?'attachmentShowLess':'attachmentShowAll')}</button>}
 </div>
}
