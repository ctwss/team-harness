<template>
 <div class="th-inline-audio" :data-inline-audio="file.id" :data-audio-playing="playing||undefined">
  <component :is="'button'" type="button" data-inline-audio-toggle :aria-label="t(playing?'mediaPause':'mediaPlay')+' · '+file.name" :disabled="!raw" @click="toggle"><span aria-hidden="true">{{playing?'❚❚':'▶'}}</span></component>
  <component :is="'button'" type="button" class="th-inline-audio-open" data-inline-audio-preview :title="file.name" :aria-label="t('attachmentPreview')+' '+file.name" @click="emit('preview',file,$event.currentTarget)"><span><strong>{{file.name}}</strong><small>{{t('fileCardAudio')}} · {{fileSize(file.size)}}{{!raw?' · '+t('attachmentMediaUnavailable'):''}}</small></span></component>
  <component :is="'button'" v-if="raw" type="button" data-inline-audio-download :aria-label="t('download')+' · '+file.name" @click="downloadLocalAttachment(file,raw)"><Icon name="download" :size="16"/></component>
  <span v-if="failed" role="alert" class="th-inline-audio-error">{{t('mediaPlaybackFailed')}}</span>
 </div>
</template>
<script setup lang="ts">
import {computed,onBeforeUnmount,onMounted,ref,watch} from 'vue'
import {fileSize,type ChatAttachment} from '../../../../packages/demo/attachments'
import {acquireLocalAudio,isLocalAudioPlaying,subscribeLocalAudio} from '../../../../packages/demo/browser/local-audio'
import {localFile} from '../../../../packages/demo/browser/local-files'
import {downloadLocalAttachment} from '../../../../packages/demo/browser/download'
import {text as t} from '../../../../packages/demo/i18n'
import Icon from '../Icon.uvue'
const props=defineProps<{file:ChatAttachment}>(),emit=defineEmits<{preview:[file:ChatAttachment,trigger:EventTarget|null]}>()
const raw=computed(()=>localFile(props.file)),playing=ref(false),failed=ref(false)
let owned:ReturnType<typeof acquireLocalAudio>|undefined,unsubscribe:(()=>void)|undefined
const update=()=>{playing.value=isLocalAudioPlaying(raw.value)}
onMounted(()=>{unsubscribe=subscribeLocalAudio(update);update()})
onBeforeUnmount(()=>unsubscribe?.())
watch(raw,(_file,_old,cleanup)=>{failed.value=false;update();cleanup(()=>{owned?.release();owned=undefined})},{immediate:true})
async function toggle(){
 const file=raw.value;if(!file)return
 const current=owned??(owned=acquireLocalAudio(file));failed.value=false
 if(!current.audio.paused){current.audio.pause();return}
 try{await current.audio.play()}catch(error){if(owned===current&&!(error instanceof DOMException&&error.name==='AbortError'))failed.value=true}
}
</script>
