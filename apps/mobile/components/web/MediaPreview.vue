<template>
 <div ref="root" class="th-media-preview" data-testid="media-preview" :data-kind="kind">
  <p v-if="!raw">{{t('mediaUnavailable')}}</p><p v-else-if="failed" role="alert">{{t('mediaFailed')}}</p><p v-else-if="!url" role="status">{{t('mediaPreparing')}}</p>
  <template v-else>
   <div v-if="kind==='audio'" ref="audioSlot"/><component :is="'video'" v-else ref="player" data-testid="media-player" :aria-label="file.name" playsinline preload="metadata" :src="url" @error="failed=true"/>
   <div class="th-media-controls" role="group" :aria-label="file.name">
    <component :is="'button'" type="button" data-testid="media-toggle" :aria-label="t(state.playing?'mediaPause':'mediaPlay')" @click="controller?.toggle()">{{state.playing?'❚❚':'▶'}}</component>
    <span aria-hidden="true">{{mediaTime(state.current)}}</span><component :is="'input'" type="range" data-testid="media-seek" :aria-label="t('mediaSeek')" min="0" :max="state.duration||1" step="0.1" :value="Math.min(state.current,state.duration||1)" :disabled="!state.duration" @input="seek"/><span aria-hidden="true">{{state.duration?mediaTime(state.duration):'--:--'}}</span>
    <component :is="'button'" type="button" :aria-label="t(state.muted?'mediaUnmute':'mediaMute')" @click="controller?.mute()">{{state.muted?'🔇':'♪'}}</component><component :is="'input'" type="range" data-testid="media-volume" :aria-label="t('mediaVolume')" min="0" max="1" step="0.05" :value="state.muted?0:state.volume" @input="volume"/>
    <component :is="'button'" v-if="kind==='video'" type="button" :aria-label="t(fullscreen?'mediaExitFullScreen':'mediaFullScreen')" @click="fullscreenAction">⛶</component>
   </div><p v-if="state.playFailed" role="alert">{{t('mediaPlaybackFailed')}}</p><p v-if="fullscreenFailed" role="status">{{t('mediaFullScreenFailed')}}</p>
  </template>
 </div>
</template>
<script setup lang="ts">
import {computed,nextTick,onBeforeUnmount,onMounted,ref,watch} from 'vue'
import type {ChatAttachment} from '../../../../packages/demo/attachments'
import {localFile} from '../../../../packages/demo/browser/local-files'
import {emptyMediaState,mediaPlayer,mediaTime,observeMediaFullscreen,toggleMediaFullscreen} from '../../../../packages/demo/browser/media-player'
import {acquireLocalAudio} from '../../../../packages/demo/browser/local-audio'
import {text as t} from '../../../../packages/demo/i18n'
const props=defineProps<{file:ChatAttachment;kind:'audio'|'video'}>()
const raw=computed(()=>localFile(props.file)),url=ref(''),failed=ref(false),state=ref(emptyMediaState()),player=ref<HTMLMediaElement>(),audioSlot=ref<HTMLElement>(),sharedAudio=ref<HTMLAudioElement>(),root=ref<HTMLElement>()
const fullscreen=ref(false),fullscreenFailed=ref(false)
let controller:ReturnType<typeof mediaPlayer>|undefined
let stopFullscreen:(()=>void)|undefined
onMounted(()=>{if(root.value)stopFullscreen=observeMediaFullscreen(root.value,value=>{fullscreen.value=value})})
onBeforeUnmount(()=>stopFullscreen?.())
watch([raw,()=>props.kind],([file,kind],_,cleanup)=>{failed.value=false;fullscreenFailed.value=false;state.value=emptyMediaState();url.value='';sharedAudio.value=undefined;if(!file)return;if(kind==='audio'){const handle=acquireLocalAudio(file);sharedAudio.value=handle.audio;url.value=handle.audio.src;cleanup(()=>handle.release());return}const object=URL.createObjectURL(file);url.value=object;cleanup(()=>URL.revokeObjectURL(object))},{immediate:true})
watch([url,sharedAudio,failed],async([source,audio,bad],_,cleanup)=>{let cancelled=false,current:ReturnType<typeof mediaPlayer>|undefined,slot:HTMLElement|undefined,media:HTMLMediaElement|undefined;const error=()=>{failed.value=true};cleanup(()=>{cancelled=true;current?.dispose();if(controller===current)controller=undefined;if(media&&audio){media.removeEventListener('error',error);if(media.parentElement===slot)media.remove();delete media.dataset.testid;media.removeAttribute('aria-hidden')}});if(!source||bad)return;await nextTick();if(cancelled)return;media=audio??player.value;if(!media)return;if(audio){slot=audioSlot.value;if(!slot)return;media.dataset.testid='media-player';media.setAttribute('aria-hidden','true');slot.append(media);media.addEventListener('error',error);if(media.error){failed.value=true;return}}current=mediaPlayer(media,value=>{state.value=value});controller=current},{immediate:true})
const seek=(event:Event)=>controller?.seek(Number((event.target as HTMLInputElement).value))
const volume=(event:Event)=>controller?.volume(Number((event.target as HTMLInputElement).value))
const fullscreenAction=async()=>{if(root.value)fullscreenFailed.value=!await toggleMediaFullscreen(root.value)}
</script>
