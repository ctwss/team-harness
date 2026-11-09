<template>
 <div v-if="hasVisible" class="th-message-attachments" data-testid="message-attachments" :data-align="alignEnd?'end':'start'">
  <div v-if="view.media.length" class="th-message-media-grid" :style="{gridTemplateColumns:`repeat(${view.mediaColumns},minmax(0,88px))`}"><MessageMedia v-for="(file,index) in view.media" :key="file.id" :file="file" :hidden="index===view.media.length-1?view.hiddenMedia:0" @preview="(file:ChatAttachment,trigger:EventTarget|null)=>emit('preview',file,trigger)" @expand="expanded=true"/></div>
  <div v-if="view.voices.length" class="th-message-voices"><VoiceMessage v-for="file in view.voices" :key="file.id" :file="file"/></div>
  <InlineHtml v-if="view.html" :file="view.html" @preview="(file:ChatAttachment,trigger:EventTarget|null)=>emit('preview',file,trigger)"/>
  <div v-if="view.files.length" class="th-message-file-list"><template v-for="file in view.files" :key="file.id"><InlineAudio v-if="attachmentReady(file)&&file.type.startsWith('audio/')" :file="file" @preview="(value:ChatAttachment,trigger:EventTarget|null)=>emit('preview',value,trigger)"/><MessageFile v-else :file="file" @preview="(value:ChatAttachment,trigger:EventTarget|null)=>emit('preview',value,trigger)"/></template></div>
  <component :is="'button'" v-if="view.hiddenFiles||expanded" type="button" class="th-message-attachments-toggle" :aria-expanded="expanded" @click="expanded=!expanded">{{t(expanded?'attachmentShowLess':'attachmentShowAll')}}</component>
 </div>
</template>
<script setup lang="ts">
import {computed,ref,watch} from 'vue'
import {attachmentReady,type ChatAttachment} from '../../../../packages/demo/attachments'
import {messageAttachments} from '../../../../packages/demo/conversation/attachment-grid'
import {text as t} from '../../../../packages/demo/i18n'
import MessageMedia from './MessageMedia.vue'
import InlineAudio from './InlineAudio.vue'
import MessageFile from './MessageFile.vue'
import InlineHtml from './InlineHtml.vue'
import VoiceMessage from './VoiceMessage.vue'
const props=defineProps<{files:ChatAttachment[];alignEnd:boolean;separatePlans?:boolean}>(),emit=defineEmits<{preview:[file:ChatAttachment,trigger:EventTarget|null]}>()
const hasVisible=computed(()=>props.files.some(file=>!props.separatePlans||!file.userPlan||!attachmentReady(file)))
const expanded=ref(false),view=computed(()=>messageAttachments(props.files,true,expanded.value,props.separatePlans))
watch(()=>props.files.map(file=>file.id).join('\u0000'),()=>{expanded.value=false})
</script>
