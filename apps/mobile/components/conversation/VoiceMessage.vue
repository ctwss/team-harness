<template>
 <div class="th-voice-message" :data-voice-message="file.id" :data-playing="state?.playing||undefined" role="group" :aria-label="file.name">
  <component :is="'button'" type="button" data-voice-toggle :aria-label="t(state?.playing?'mediaPause':'mediaPlay')+' · '+file.name" :disabled="!raw||!state" @click="toggle"><span aria-hidden="true">{{state?.playing?'❚❚':'▶'}}</span></component>
  <component :is="'input'" type="range" data-voice-progress :aria-label="t('mediaSeek')+' · '+file.name" min="0" :max="state?.duration||0" step="0.1" :value="Math.min(state?.current||0,state?.duration||0)" :disabled="!state?.duration" @input="seek"/>
  <time data-voice-time>{{voiceTime(state?.current||0)}}</time>
  <span v-if="!raw" class="th-voice-status">{{t('attachmentMediaUnavailable')}}</span>
  <span v-else-if="state?.failed" role="alert" class="th-voice-status">{{t('mediaPlaybackFailed')}}</span>
 </div>
</template>
<script setup lang="ts">
import {computed,ref,watch} from 'vue'
import type {ChatAttachment} from '../../../../packages/demo/attachments'
import {acquireLocalAudio} from '../../../../packages/demo/browser/local-audio'
import {localFile} from '../../../../packages/demo/browser/local-files'
import {voiceTime} from '../../../../packages/demo/conversation/voice-message'
import {text as t} from '../../../../packages/demo/i18n'
const props=defineProps<{file:ChatAttachment}>()
const raw=computed(()=>localFile(props.file))
const state=ref<{playing:boolean;current:number;duration:number;failed:boolean}>()
let owned:ReturnType<typeof acquireLocalAudio>|undefined
watch(raw,(file,_old,cleanup)=>{
 state.value=undefined
 if(!file)return
 const handle=acquireLocalAudio(file),audio=handle.audio;owned=handle
 const update=()=>{state.value={playing:!audio.paused&&!audio.ended,current:audio.currentTime||0,duration:Number.isFinite(audio.duration)?audio.duration:0,failed:!!audio.error}}
 const events=['play','pause','ended','timeupdate','durationchange','loadedmetadata','seeked','error'] as const
 events.forEach(event=>audio.addEventListener(event,update));update()
 cleanup(()=>{events.forEach(event=>audio.removeEventListener(event,update));if(owned===handle)owned=undefined;handle.release()})
},{immediate:true})
async function toggle(){
 const current=owned;if(!current)return
 if(!current.audio.paused){current.audio.pause();return}
 try{await current.audio.play()}catch(error){if(owned===current&&state.value&&!(error instanceof DOMException&&error.name==='AbortError'))state.value={...state.value,failed:true}}
}
function seek(event:Event){if(owned){const position=Number((event.target as HTMLInputElement).value);owned.audio.currentTime=position;if(state.value)state.value={...state.value,current:position}}}
</script>
