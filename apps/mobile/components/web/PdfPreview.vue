<template><div class="th-pdf-preview" data-testid="attachment-reader-body" data-pdf-preview>
 <p v-if="!raw">{{t('mediaUnavailable')}}</p><template v-else>
  <div class="th-pdf-toolbar"><PdfPagination v-if="!native&&page" :state="page"/><component :is="'button'" class="th-pdf-native-button" type="button" data-pdf-native @click="native=!native">{{t(native?'pdfIntegrated':'pdfNative')}}</component></div>
  <p v-if="failed" role="alert">{{t('pdfInvalid')}}</p><template v-else-if="native"><iframe v-if="url" data-testid="pdf-frame" :title="file.name" :src="url" referrerpolicy="no-referrer" @error="failed=true"/><p v-else role="status">{{t('pdfPreparing')}}</p></template>
  <template v-else><div class="th-pdf-viewer-host"><div ref="container" class="th-pdf-viewer-container" data-testid="pdf-viewer"><div ref="viewer" class="pdfViewer"/></div></div><p v-if="!page" role="status">{{t('pdfPreparing')}}</p></template><small>{{t('pdfLocalOnly')}}</small>
 </template>
</div></template>
<script setup lang="ts">
import {computed,nextTick,ref,shallowRef,watch} from 'vue'
import type {ChatAttachment} from '../../../../packages/demo/attachments'
import {localFile} from '../../../../packages/demo/browser/local-files'
import {localPdfBlob,mountPdfViewer,type PdfPaginationState} from '../../../../packages/demo/browser/pdf-preview'
import {text as t} from '../../../../packages/demo/i18n'
import PdfPagination from './PdfPagination.vue'
import 'pdfjs-dist/web/pdf_viewer.css'
const props=defineProps<{file:ChatAttachment}>(),emit=defineEmits<{pagination:[value:PdfPaginationState|undefined]}>(),raw=computed(()=>localFile(props.file)),url=ref(''),failed=ref(false),native=ref(false),page=shallowRef<PdfPaginationState>(),container=ref<HTMLDivElement>(),viewer=ref<HTMLDivElement>()
watch(raw,()=>{native.value=false})
watch([raw,native],([file,mode],_,cleanup)=>{let active=true,object='',release:(()=>void)|undefined;url.value='';failed.value=false;page.value=undefined;cleanup(()=>{active=false;release?.();if(object)URL.revokeObjectURL(object)})
 if(!file)return
 if(mode)void localPdfBlob(file).then(blob=>{if(!active)return;if(!blob){failed.value=true;return}object=URL.createObjectURL(blob);url.value=object}).catch(()=>{if(active)failed.value=true})
 else void nextTick().then(()=>{if(active&&container.value&&viewer.value)release=mountPdfViewer(container.value,viewer.value,file,value=>{page.value=value;emit('pagination',value)},()=>{failed.value=true})})
},{immediate:true})
</script>
