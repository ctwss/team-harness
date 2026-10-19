<template><pre ref="root" class="code-preview" data-testid="code-preview"><code v-for="(line,index) in lines" :key="index" :data-selected="source&&line.start<=source.range.start&&line.end>source.range.start"><span>{{line.number}}</span>{{line.text||' '}}
</code></pre></template>
<script setup lang="ts">
import {computed,ref,watch,nextTick} from 'vue'
import type {DocumentRange} from '../../../../packages/demo/artifacts/content'
const props=defineProps<{content:string;source?:{range:DocumentRange;request:number}}>(),root=ref<HTMLElement>()
const lines=computed(()=>{let offset=0;return props.content.split('\n').map((text,index)=>{const start=offset;offset+=text.length+1;return {start,end:offset,text,number:index+1}})})
watch(()=>props.source,async(source,_,cleanup)=>{let active=true;cleanup(()=>{active=false});await nextTick();if(active&&source)root.value?.querySelector('[data-selected=true]')?.scrollIntoView({block:'center',behavior:window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches?'auto':'smooth'})},{immediate:true})
</script>
<style scoped>.code-preview{overflow:auto;padding:12px;font:12px/22px monospace;color:var(--text)}code{display:block;min-width:max-content;white-space:pre}code>span{display:inline-block;min-width:32px;color:var(--muted);user-select:none}code[data-selected=true]{background:var(--surface2);outline:1px solid var(--secondary)}</style>
