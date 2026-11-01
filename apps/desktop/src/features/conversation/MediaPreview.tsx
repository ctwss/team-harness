import {useEffect,useLayoutEffect,useRef,useState} from 'react'
import type {ChatAttachment} from '../../../../../packages/demo/attachments'
import {localFile} from '../../../../../packages/demo/browser/local-files'
import {emptyMediaState,mediaPlayer,mediaTime,observeMediaFullscreen,toggleMediaFullscreen} from '../../../../../packages/demo/browser/media-player'
import {acquireLocalAudio} from '../../../../../packages/demo/browser/local-audio'
import {text as t} from '../../../../../packages/demo/i18n'

export function MediaPreview({file,kind}:{file:ChatAttachment;kind:'audio'|'video'}){
 const raw=localFile(file),[source,setSource]=useState<{file:File;url:string}>(),[failed,setFailed]=useState(false),[state,setState]=useState(emptyMediaState)
 const [fullscreen,setFullscreen]=useState(false),[fullscreenFailed,setFullscreenFailed]=useState(false)
 const [sharedAudio,setSharedAudio]=useState<{file:File;audio:HTMLAudioElement}>()
 const player=useRef<HTMLMediaElement|null>(null),controller=useRef<ReturnType<typeof mediaPlayer>|null>(null),root=useRef<HTMLDivElement>(null),audioSlot=useRef<HTMLDivElement>(null)
 useEffect(()=>root.current?observeMediaFullscreen(root.current,setFullscreen):undefined,[])
 useEffect(()=>{setFailed(false);setFullscreenFailed(false);setState(emptyMediaState());if(!raw){setSource(undefined);setSharedAudio(undefined);return}if(kind==='audio'){const handle=acquireLocalAudio(raw);setSharedAudio({file:raw,audio:handle.audio});return()=>handle.release()}const url=URL.createObjectURL(raw);setSource({file:raw,url});return()=>URL.revokeObjectURL(url)},[raw,kind])
 const audio=kind==='audio'&&sharedAudio&&sharedAudio.file===raw?sharedAudio.audio:undefined,url=kind==='audio'?audio?.src:source&&source.file===raw?source.url:undefined
 useLayoutEffect(()=>{const slot=audioSlot.current;if(!audio||!slot||failed)return;player.current=audio;audio.dataset.testid='media-player';audio.setAttribute('aria-hidden','true');slot.append(audio);const error=()=>setFailed(true);audio.addEventListener('error',error);if(audio.error)setFailed(true);return()=>{audio.removeEventListener('error',error);if(audio.parentElement===slot)audio.remove();delete audio.dataset.testid;audio.removeAttribute('aria-hidden');if(player.current===audio)player.current=null}},[audio,failed])
 useEffect(()=>{if(!url||failed||!player.current)return;const current=mediaPlayer(player.current,setState);controller.current=current;return()=>{controller.current=null;current.dispose()}},[url,failed,audio])
 return <div ref={root} className="th-media-preview" data-testid="media-preview" data-kind={kind}>
  {!raw?<p>{t('mediaUnavailable')}</p>:failed?<p role="alert">{t('mediaFailed')}</p>:!url?<p role="status">{t('mediaPreparing')}</p>:<>
   {kind==='audio'?<div ref={audioSlot}/>:<video ref={node=>{player.current=node}} data-testid="media-player" aria-label={file.name} playsInline preload="metadata" src={url} onError={()=>setFailed(true)}/>}
   <div className="th-media-controls" role="group" aria-label={file.name}>
    <button type="button" data-testid="media-toggle" aria-label={t(state.playing?'mediaPause':'mediaPlay')} onClick={()=>void controller.current?.toggle()}>{state.playing?'❚❚':'▶'}</button>
    <span aria-hidden="true">{mediaTime(state.current)}</span><input type="range" data-testid="media-seek" aria-label={t('mediaSeek')} min={0} max={state.duration||1} step="0.1" value={Math.min(state.current,state.duration||1)} disabled={!state.duration} onChange={event=>controller.current?.seek(Number(event.currentTarget.value))}/><span aria-hidden="true">{state.duration?mediaTime(state.duration):'--:--'}</span>
    <button type="button" aria-label={t(state.muted?'mediaUnmute':'mediaMute')} onClick={()=>controller.current?.mute()}>{state.muted?'🔇':'♪'}</button><input type="range" data-testid="media-volume" aria-label={t('mediaVolume')} min={0} max={1} step="0.05" value={state.muted?0:state.volume} onChange={event=>controller.current?.volume(Number(event.currentTarget.value))}/>
    {kind==='video'&&<button type="button" aria-label={t(fullscreen?'mediaExitFullScreen':'mediaFullScreen')} onClick={()=>{const element=root.current;if(element)void toggleMediaFullscreen(element).then(ok=>setFullscreenFailed(!ok))}}>⛶</button>}
   </div>{state.playFailed&&<p role="alert">{t('mediaPlaybackFailed')}</p>}{fullscreenFailed&&<p role="status">{t('mediaFullScreenFailed')}</p>}
  </>}
 </div>
}
