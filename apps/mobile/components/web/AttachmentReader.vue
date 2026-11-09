<template><div ref="dialog" class="reader-mask" @click.self="emit('close')"><section role="dialog" aria-modal="true" :aria-label="attachmentPreviewTitle(file)" tabindex="-1"><header><strong data-testid="attachment-title">{{attachmentPreviewTitle(file)}}</strong><PdfPagination v-if="pdfControls" :state="pdfControls" compact/><OfficePresenterMenu v-if="canPresent" @start="startPresentation"/><component :is="'button'" v-if="comments&&(comments.items.length>0||comments.error)" type="button" data-testid="office-comments-toggle" :aria-label="comments.error?t('officeComments'):t('officeCommentsCount').replace('{count}',String(comments.count??comments.items.length))" :aria-pressed="open" @click="commentFile=open?undefined:raw"><Icon name="activity" :size="18"/></component><AttachmentDownload :file="file"/><button role="button" tabindex="0" @keydown="activateWebButton" :aria-label="t('close')" @click="emit('close')"><Icon name="close" :size="18"/></button></header><AttachmentContent :file="file" @pdf-pagination="(value:PdfPaginationState)=>pdf=value" :show-office-comments="open" :office-presentation-command="presentationCommand" @office-comments="(value:OfficeCommentState|undefined)=>office=value" @office-presentation="(value:OfficePresentationState|undefined)=>presentation=value" @office-presentation-handled="presentationCommand=undefined"/><p>{{t(file.reconstructedText?'attachmentReconstructedHint':'attachmentHint')}}</p></section></div></template>
<script setup lang="ts">
import {activateWebButton} from '../../../../packages/demo/web-ui'
import {computed,onMounted,onUnmounted,ref,shallowRef} from 'vue'
import {localFile} from '../../../../packages/demo/browser/local-files'
import type {OfficeCommentState,OfficePresentationCommand,OfficePresentationState} from '../../../../packages/demo/browser/office-state'
import {attachmentPreviewTitle,type ChatAttachment} from '../../../../packages/demo/attachments'
import {trapDialog} from '../../../../packages/demo/web-ui'
import {text as t} from '../../../../packages/demo/i18n'
import Icon from '../Icon.uvue'
import AttachmentContent from './AttachmentContent.vue'
import AttachmentDownload from './AttachmentDownload.vue'
import OfficePresenterMenu from './OfficePresenterMenu.vue'
import PdfPagination from './PdfPagination.vue'
import {pdfPaginationForFile,type PdfPaginationState} from '../../../../packages/demo/browser/pdf-preview'
const props=defineProps<{file:ChatAttachment}>()
const emit=defineEmits<{close:[]}>(),dialog=ref<HTMLElement>()
const pdf=shallowRef<PdfPaginationState>(),office=shallowRef<OfficeCommentState>(),commentFile=shallowRef<File>(),raw=computed(()=>localFile(props.file)),comments=computed(()=>raw.value&&office.value?.file===raw.value?office.value?.comments:undefined),open=computed(()=>!!raw.value&&raw.value===commentFile.value)
const pdfControls=computed(()=>pdfPaginationForFile(raw.value,pdf.value))
const presentation=shallowRef<OfficePresentationState>(),presentationCommand=shallowRef<OfficePresentationCommand>(),canPresent=computed(()=>!!raw.value&&presentation.value?.file===raw.value)
function startPresentation(mode:OfficePresentationCommand['mode'],start:OfficePresentationCommand['start']){if(raw.value)presentationCommand.value={file:raw.value,mode,start}}
let release:(()=>void)|undefined,trigger:HTMLElement|null=null
onMounted(()=>{trigger=document.activeElement as HTMLElement|null;const node=dialog.value?.querySelector('section') as HTMLElement|null;if(node)release=trapDialog(node,()=>emit('close'))})
onUnmounted(()=>{release?.();if(trigger?.isConnected)trigger.focus({preventScroll:true})})
</script>
<style scoped>.reader-mask{position:fixed;inset:0;z-index:130;background:#0005;display:flex;align-items:center;justify-content:center;padding:16px}.reader-mask>section{width:100%;max-width:680px;max-height:85dvh;overflow:hidden;display:flex;flex-direction:column;background:var(--surface);color:var(--text);border-radius:16px;padding:16px;box-sizing:border-box}header{flex:none;display:flex;align-items:center;gap:8px}strong{flex:1;overflow-wrap:anywhere;font-size:14px}button{min-width:44px;min-height:44px;border:0;border-radius:8px;background:transparent;color:var(--text);font-size:22px}.reader-body{min-height:0;overflow:auto;overscroll-behavior:contain;padding:16px 8px 8px;scrollbar-width:thin}section>p{flex:none;margin:12px 8px 0;font:12px/20px var(--th-font);color:var(--muted)}</style>
