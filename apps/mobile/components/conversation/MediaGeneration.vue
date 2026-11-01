<template>
 <component :is="canOpen?'button':'div'" :type="canOpen?'button':undefined" :role="canOpen?undefined:'status'" class="th-generated-media" data-testid="media-generation" :data-step-item-id="event.id" :data-media-type="event.mediaType" :data-generation-status="event.status" @click="open">
  <span class="th-generated-media-icon"><Icon :name="event.mediaType==='video'?'browser':'artifacts'" :size="20"/></span><span class="th-generated-media-text"><strong>{{mediaGenerationTitle(event)}}</strong><small>{{mediaGenerationStatus(event)}}</small></span><Icon :name="event.status==='succeeded'?'check':event.status==='failed'?'info':'activity'" :size="16"/>
 </component>
</template>
<script setup lang="ts">
import {computed} from 'vue'
import {mediaGenerationStatus,mediaGenerationTitle,type MediaGenerationEvent} from '../../../../packages/demo/conversation/media-generation'
import type {MarkdownResource} from '../../../../packages/demo/conversation/markdown-resources'
import Icon from '../Icon.uvue'
const props=defineProps<{event:MediaGenerationEvent}>()
const emit=defineEmits<{resource:[value:MarkdownResource];inspect:[]}>()
const canOpen=computed(()=>props.event.status==='succeeded'&&!!props.event.file)
function open(){if(canOpen.value&&props.event.file){emit('inspect');emit('resource',{kind:'attachment',file:props.event.file})}}
</script>
