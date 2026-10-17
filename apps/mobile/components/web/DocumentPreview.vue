<template><div ref="root" class="document-preview" data-testid="document-preview"><section v-for="block in blocks" :key="block.range.start" :data-document-start="block.range.start" :data-document-end="block.range.end" :data-selected="!!source&&block.range.start<=source.range.start&&block.range.end>source.range.start"><MarkdownBody :source="block.text"/><button role="button" tabindex="0" @keydown="activateWebButton" @click="emit('reference',{start:block.range.start,end:Math.min(block.range.end,block.range.start+600)})">{{t('quoteParagraph')}}</button></section></div></template>
<script setup lang="ts">
import {computed,ref,watch,nextTick} from 'vue'
import {documentBlocks,type DocumentRange} from '../../../../packages/demo/artifacts/content'
import {activateWebButton} from '../../../../packages/demo/web-ui'
import {text as t} from '../../../../packages/demo/i18n'
import MarkdownBody from './MarkdownBody.vue'
const props=defineProps<{content:string;source?:{range:DocumentRange;request:number}}>(),emit=defineEmits<{reference:[range:DocumentRange]}>()
const root=ref(),blocks=computed(()=>documentBlocks(props.content))
watch(()=>props.source,async (source,_,onCleanup)=>{
 let active=true
 onCleanup(()=>{active=false})
 await nextTick()
 if(!active||!source)return
 const element=root.value as HTMLElement|undefined
 const nodes=element?.querySelectorAll('[data-document-start]')
 for(let index=0;index<(nodes?.length??0);index++){
  const node=nodes![index] as HTMLElement
  const start=Number(node.getAttribute('data-document-start')),end=Number(node.getAttribute('data-document-end'))
  if(start<=source.range.start&&end>source.range.start){node.scrollIntoView({block:'center',behavior:window.matchMedia?.('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});break}
 }
},{immediate:true})
</script>
<style scoped>.document-preview{padding:8px;color:var(--text)}section{padding:4px 0;margin:0 0 12px;scroll-margin-block:24px}section[data-selected=true]{background:var(--surface2);outline:2px solid var(--secondary);outline-offset:4px;border-radius:4px}button{display:inline-flex;align-items:center;width:auto;margin:4px 0;min-height:44px;padding:4px 10px;border:0;border-radius:6px;color:var(--muted);background:transparent;font:12px/20px var(--th-font)}</style>
