import {useLayoutEffect,useRef,useState} from 'react'
import {createVoiceSimulation,idleVoiceSimulation,voiceSimulationTime,type VoiceSimulationAction,type VoiceSimulationState} from '../../../../../packages/demo/browser/voice-simulation'
import {text as t} from '../../../../../packages/demo/i18n'
import {Icon} from '../../ui/Icon'
import '../../../../../packages/demo/visual/voice-input.css'

export function useVoiceSimulation(scope:string,onComplete:(action:VoiceSimulationAction)=>void){
 const [snapshot,setSnapshot]=useState<{scope:string;state:VoiceSimulationState}>({scope,state:idleVoiceSimulation}),machine=useRef<ReturnType<typeof createVoiceSimulation>>(),finish=useRef(onComplete)
 useLayoutEffect(()=>{finish.current=onComplete},[onComplete])
 useLayoutEffect(()=>{const current=createVoiceSimulation(window,state=>setSnapshot({scope,state}),action=>finish.current(action));machine.current=current;return()=>{current.dispose();if(machine.current===current)machine.current=undefined}},[scope])
 return {state:snapshot.scope===scope?snapshot.state:idleVoiceSimulation,start:()=>machine.current?.start(),cancel:()=>machine.current?.cancel(),transcribe:(action:VoiceSimulationAction)=>machine.current?.transcribe(action)}
}

export function VoiceCapture({state,onCancel,onAction}:{state:VoiceSimulationState;onCancel:()=>void;onAction:(action:VoiceSimulationAction)=>void}){
 const cancel=useRef<HTMLButtonElement>(null),busy=state.phase==='transcribing'
 useLayoutEffect(()=>{cancel.current?.focus({preventScroll:true})},[])
 return <div className="th-voice-simulation" data-testid="voice-capture" data-voice-state={state.phase} role="group" aria-label={t('voiceStart')} onKeyDown={event=>{if(event.key==='Escape'){event.preventDefault();event.stopPropagation();onCancel()}}}>
  <button ref={cancel} type="button" data-voice-cancel aria-label={t('voiceCancel')} onClick={onCancel}><Icon name="close" size={16}/></button><div className="th-voice-simulation-content"><span className="th-voice-simulation-wave" data-voice-waveform aria-hidden="true"/><span className="th-voice-simulation-time">{voiceSimulationTime(state.elapsed)}</span></div><span className="th-voice-simulation-label" role="status">{t(busy?'voiceTranscribing':'voiceRecording')}</span><button type="button" data-voice-fill disabled={busy} aria-label={t('voiceFill')} onClick={()=>onAction('fill')}><Icon name="type" size={16}/></button><button type="button" data-voice-send disabled={busy} aria-label={t('voiceSend')} onClick={()=>onAction('send')}><Icon name="arrow" size={16}/></button>
 </div>
}
