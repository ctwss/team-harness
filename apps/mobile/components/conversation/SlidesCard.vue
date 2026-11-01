<template><section v-if="output?.mode==='outline'" class="th-slides-outline" data-testid="slides-outline" :data-step-item-id="item.id"><header><Icon name="artifacts" :size="16"/><strong>{{output.title||t('slidesOutline')}}</strong><small>{{status?t(status):t('slidesPages').replace('{count}',String(output.pages.length))}}</small><component :is="'button'" v-if="output.pages.length>3&&!progress" type="button" data-slides-toggle :aria-label="t(open?'childShowLess':'childShowMore')" :aria-expanded="open" @click="expanded=!expanded;emit('inspect')"><Icon :name="open?'down':'chevron'" :size="14"/></component></header><template v-if="open"><ol v-if="output.pages.length"><li v-for="page in output.pages" :key="page.id"><div><strong>{{page.title}}</strong><p v-if="page.description">{{page.description}}</p></div></li></ol><p v-else>{{t('slidesEmpty')}}</p></template><small class="th-slides-mock">{{t('slidesMock')}}</small></section>
<section v-else-if="output" class="th-slides-card" data-testid="slides-edit-card" :data-step-item-id="item.id"><component :is="'button'" type="button" data-slides-open :disabled="!page" @click="openSlide"><header><Icon name="artifacts" :size="16"/><strong>{{page?.title||output.title||t('slidesEditing')}}</strong><small>{{page?t('slidesPosition').replace('{current}',String(index+1)).replace('{total}',String(output.pages.length)):t('slidesEmpty')}}</small></header><SlideSurface :key="(scope??'')+':'+item.id+':'+(page?.id??'')" :page="status&&!progress?undefined:page" mode="thumb" :placeholder="status&&(!slideHasContent(page)||!progress)?t(status):undefined"/></component><small class="th-slides-mock">{{t('slidesMock')}}</small></section></template>
<script setup lang="ts">
import {computed,ref} from 'vue'
import type {WorkTraceItem} from '../../../../packages/demo/model'
import type {WorkTraceState} from '../../../../packages/demo/conversation/work-trace'
import {text as t} from '../../../../packages/demo/i18n'
import {slideHasContent} from '../../../../packages/demo/conversation/slides'
import Icon from '../Icon.uvue'
import SlideSurface from './SlideSurface.vue'
const props=defineProps<{item:Extract<WorkTraceItem,{type:'tool'}>;state:WorkTraceState;scope?:string}>(),emit=defineEmits<{inspect:[];open:[id:string,trigger:EventTarget|null]}>()
const expanded=ref(true),output=computed(()=>props.item.output?.kind==='slides'?props.item.output:undefined),progress=computed(()=>props.item.status==='running'&&(props.state==='running'||props.state==='waiting')),open=computed(()=>expanded.value||progress.value)
const status=computed(()=>props.item.status==='failed'||props.item.status==='running'&&props.state==='failed'?'slidesFailed':props.item.status==='running'&&!progress.value?'slidesStopped':progress.value?(props.state==='waiting'?'slidesWaiting':'slidesRunning'):undefined)
const page=computed(()=>output.value?.pages.find(page=>page.id===output.value?.currentId)??output.value?.pages[0]),index=computed(()=>page.value?output.value!.pages.findIndex(item=>item.id===page.value!.id):-1)
function openSlide(event:Event){emit('inspect');emit('open',props.item.id,event.currentTarget)}
</script>
