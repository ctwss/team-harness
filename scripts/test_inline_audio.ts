import assert from 'node:assert/strict'
import {acquireLocalAudio,isLocalAudioPlaying,subscribeLocalAudio} from '../packages/demo/browser/local-audio'

class FakeAudio extends EventTarget {
 paused=true;ended=false;src='';preload=''
 async play(){this.paused=false;this.dispatchEvent(new Event('play'))}
 pause(){if(!this.paused){this.paused=true;this.dispatchEvent(new Event('pause'))}}
 removeAttribute(name:string){if(name==='src')this.src=''}
 remove(){}
}
const originalAudio=globalThis.Audio,create=URL.createObjectURL,revoke=URL.revokeObjectURL,revoked:string[]=[]
let next=0,notifications=0
try{
 globalThis.Audio=FakeAudio as unknown as typeof Audio
 URL.createObjectURL=()=>`blob:local-${++next}`
 URL.revokeObjectURL=url=>{revoked.push(url)}
 const fileA=new File(['a'],'a.wav',{type:'audio/wav'}),fileB=new File(['b'],'b.wav',{type:'audio/wav'})
 const unsubscribe=subscribeLocalAudio(()=>notifications++)
 const first=acquireLocalAudio(fileA),same=acquireLocalAudio(fileA),other=acquireLocalAudio(fileB)
 assert.equal(first.audio,same.audio,'the inline card and reader share the same player')
 await first.audio.play();assert.equal(isLocalAudioPlaying(fileA),true)
 await other.audio.play();assert.equal(isLocalAudioPlaying(fileA),false,'starting another file pauses the previous one')
 assert.equal(isLocalAudioPlaying(fileB),true)
 first.release();first.release();assert.deepEqual(revoked,[],'releasing one holder twice cannot release another holder')
 same.release();assert.deepEqual(revoked,['blob:local-1'])
 other.release();assert.deepEqual(revoked,['blob:local-1','blob:local-2'])
 assert.equal(isLocalAudioPlaying(fileB),false);assert.ok(notifications>0)
 unsubscribe()
}finally{globalThis.Audio=originalAudio;URL.createObjectURL=create;URL.revokeObjectURL=revoke}
console.log('PASS local audio: shared holders, exclusive playback, idempotent release and object URL cleanup')
