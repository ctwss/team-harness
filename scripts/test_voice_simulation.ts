import assert from 'node:assert/strict'
import {createVoiceSimulation,voiceSimulationTime,type VoiceSimulationAction,type VoiceSimulationState} from '../packages/demo/browser/voice-simulation'

const callbacks=new Map<number,{fn:()=>void;repeat:boolean}>(),listeners=new Map<string,()=>void>()
let next=1,now=0
const win={
 setInterval(fn:()=>void){const id=next++;callbacks.set(id,{fn,repeat:true});return id},
 clearInterval(id:number){callbacks.delete(id)},
 setTimeout(fn:()=>void){const id=next++;callbacks.set(id,{fn,repeat:false});return id},
 clearTimeout(id:number){callbacks.delete(id)},
 addEventListener(type:string,fn:()=>void){listeners.set(type,fn)},
 removeEventListener(type:string){listeners.delete(type)},
} as unknown as Window
function run(repeat:boolean){for(const [id,item] of [...callbacks])if(item.repeat===repeat){if(!repeat)callbacks.delete(id);item.fn()}}
const originalNow=Date.now,states:VoiceSimulationState[]=[],completed:VoiceSimulationAction[]=[]
try{
 Date.now=()=>now
 const voice=createVoiceSimulation(win,state=>states.push(state),action=>completed.push(action))
 assert.equal(voice.start(),true);assert.equal(voice.start(),false)
 now=64000;run(true);assert.equal(states.at(-1)?.elapsed,64);assert.equal(voiceSimulationTime(64),'01:04')
 assert.equal(voice.transcribe('fill'),true);assert.equal(states.at(-1)?.phase,'transcribing');run(false)
 assert.deepEqual(completed,['fill']);assert.equal(states.at(-1)?.phase,'idle')
 assert.equal(voice.start(),true);voice.transcribe('send');voice.cancel();run(false)
 assert.deepEqual(completed,['fill'],'cancel prevents a pending completion')
 assert.equal(voice.start(),true);now+=600000;run(true)
 assert.equal(states.at(-1)?.phase,'transcribing');assert.equal(states.at(-1)?.elapsed,600);run(false)
 assert.deepEqual(completed,['fill','send'],'ten minute limit completes the same simulated state machine')
 assert.equal(voice.start(),true);listeners.get('pagehide')?.();assert.equal(states.at(-1)?.phase,'idle');assert.equal(callbacks.size,0)
 voice.dispose();assert.equal(listeners.size,0);assert.equal(voice.start(),false);assert.equal(callbacks.size,0)
}finally{Date.now=originalNow}
console.log('PASS voice simulation timing, cancellation, page lifecycle and cleanup')
