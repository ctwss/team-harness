<template><component :is="'dialog'" ref="dialog" tabindex="-1" class="th-slide-presentation" data-slide-presentation :data-presentation-scope="scope" :aria-label="t('slidesPresentation')"><div class="th-slide-presentation-stage"><SlideSurface v-if="page" :key="page.id" :page="page" mode="page"/><p v-else>{{t('slidesEmpty')}}</p></div><div class="th-slide-presentation-controls" data-presentation-control><span>{{t('slidesPosition').replace('{current}',String(page?index+1:0)).replace('{total}',String(output.pages.length))}}</span><component :is="'button'" type="button" data-presentation-close :aria-label="t('slidesExitPresentation')" @click="emit('close')">×</component></div></component></template>
<script setup lang="ts">
import {computed,onMounted,onUnmounted,ref,watch} from 'vue'
import type {SlidesOutput} from '../../../../packages/demo/conversation/slides'
import {mountSlidesPresenter} from '../../../../packages/demo/browser/slides-presenter'
import {text as t} from '../../../../packages/demo/i18n'
import SlideSurface from './SlideSurface.vue'
const props=defineProps<{output:SlidesOutput;scope:string}>(),emit=defineEmits<{close:[]}>(),dialog=ref<HTMLDialogElement>(),current=ref(0)
const index=computed(()=>Math.min(current.value,Math.max(0,props.output.pages.length-1))),page=computed(()=>props.output.pages[index.value])
let controller:ReturnType<typeof mountSlidesPresenter>|undefined
onMounted(()=>{if(dialog.value){controller=mountSlidesPresenter(dialog.value,props.scope,move=>{current.value=Math.max(0,Math.min(index.value+move,props.output.pages.length-1))},slideId=>{const next=props.output.pages.findIndex(page=>page.id===slideId);if(next<0)return false;current.value=next;return true},()=>emit('close'));if(page.value)controller.publish(page.value.id)}})
watch(()=>page.value?.id,value=>{if(value)controller?.publish(value)})
onUnmounted(()=>controller?.dispose())
</script>
