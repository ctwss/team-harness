/** The browser owns decoding; both clients share playback state and commands. */
export interface MediaPlayerState {playing:boolean;current:number;duration:number;volume:number;muted:boolean;playFailed:boolean}
export const emptyMediaState=():MediaPlayerState=>({playing:false,current:0,duration:0,volume:1,muted:false,playFailed:false})
export function mediaTime(seconds:number){
 if(!Number.isFinite(seconds))return '--:--'
 const whole=Math.max(0,Math.floor(seconds)),hours=Math.floor(whole/3600),minutes=Math.floor(whole/60)%60,rest=whole%60
 return (hours?hours+':'+String(minutes).padStart(2,'0'):String(minutes))+':'+String(rest).padStart(2,'0')
}
export function observeMediaFullscreen(root:HTMLElement,change:(active:boolean)=>void){
 const update=()=>change(document.fullscreenElement===root)
 document.addEventListener('fullscreenchange',update);update()
 return()=>document.removeEventListener('fullscreenchange',update)
}
export async function toggleMediaFullscreen(root:HTMLElement){
 try{if(document.fullscreenElement===root)await document.exitFullscreen();else if(root.requestFullscreen)await root.requestFullscreen();else return false;return true}catch{return false}
}
export function mediaPlayer(media:HTMLMediaElement,change:(state:MediaPlayerState)=>void){
 let playFailed=false,disposed=false
 const update=()=>{if(!disposed)change({playing:!media.paused&&!media.ended,current:media.currentTime||0,duration:Number.isFinite(media.duration)?media.duration:0,volume:media.volume,muted:media.muted,playFailed})}
 const events=['loadedmetadata','durationchange','timeupdate','play','pause','volumechange','ended'] as const
 events.forEach(event=>media.addEventListener(event,update));update()
 return {
  toggle:async()=>{playFailed=false;if(media.paused){try{await media.play()}catch{playFailed=true}}else media.pause();update()},
  seek:(value:number)=>{if(Number.isFinite(media.duration)&&media.duration>0)media.currentTime=Math.max(0,Math.min(value,media.duration))},
  volume:(value:number)=>{media.volume=Math.max(0,Math.min(value,1));media.muted=false},
  mute:()=>{media.muted=!media.muted},
  dispose:()=>{disposed=true;events.forEach(event=>media.removeEventListener(event,update));media.pause()}
 }
}
