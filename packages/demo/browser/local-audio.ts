/** Shared local playback for a message card and its reader. File bytes never leave this tab. */
interface Entry {audio:HTMLAudioElement;holders:number;dispose:()=>void}
const entries=new Map<File,Entry>(),listeners=new Set<()=>void>()
let active:Entry|undefined
const notify=()=>{for(const listener of listeners)listener()}

export function subscribeLocalAudio(listener:()=>void){listeners.add(listener);return()=>listeners.delete(listener)}
export function isLocalAudioPlaying(file:File|undefined){const audio=file&&entries.get(file)?.audio;return !!audio&&!audio.paused&&!audio.ended}

export function acquireLocalAudio(file:File){
 let entry=entries.get(file)
 if(!entry){
  const audio=new Audio(),url=URL.createObjectURL(file)
  audio.preload='metadata';audio.src=url
  const current:Entry={audio,holders:0,dispose:()=>{}}
  const play=()=>{if(active&&active!==current)active.audio.pause();active=current;notify()}
  const events=['pause','ended','error'] as const
  audio.addEventListener('play',play);events.forEach(event=>audio.addEventListener(event,notify))
  current.dispose=()=>{audio.removeEventListener('play',play);events.forEach(event=>audio.removeEventListener(event,notify));audio.pause();audio.removeAttribute('src');audio.remove();URL.revokeObjectURL(url);if(active===current)active=undefined;notify()}
  entries.set(file,current);entry=current
 }
 const owned=entry;owned.holders++
 let released=false
 return {audio:owned.audio,release:()=>{if(released)return;released=true;if(--owned.holders===0){entries.delete(file);owned.dispose()}}}
}
