<template>
 <div class="th-inline-html" data-testid="inline-html-card">
  <div class="th-inline-html-content"><div class="th-inline-html-header"><Icon name="browser" :size="20"/><strong>{{file.name}}</strong></div><div v-if="source" class="th-inline-html-preview" aria-hidden="true"><iframe tabindex="-1" title="" sandbox="" :srcdoc="htmlPreviewDocument(source.text)"/><span v-if="!source.complete">{{t('htmlExcerpt')}}</span></div><p v-else>{{t(source===undefined?'htmlLoading':'htmlUnavailable')}}</p><component :is="'button'" ref="trigger" type="button" class="th-inline-html-open" :aria-label="t('attachmentPreview')+' '+file.name" @click="emit('preview',file,$event.currentTarget)"/></div>
  <Select ref="menu" :label="t('htmlFileActions')" value="" :options="options" icon="more" icon-only data-inline-html-menu @change="choose"/>
 </div>
</template>
<script setup lang="ts">
import {computed,nextTick,ref,watch} from 'vue'
import type {ChatAttachment} from '../../../../packages/demo/attachments'
import {localFile} from '../../../../packages/demo/browser/local-files'
import {downloadLocalAttachment,downloadReconstructedAttachment} from '../../../../packages/demo/browser/download'
import {htmlPreviewDocument} from '../../../../packages/demo/conversation/html-preview'
import {fileActionOptions} from '../../../../packages/demo/conversation/file-action-menu'
import type {ProjectFileSaveState} from '../../../../packages/demo/conversation/project-files'
import {text as t} from '../../../../packages/demo/i18n'
import Icon from '../Icon.uvue'
import Select from '../Select.uvue'
const props=defineProps<{file:ChatAttachment;canQuote?:boolean;canShare?:boolean;canPublish?:boolean;saveState?:ProjectFileSaveState;onSave?:()=>Promise<boolean|undefined>}>(),emit=defineEmits<{preview:[file:ChatAttachment,trigger:EventTarget|null];quote:[];publish:[];share:[trigger:EventTarget|null]}>()
const raw=computed(()=>localFile(props.file)),source=ref<{text:string;complete:boolean}|null>(),trigger=ref<HTMLElement|null>(null),menu=ref<{focus:()=>void}>(),saving=ref(false)
const options=computed(()=>fileActionOptions({openWorkspace:true,publishWebsite:!!props.canPublish&&(!!raw.value||props.file.reconstructedText===true),quote:props.canQuote,share:props.canShare,saveState:props.onSave?props.saveState:'none',saving:saving.value,download:raw.value?'original':props.file.reconstructedText?'reconstructed':undefined}))
watch(()=>[props.file.id,props.file.excerpt,props.file.reconstructedText,raw.value] as const,([,excerpt,reconstructed,file],_,cleanup)=>{let live=true;cleanup(()=>{live=false});source.value=undefined;const fallback=()=>excerpt===undefined?null:{text:excerpt,complete:reconstructed===true};if(!file){source.value=fallback();return}file.text().then(text=>{if(live)source.value={text,complete:true}},()=>{if(live)source.value=fallback()})},{immediate:true})
async function save(){if(saving.value||props.saveState!=='available'||!props.onSave)return;saving.value=true;try{await props.onSave()}finally{saving.value=false}}
function choose(id:string){if(id==='open')emit('preview',props.file,trigger.value);else if(id==='publish')void nextTick(()=>emit('publish'));else if(id==='quote')void nextTick(()=>emit('quote'));else if(id==='save')void save();else if(id==='share')void nextTick(()=>{menu.value?.focus();emit('share',document.activeElement)});else if(id==='download'){if(raw.value)downloadLocalAttachment(props.file,raw.value);else downloadReconstructedAttachment(props.file)}}
</script>
