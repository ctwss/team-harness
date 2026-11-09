<template><pre ref="root" class="code-preview" data-testid="code-preview" :tabindex="selectable?0:undefined"><code v-for="line in lines" :key="line.start" :data-selected="source&&line.start<=source.range.start&&line.end>source.range.start"><span><component :is="'button'" v-if="annotating&&line.text.trim()&&(annotatableLength===undefined||line.start+line.text.length<=annotatableLength)" class="th-code-annotation-line" type="button" :data-annotation-line="line.number" :aria-label="t('fileAnnotateLine').replace('{line}',String(line.number))" @click="(event:MouseEvent)=>annotate(line.number,event)">{{line.number}}</component><template v-else>{{line.number}}</template><component :is="'button'" v-for="mark in marks.filter(mark=>annotating&&mark.range.start>=line.start&&mark.range.start<line.end)" :key="mark.id" class="th-code-annotation-mark" type="button" :data-annotation-mark="mark.id" :aria-label="t('fileAnnotateMark').replace('{number}',String(mark.number))" @click="(event:MouseEvent)=>markClick(mark.id,event)">{{mark.number}}</component></span><span data-code-text :data-code-start="line.start">{{line.text}}{{line.hasBreak?'\n':''}}</span></code></pre></template>
<script setup lang="ts">
import {computed,ref,watch,nextTick,onMounted,onBeforeUnmount} from 'vue'
import type {DocumentRange} from '../../../../packages/demo/artifacts/content'
import type {FileAnnotationMark} from '../../../../packages/demo/conversation/file-annotation'
import {bindCodeSelection} from '../../../../packages/demo/browser/code-selection'
import {text as t} from '../../../../packages/demo/i18n'
import '../../../../packages/demo/visual/file-annotation.css'
const props=withDefaults(defineProps<{content:string;source?:{range:DocumentRange;request:number};annotating?:boolean;annotatableLength?:number;marks?:FileAnnotationMark[];selectable?:boolean}>(),{marks:()=>[]}),emit=defineEmits<{annotate:[line:number,trigger:HTMLElement];mark:[id:string,trigger:HTMLElement];selection:[range:DocumentRange,request:string]}>(),root=ref<HTMLElement>()
const lines=computed(()=>{let offset=0;const items=props.content.split('\n');return items.map((text,index)=>{const start=offset,hasBreak=index<items.length-1;offset+=text.length+(hasBreak?1:0);return {start,end:offset,text,number:index+1,hasBreak}})})
function annotate(line:number,event:MouseEvent){if(event.currentTarget instanceof HTMLElement)emit('annotate',line,event.currentTarget)}
function markClick(id:string,event:MouseEvent){if(event.currentTarget instanceof HTMLElement)emit('mark',id,event.currentTarget)}
let release:(()=>void)|undefined,alive=true
function bind(){release?.();release=undefined;if(alive&&root.value&&props.selectable)release=bindCodeSelection(root.value,props.content,props.annotatableLength??props.content.length,(range,request)=>emit('selection',range,request))}
onMounted(bind);onBeforeUnmount(()=>{alive=false;release?.()})
watch(()=>[props.content,props.annotatableLength,props.selectable],()=>{void nextTick(bind)})
watch(()=>props.source,async(source,_,cleanup)=>{let active=true;cleanup(()=>{active=false});await nextTick();if(active&&source)root.value?.querySelector('[data-selected=true]')?.scrollIntoView({block:'center',behavior:window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches?'auto':'smooth'})},{immediate:true})
</script>
<style scoped>.code-preview{overflow:auto;padding:12px;font:12px/22px monospace;color:var(--text)}code{display:block;min-width:max-content;min-height:22px;white-space:pre}code>span:first-child{display:inline-block;min-width:32px;color:var(--muted);user-select:none}code[data-selected=true]{background:var(--surface2);outline:1px solid var(--secondary)}</style>
