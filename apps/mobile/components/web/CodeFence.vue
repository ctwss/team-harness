<template><div class="th-chat-code-container"><section class="md-code" :data-markdown-loading="loading||undefined"><header><span>{{language||t('codeBlock')}}</span><component :is="'button'" class="md-copy" type="button" :aria-label="copied?t('chatCopied'):t('copyCode')" @click="copy"><Icon :name="copied?'check':'copy'" tone="tertiary" :size="16"/></component></header><div v-if="html" class="md-highlight th-chat-code-highlight" v-html="html"/><pre v-else tabindex="0"><code>{{source}}</code></pre></section></div></template>
<script setup lang="ts">
import {ref,watch,onUnmounted} from 'vue'
import {copyBrowserText} from '../../../../packages/demo/web-ui'
import {text as t} from '../../../../packages/demo/i18n'
import Icon from '../Icon.uvue'
const props=defineProps<{source:string;language?:string;streaming?:boolean}>(),emit=defineEmits<{notice:[value:string]}>()
const html=ref(''),copied=ref(false),loading=ref(false)
let timer:ReturnType<typeof setTimeout>|undefined,alive=true
watch(()=>[props.source,props.language,props.streaming] as const,([source,language,streaming],_,cleanup)=>{
 let active=true;cleanup(()=>{active=false});html.value='';loading.value=false
 if(streaming)return
 loading.value=true
 void import('../../../../packages/demo/browser/code-highlight').then(module=>module.highlightCode(source,language??'')).then(value=>{if(active)html.value=value??''}).catch(()=>{/* Optional highlighting failure retains the complete copyable source. */}).finally(()=>{if(active)loading.value=false})
},{immediate:true})
onUnmounted(()=>{alive=false;clearTimeout(timer)})
async function copy(){const ok=await copyBrowserText(props.source);if(!alive)return;if(!ok){emit('notice',t('copyFailed'));return}clearTimeout(timer);copied.value=true;timer=setTimeout(()=>copied.value=false,1200)}
</script>
<style>.md-highlight :deep(.shiki){background:transparent!important}.screen.dark .md-highlight :deep(.shiki),.screen.dark .md-highlight :deep(.shiki span){color:var(--shiki-dark)!important;background-color:transparent!important}.md-highlight :deep(pre){outline-offset:-3px}</style>
