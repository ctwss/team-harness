<template><div ref="root" class="th-slide-html" :data-slide-html-state="state"><div v-if="state!=='ready'" class="th-slide-image-loading" :role="state==='error'?'alert':'status'">{{t(state==='error'?'slidesUnavailablePreview':'slidesLoadingPreview')}}</div></div></template>
<script setup lang="ts">
import {ref,watch} from 'vue'
import {mountSlideHtml} from '../../../../packages/demo/browser/slide-html-preview'
import {text as t} from '../../../../packages/demo/i18n'
const props=defineProps<{html:string;title:string;thumbnail:boolean}>(),root=ref<HTMLElement>(),state=ref<'loading'|'ready'|'error'>('loading')
let renderer:ReturnType<typeof mountSlideHtml>|undefined
watch([root,()=>props.thumbnail],([node,thumbnail],_,cleanup)=>{if(!node)return;const instance=mountSlideHtml(node,thumbnail,value=>state.value=value);renderer=instance;instance.update(props.html,props.title);cleanup(()=>{instance.dispose();if(renderer===instance)renderer=undefined})},{flush:'post'})
watch(()=>[props.html,props.title] as const,([html,title])=>renderer?.update(html,title),{flush:'post'})
</script>
