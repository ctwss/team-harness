import {useEffect,useRef,useState} from 'react'
import type {ChatAttachment} from '../../../../../packages/demo/attachments'
import {acquireLocalAudio} from '../../../../../packages/demo/browser/local-audio'
import {localFile} from '../../../../../packages/demo/browser/local-files'
import {voiceTime} from '../../../../../packages/demo/conversation/voice-message'
import {text as t} from '../../../../../packages/demo/i18n'

type Playback={file:File;playing:boolean;current:number;duration:number;failed:boolean}

/** Voice messages have their own compact player; ordinary audio remains a file card. */
export function VoiceMessage({file}:{file:ChatAttachment}){
 const raw=localFile(file),owned=useRef<{file:File;handle:ReturnType<typeof acquireLocalAudio>}>(),[state,setState]=useState<Playback>()
 useEffect(()=>{
  if(!raw)return
  const handle=acquireLocalAudio(raw),audio=handle.audio,current={file:raw,handle}
  owned.current=current
  const update=()=>setState({file:raw,playing:!audio.paused&&!audio.ended,current:audio.currentTime||0,duration:Number.isFinite(audio.duration)?audio.duration:0,failed:!!audio.error})
  const events=['play','pause','ended','timeupdate','durationchange','loadedmetadata','seeked','error'] as const
  events.forEach(event=>audio.addEventListener(event,update));update()
  return()=>{events.forEach(event=>audio.removeEventListener(event,update));if(owned.current===current)owned.current=undefined;handle.release()}
 },[raw])
 const playback=state?.file===raw?state:undefined
 async function toggle(){
  const current=owned.current;if(!raw||current?.file!==raw)return
  if(!current.handle.audio.paused){current.handle.audio.pause();return}
  try{await current.handle.audio.play()}catch(error){if(owned.current===current&&!(error instanceof DOMException&&error.name==='AbortError'))setState(value=>value?.file===raw?{...value,failed:true}:value)}
 }
 return <div className="th-voice-message" data-voice-message={file.id} data-playing={playback?.playing||undefined} role="group" aria-label={file.name}>
  <button type="button" data-voice-toggle aria-label={t(playback?.playing?'mediaPause':'mediaPlay')+' · '+file.name} disabled={!raw||!playback} onClick={()=>void toggle()}><span aria-hidden="true">{playback?.playing?'❚❚':'▶'}</span></button>
  <input type="range" data-voice-progress aria-label={t('mediaSeek')+' · '+file.name} min={0} max={playback?.duration||0} step="0.1" value={Math.min(playback?.current||0,playback?.duration||0)} disabled={!playback?.duration} onChange={event=>{const current=owned.current;if(current&&current.file===raw){const position=Number(event.currentTarget.value);current.handle.audio.currentTime=position;setState(value=>value?.file===raw?{...value,current:position}:value)}}}/>
  <time data-voice-time>{voiceTime(playback?.current||0)}</time>
  {!raw&&<span className="th-voice-status">{t('attachmentMediaUnavailable')}</span>}
  {raw&&playback?.failed&&<span role="alert" className="th-voice-status">{t('mediaPlaybackFailed')}</span>}
 </div>
}
