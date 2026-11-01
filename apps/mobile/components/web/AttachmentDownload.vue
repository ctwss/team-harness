<template><component :is="'button'" v-if="kind" type="button" class="th-attachment-download" data-testid="attachment-download" :aria-label="label" :title="label" @click="downloadAvailableAttachment(file)"><Icon name="download" :size="18"/></component></template>
<script setup lang="ts">
import {computed} from 'vue'
import type {ChatAttachment} from '../../../../packages/demo/attachments'
import {attachmentDownloadKind,downloadAvailableAttachment} from '../../../../packages/demo/browser/download'
import {text as t} from '../../../../packages/demo/i18n'
import Icon from '../Icon.uvue'
const props=defineProps<{file:ChatAttachment}>(),kind=computed(()=>attachmentDownloadKind(props.file)),label=computed(()=>t(kind.value==='original'?'download':'attachmentReconstructedDownload'))
</script>
<style scoped>.th-attachment-download{display:inline-flex;align-items:center;justify-content:center;flex:none;min-width:44px;min-height:44px;padding:4px;border:0;border-radius:8px;background:transparent;color:var(--text);cursor:pointer}.th-attachment-download:focus-visible{outline:2px solid var(--focus);outline-offset:-2px}</style>
