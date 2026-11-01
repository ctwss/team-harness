<template><div class="th-slide-stream" :data-slide-stream-active="stream?.active?.id" :data-slide-stream-count="stream?.slide.page.elements.length" :data-slide-stream-reduced="stream?.reduced?'true':'false'"><HtmlSlidePreview v-if="html!==undefined&&!failed" :html="html" :title="page.title" :thumbnail="thumbnail"/><div v-else class="th-slide-html" :data-slide-html-state="failed?'error':'loading'"><div class="th-slide-image-loading" :role="failed?'alert':'status'">{{t(failed?'slidesUnavailablePreview':'slidesLoadingPreview')}}</div></div><svg v-if="stream?.active" class="th-slide-stream-overlay" :viewBox="'0 0 '+stream.slide.size[0]+' '+stream.slide.size[1]" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><rect :x="stream.active.bounds[0]" :y="stream.active.bounds[1]" :width="stream.active.bounds[2]" :height="stream.active.bounds[3]" rx="8"/></svg></div></template>
<script setup lang="ts">
import {onBeforeUnmount,onMounted,ref,watch} from 'vue'
import type {SlidePage} from '../../../../packages/demo/conversation/slides'
import {renderStructuredSlide} from '../../../../packages/demo/conversation/slides-view'
import {createSlideStream,initialSlideStreamView,type SlideStreamView} from '../../../../packages/demo/browser/slide-stream'
import {text as t} from '../../../../packages/demo/i18n'
import HtmlSlidePreview from './HtmlSlidePreview.vue'
const props=defineProps<{page:SlidePage;thumbnail:boolean}>(),html=ref<string>(),failed=ref(false),stream=ref<SlideStreamView|undefined>(props.page.structured?initialSlideStreamView(props.page.structured,props.page.previewState==='generating',typeof matchMedia==='function'&&!!matchMedia('(prefers-reduced-motion: reduce)')?.matches):undefined)
let controller:ReturnType<typeof createSlideStream>|undefined,motion:MediaQueryList|undefined
const onMotion=()=>controller?.setReduced(!!motion?.matches)
onMounted(()=>{controller=createSlideStream(value=>stream.value=value);motion=typeof matchMedia==='function'?matchMedia('(prefers-reduced-motion: reduce)')??undefined:undefined;onMotion();motion?.addEventListener('change',onMotion);controller.update(props.page.structured,props.page.previewState==='generating')})
onBeforeUnmount(()=>{motion?.removeEventListener('change',onMotion);controller?.dispose()})
watch(()=>[props.page.structured,props.page.previewState] as const,([slide,state])=>{onMotion();controller?.update(slide,state==='generating')},{deep:true})
watch(()=>stream.value?.slide,(slide,_,cleanup)=>{
 let active=true
 cleanup(()=>{active=false})
 if(slide){failed.value=false;void renderStructuredSlide(slide).then(value=>{if(active){html.value=value;failed.value=false}}).catch(()=>{if(active){failed.value=true}})}
},{deep:true,immediate:true})
</script>
