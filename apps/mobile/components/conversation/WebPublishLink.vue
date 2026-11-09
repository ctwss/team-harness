<template>
 <div class="th-publish-url"><a :href="url" target="_blank" rel="noopener noreferrer">{{url}}</a><component :is="'button'" type="button" data-project-url-copy :aria-label="t('copy')" @click="copy"><Icon name="copy" :size="16"/></component><details ref="details" :open="open" @pointerenter="event=>{if(event.pointerType==='mouse')open=true}" @pointerleave="event=>{if(event.pointerType==='mouse')open=false}"><summary data-project-qr :aria-label="t('projectQrOpen')"><Icon name="mobile" :size="17"/></summary><div data-project-qr-panel role="tooltip" :style="size?{width:(size+26)+'px'}:undefined"><img v-if="qr?.url===url&&qr.value&&size" :src="qr.value.image" :width="size" :height="size" :alt="t('projectQrAlt')"/><span v-else role="status">{{t(qr?.url===url&&qr.failed?'projectQrFailed':qr?.url===url&&qr.value?'projectQrTooDense':'projectQrLoading')}}</span><p v-if="qr?.url===url&&qr.value&&size">{{t('projectQrHint')}}</p><small>{{t('projectQrMock')}}</small></div></details><span v-if="copied!==undefined" class="th-publish-url-status" role="status">{{t(copied?'copied':'projectUrlCopyFailed')}}</span></div>
</template>
<script setup lang="ts">
import {computed,onMounted,onUnmounted,ref,watch} from 'vue'
import {observeFloatingDetails} from '../../../../packages/demo/browser/details-menu'
import {bindDetailsToggle} from '../../../../packages/demo/browser/details-toggle'
import {projectQrDataUrl,projectQrDisplaySize,type ProjectQr} from '../../../../packages/demo/browser/project-qr'
import {copyBrowserText} from '../../../../packages/demo/web-ui'
import {text as t} from '../../../../packages/demo/i18n'
import Icon from '../Icon.uvue'
import '../../../../packages/demo/visual/project-qr.css'
const props=defineProps<{url:string}>(),details=ref<HTMLDetailsElement>(),open=ref(false),copied=ref<boolean>(),viewport=ref({width:window.innerWidth,height:window.innerHeight}),qr=ref<{url:string;value?:ProjectQr;failed?:boolean}>(),size=computed(()=>qr.value?.url===props.url&&qr.value.value?projectQrDisplaySize(qr.value.value.modules,viewport.value.width,viewport.value.height):undefined)
let release:(()=>void)|undefined,releaseToggle:(()=>void)|undefined
const resize=()=>{viewport.value={width:window.innerWidth,height:window.innerHeight}}
onMounted(()=>{
 const node=details.value
 if(node){release=observeFloatingDetails(node,'[data-project-qr-panel]',1000);releaseToggle=bindDetailsToggle(node,isOpen=>{open.value=isOpen})}
 window.addEventListener('resize',resize)
})
onUnmounted(()=>{release?.();releaseToggle?.();window.removeEventListener('resize',resize)})
watch([()=>props.url,open],([url,visible],_old,onCleanup)=>{copied.value=undefined;if(!visible)return;let active=true;onCleanup(()=>{active=false});qr.value={url};void projectQrDataUrl(url).then(value=>{if(active)qr.value={url,value}}).catch(()=>{if(active)qr.value={url,failed:true}})})
async function copy(){try{copied.value=await copyBrowserText(props.url)}catch{copied.value=false}}
</script>
