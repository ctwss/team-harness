<template>
 <div class="th-message-file-card" :data-message-file="file.id" :data-upload-status="file.upload?.status" :data-recording-state="recording?.state" :aria-busy="file.upload?.status==='uploading'||recording?.state==='processing'||undefined">
  <component :is="'button'" type="button" class="th-message-file-open" data-message-file-preview :title="file.name" :aria-label="t('attachmentPreview')+' '+file.name" :disabled="!ready" @click="emit('preview',file,$event.currentTarget)"><span class="th-message-file-mark" :data-kind="info.kind" aria-hidden="true"><span v-if="file.upload?.status==='uploading'" class="th-upload-file-icon"><svg class="th-upload-progress" :data-indeterminate="file.upload.progress===undefined||undefined" viewBox="0 0 16 15"><circle cx="8" cy="7.5" r="6"/><circle cx="8" cy="7.5" r="6" stroke-dasharray="37.7" :stroke-dashoffset="37.7*(1-(file.upload.progress??30)/100)"/></svg></span><Icon v-else-if="recording" :name="recording.state==='processing'?'loader':'microphone'" :size="18" :class="recording.state==='processing'?'th-spinning':'th-recording-icon'"/><FileTypeIcon v-else :file="file"/></span><span class="th-message-file-copy"><strong>{{recording?.title??file.name}}</strong><small v-if="subtitle">{{subtitle}}</small></span></component>
  <component :is="'button'" v-if="ready&&!recording&&(raw||file.reconstructedText)" type="button" class="th-message-file-download" data-message-file-download :aria-label="t(raw?'download':'attachmentReconstructedDownload')+' · '+file.name" @click="raw?downloadLocalAttachment(file,raw):downloadReconstructedAttachment(file)"><Icon name="download" :size="16"/></component>
 </div>
</template>
<script setup lang="ts">
import {computed} from 'vue'
import {attachmentReady,attachmentUploadLabel,fileCardPresentation,skillRecordingPresentation,type ChatAttachment} from '../../../../packages/demo/attachments'
import {localFile} from '../../../../packages/demo/browser/local-files'
import {downloadLocalAttachment,downloadReconstructedAttachment} from '../../../../packages/demo/browser/download'
import {text as t} from '../../../../packages/demo/i18n'
import Icon from '../Icon.uvue'
import FileTypeIcon from './FileTypeIcon.vue'
import '../../../../packages/demo/visual/upload-progress.css'
const props=defineProps<{file:ChatAttachment}>(),emit=defineEmits<{preview:[file:ChatAttachment,trigger:EventTarget|null]}>()
const info=computed(()=>fileCardPresentation(props.file)),recording=computed(()=>skillRecordingPresentation(props.file)),ready=computed(()=>attachmentReady(props.file)),raw=computed(()=>ready.value?localFile(props.file):undefined)
const subtitle=computed(()=>recording.value?.state==='processing'?undefined:attachmentUploadLabel(props.file)??(recording.value?recording.value.subtitle:info.value.label+' · '+info.value.size))
</script>
