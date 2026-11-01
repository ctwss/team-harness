<template>
 <div class="th-job-summary" data-testid="job-summary" :data-step-item-id="item.id" :data-job-id="item.jobId">
  <component :is="'button'" v-if="target" type="button" class="th-job-author" data-testid="job-summary-author" :aria-label="t('openChildSummary')+' · '+item.agent" @click="open"><Icon name="team" :size="24"/><span>{{item.agent}}</span></component>
  <div v-else class="th-job-author"><Icon name="team" :size="24"/><span>{{item.agent}}</span></div>
  <div class="th-job-summary-body"><MarkdownBody :source="item.content" variant="chat" :resources="resources" @resource="emit('resource',$event)" @notice="emit('notice',$event)"/><component :is="'button'" type="button" class="th-job-summary-copy" data-testid="job-summary-copy" :aria-label="t(copied?'chatCopied':'copyChildSummary')" :title="t(copied?'chatCopied':'copyChildSummary')" @click="copy"><Icon :name="copied?'check':'copy'" :size="18"/></component></div>
 </div>
</template>
<script setup lang="ts">
import {onUnmounted,ref} from 'vue'
import type {WorkTraceItem} from '../../../../packages/demo/model'
import type {MarkdownResource,MarkdownResources} from '../../../../packages/demo/conversation/markdown-resources'
import {copyBrowserText} from '../../../../packages/demo/web-ui'
import {text as t} from '../../../../packages/demo/i18n'
import Icon from '../Icon.uvue'
import MarkdownBody from '../web/MarkdownBody.vue'
const props=defineProps<{item:Extract<WorkTraceItem,{type:'job-summary'}>;target?:string;resources?:MarkdownResources}>()
const emit=defineEmits<{tool:[id:string,trigger:EventTarget|null];resource:[value:MarkdownResource];notice:[value:string];inspect:[]}>()
const copied=ref(false)
let timer:ReturnType<typeof setTimeout>|undefined,alive=true
onUnmounted(()=>{alive=false;clearTimeout(timer)})
function open(event:MouseEvent){if(props.target){emit('inspect');emit('tool',props.target,event.currentTarget)}}
async function copy(){const ok=await copyBrowserText(props.item.content);if(!alive)return;if(!ok){emit('notice',t('copyFailed'));return}clearTimeout(timer);copied.value=true;timer=setTimeout(()=>copied.value=false,1200)}
</script>
