<template>
 <component :is="'button'" type="button" class="th-message-media" :data-message-media="file.id" :title="file.name" :aria-label="hidden?t('attachmentMoreMedia').replace('{count}',String(hidden)):t('attachmentPreview')+' '+file.name" @click="hidden?emit('expand'):emit('preview',file,$event.currentTarget)">
  <template v-if="url&&!failed"><video v-if="video" :src="url" muted preload="metadata" @error="failed=true"/><img v-else :src="url" :alt="file.name" draggable="false" @error="failed=true"/></template>
  <span v-else class="th-media-missing"><Icon :name="video?'browser':'artifacts'" :size="18"/><small>{{t(failed?'attachmentMediaError':'attachmentMediaUnavailable')}}</small></span>
  <span v-if="url&&!failed&&video" class="th-media-play" aria-hidden="true">▶</span><span v-if="hidden" class="th-media-overflow" aria-hidden="true">+{{hidden}}</span>
 </component>
</template>
<script setup lang="ts">
import {computed,ref,watch} from 'vue'
import type {ChatAttachment} from '../../../../packages/demo/attachments'
import {localFile} from '../../../../packages/demo/browser/local-files'
import {text as t} from '../../../../packages/demo/i18n'
import Icon from '../Icon.uvue'
const props=defineProps<{file:ChatAttachment;hidden:number}>(),emit=defineEmits<{preview:[file:ChatAttachment,trigger:EventTarget|null];expand:[]}>()
const url=ref(''),failed=ref(false),video=computed(()=>props.file.type.startsWith('video/'))
watch(()=>localFile(props.file),(raw,_previous,onCleanup)=>{failed.value=false;if(!raw){url.value='';return}const object=URL.createObjectURL(raw);url.value=object;onCleanup(()=>URL.revokeObjectURL(object))},{immediate:true})
</script>
