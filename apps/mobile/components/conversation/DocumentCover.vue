<template>
 <div class="th-document-cover" :data-answer-block-id="blockId" data-testid="document-cover">
  <div class="th-document-cover-header"><MarkdownResource :resource="{kind:'attachment',file}" @open="open"><FileTypeIcon :file="file"/>{{file.name}}</MarkdownResource><Select v-if="options.length" ref="menu" :label="t('documentCoverActions')" value="" :options="options" icon="more" icon-only data-document-cover-menu @change="choose"/></div>
  <div class="th-document-cover-body" aria-hidden="true" :inert="true"><MarkdownBody :source="file.excerpt??''" variant="chat"/></div>
  <component :is="'button'" type="button" class="th-document-cover-open" data-document-cover-open :aria-label="t('open')+' '+file.name" @click="emit('open',$event.currentTarget)"/>
 </div>
</template>
<script setup lang="ts">
import {computed,nextTick,ref} from 'vue'
import type {ChatAttachment} from '../../../../packages/demo/attachments'
import {localFile} from '../../../../packages/demo/browser/local-files'
import {downloadLocalAttachment,downloadReconstructedAttachment} from '../../../../packages/demo/browser/download'
import {text as t} from '../../../../packages/demo/i18n'
import type {ProjectFileSaveState} from '../../../../packages/demo/conversation/project-files'
import {fileActionOptions} from '../../../../packages/demo/conversation/file-action-menu'
import FileTypeIcon from './FileTypeIcon.vue'
import MarkdownResource from '../web/MarkdownResource.vue'
import MarkdownBody from '../web/MarkdownBody.vue'
import Select from '../Select.uvue'
import '../../../../packages/demo/visual/document-cover.css'
const props=defineProps<{file:ChatAttachment;blockId:string;canQuote:boolean;canShare:boolean;saveState:ProjectFileSaveState;onSave:()=>Promise<boolean|undefined>}>(),emit=defineEmits<{open:[trigger:EventTarget|null];quote:[];share:[trigger:EventTarget|null]}>()
const menu=ref<{focus:()=>void}>(),saving=ref(false)
const raw=computed(()=>localFile(props.file))
const options=computed(()=>fileActionOptions({quote:props.canQuote,share:props.canShare,saveState:props.saveState,saving:saving.value,download:raw.value?'original':props.file.reconstructedText?'reconstructed':undefined}))
function open(){emit('open',document.activeElement)}
async function save(){if(saving.value||props.saveState!=='available')return;saving.value=true;try{await props.onSave()}finally{saving.value=false}}
function choose(id:string){if(id==='quote')void nextTick(()=>emit('quote'));else if(id==='save')void save();else if(id==='share')void nextTick(()=>{menu.value?.focus();emit('share',document.activeElement)});else if(id==='download'){if(raw.value)downloadLocalAttachment(props.file,raw.value);else downloadReconstructedAttachment(props.file)}}
</script>
