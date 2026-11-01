<template><div class="th-recorded-editor" data-testid="tool-output" data-kind="file"><div v-if="html" v-html="html"/><pre v-else>{{content}}</pre></div></template>
<script setup lang="ts">
import {ref,watch} from 'vue'
const props=defineProps<{path:string;content:string}>()
const html=ref('')
watch(()=>[props.path,props.content] as const,([path,content],_,cleanup)=>{
 let active=true;cleanup(()=>{active=false});html.value=''
 if(path.endsWith('.py'))void import('../../../../packages/demo/browser/code-highlight').then(module=>module.highlightCode(content,'python','editor')).then(value=>{if(active)html.value=value??''}).catch(()=>{/* Keep the captured source readable if optional highlighting fails. */})
},{immediate:true})
</script>
