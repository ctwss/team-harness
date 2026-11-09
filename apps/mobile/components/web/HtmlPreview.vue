<template><section class="th-html-reader" data-testid="html-preview"><div class="th-html-toolbar"><component :is="'button'" type="button" :aria-pressed="mode==='preview'" data-html-preview @click="mode='preview'">{{t('htmlPreview')}}</component><component :is="'button'" type="button" :aria-pressed="mode==='source'" data-html-source @click="mode='source'">{{t('htmlSource')}}</component><span v-if="source&&!source.complete">{{t('htmlExcerpt')}}</span></div><p v-if="!source">{{t(source===undefined?'htmlLoading':'htmlUnavailable')}}</p><iframe v-else-if="mode==='preview'" :title="file.name" sandbox="" :srcdoc="htmlPreviewDocument(source.text)" data-html-frame/><div v-else class="th-html-source"><CodePreview :content="source.text" :source="referenceSource" :annotating="annotating" :annotatable-length="file.excerpt?.length" :marks="marks" :selectable="selectable" @selection="(range:DocumentRange,request:string)=>emit('selection',range,request)" @annotate="(line:number,trigger:HTMLElement)=>emit('annotate',line,trigger)" @mark="(id:string,trigger:HTMLElement)=>emit('mark',id,trigger)"/></div></section></template>
<script setup lang="ts">
import {computed,onBeforeUnmount,ref,watch} from 'vue'
import type {ChatAttachment} from '../../../../packages/demo/attachments'
import type {DocumentRange} from '../../../../packages/demo/artifacts/content'
import type {FileAnnotationMark,HtmlAnnotationAvailability} from '../../../../packages/demo/conversation/file-annotation'
import {localFile} from '../../../../packages/demo/browser/local-files'
import {htmlPreviewDocument} from '../../../../packages/demo/conversation/html-preview'
import {text as t} from '../../../../packages/demo/i18n'
import CodePreview from './CodePreview.vue'
const props=defineProps<{file:ChatAttachment;referenceSource?:{range:DocumentRange;request:number};annotating?:boolean;marks?:FileAnnotationMark[];selectable?:boolean}>(),emit=defineEmits<{annotate:[line:number,trigger:HTMLElement];mark:[id:string,trigger:HTMLElement];selection:[range:DocumentRange,request:string];availability:[value:HtmlAnnotationAvailability]}>(),raw=computed(()=>localFile(props.file)),source=ref<{text:string;complete:boolean}|null>(),mode=ref<'preview'|'source'>('preview')
watch(()=>[props.file.id,props.file.excerpt,props.file.reconstructedText,raw.value] as const,([,excerpt,reconstructed,file],_,cleanup)=>{let current=true;cleanup(()=>{current=false});mode.value='preview';source.value=undefined;const fallback=()=>excerpt===undefined?null:{text:excerpt,complete:reconstructed===true};if(!file){source.value=fallback();return}file.text().then(text=>{if(current)source.value={text,complete:true}},()=>{if(current)source.value=fallback()})},{immediate:true})
watch(()=>props.referenceSource,value=>{if(value)mode.value='source'},{immediate:true})
watch([()=>props.file,mode,source],([file,current,content])=>emit('availability',{file:{...file},available:current==='source'&&!!file.excerpt&&!!content&&content.text.startsWith(file.excerpt)}),{immediate:true})
onBeforeUnmount(()=>emit('availability',{file:{...props.file},available:false}))
</script>
