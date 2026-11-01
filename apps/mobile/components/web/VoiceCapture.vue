<template>
 <div class="th-voice-simulation" data-testid="voice-capture" :data-voice-state="state.phase" role="group" :aria-label="t('voiceStart')" @keydown="onKeyDown">
  <component :is="'button'" ref="cancel" type="button" data-voice-cancel :aria-label="t('voiceCancel')" @click="emit('cancel')"><Icon name="close" :size="16"/></component>
  <div class="th-voice-simulation-content"><span class="th-voice-simulation-wave" data-voice-waveform aria-hidden="true"/><span class="th-voice-simulation-time">{{voiceSimulationTime(state.elapsed)}}</span></div>
  <span class="th-voice-simulation-label" role="status">{{t(busy?'voiceTranscribing':'voiceRecording')}}</span>
  <component :is="'button'" type="button" data-voice-fill :disabled="busy" :aria-label="t('voiceFill')" @click="emit('action','fill')"><Icon name="type" :size="16"/></component>
  <component :is="'button'" type="button" data-voice-send :disabled="busy" :aria-label="t('voiceSend')" @click="emit('action','send')"><Icon name="arrow" :size="16"/></component>
 </div>
</template>
<script setup lang="ts">
import {computed,onMounted,ref} from 'vue'
import {voiceSimulationTime,type VoiceSimulationAction,type VoiceSimulationState} from '../../../../packages/demo/browser/voice-simulation'
import {text as t} from '../../../../packages/demo/i18n'
import Icon from '../Icon.uvue'
import '../../../../packages/demo/visual/voice-input.css'
const props=defineProps<{state:VoiceSimulationState}>(),emit=defineEmits<{cancel:[];action:[action:VoiceSimulationAction]}>(),cancel=ref<HTMLButtonElement>(),busy=computed(()=>props.state.phase==='transcribing')
onMounted(()=>cancel.value?.focus({preventScroll:true}))
function onKeyDown(event:KeyboardEvent){if(event.key==='Escape'){event.preventDefault();event.stopPropagation();emit('cancel')}}
</script>
