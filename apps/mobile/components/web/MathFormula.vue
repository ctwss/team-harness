<template><span class="md-math" :class="{'md-math-display':display}" :data-markdown-loading="loading||undefined"><span v-if="html" v-html="html"/><code v-else>{{source}}</code></span></template>
<script setup lang="ts">
import {ref,watch} from 'vue'
import 'katex/dist/katex.min.css'
const props=defineProps<{source:string;display?:boolean}>(),html=ref(''),loading=ref(false)
watch(()=>[props.source,props.display] as const,([source,display],_,cleanup)=>{
 let active=true;cleanup(()=>{active=false});loading.value=true;html.value=''
 void import('katex').then(module=>{const value=module.default.renderToString(source,{displayMode:display,throwOnError:false,trust:false,strict:'ignore',maxSize:10,maxExpand:1000});if(active)html.value=value}).catch(()=>{/* Malformed or unavailable math remains readable as source. */}).finally(()=>{if(active)loading.value=false})
},{immediate:true})
</script>
<style>.md-math{white-space:normal}.md-math-display{display:block;max-width:100%;overflow-x:auto;overflow-y:hidden;margin:16px 0}.md-math-display :deep(.katex-display){margin:0;padding:3px 0}.md-math :deep(.katex){font-size:1.1em}</style>
