export type VoiceSimulationAction='fill'|'send'
export interface VoiceSimulationState {phase:'idle'|'recording'|'transcribing';elapsed:number;action?:VoiceSimulationAction}
export const idleVoiceSimulation:VoiceSimulationState={phase:'idle',elapsed:0}

/** Local UI state only: no microphone, audio bytes, transcription or message submission. */
export function createVoiceSimulation(win:Window,change:(state:VoiceSimulationState)=>void,complete:(action:VoiceSimulationAction)=>void){
 let state:VoiceSimulationState={...idleVoiceSimulation},started=0,interval:number|undefined,timer:number|undefined,disposed=false
 const clear=()=>{if(interval!==undefined)win.clearInterval(interval);if(timer!==undefined)win.clearTimeout(timer);interval=timer=undefined}
 const publish=(next:VoiceSimulationState)=>{state=next;change({...next})}
 const reset=()=>{clear();state={...idleVoiceSimulation}}
 const transcribe=(action:VoiceSimulationAction)=>{
  if(disposed||state.phase!=='recording')return false
  clear();publish({...state,phase:'transcribing',action})
  timer=win.setTimeout(()=>{timer=undefined;if(disposed||state.phase!=='transcribing'||state.action!==action)return;publish({...idleVoiceSimulation});complete(action)},450)
  return true
 }
 const pagehide=()=>{if(state.phase!=='idle'){reset();change({...state})}}
 win.addEventListener('pagehide',pagehide)
 return {
  start(){if(disposed||state.phase!=='idle')return false;started=Date.now();publish({phase:'recording',elapsed:0});interval=win.setInterval(()=>{if(state.phase!=='recording')return;const elapsed=Math.max(0,Math.min(600,Math.floor((Date.now()-started)/1000)));if(elapsed!==state.elapsed)publish({...state,elapsed});if(elapsed>=600)transcribe('send')},1000);return true},
  cancel(){if(disposed)return;reset();change({...state})},
  reset,
  transcribe,
  dispose(){if(disposed)return;disposed=true;reset();win.removeEventListener('pagehide',pagehide)},
 }
}
export function voiceSimulationTime(seconds:number){const value=Math.max(0,Math.floor(seconds));return String(Math.floor(value/60)).padStart(2,'0')+':'+String(value%60).padStart(2,'0')}
