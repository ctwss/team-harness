<template>
 <Teleport to="body"><div class="th-files-dialog-mask" @click.self="emit('close')"><section ref="dialog" class="th-files-dialog" role="dialog" aria-modal="true" :aria-label="t('viewTaskFiles')" tabindex="-1">
  <header><h2>{{t('viewTaskFiles')}}</h2><component :is="'button'" type="button" :aria-label="t('close')" @click="emit('close')"><Icon name="close" :size="18"/></component></header>
  <div class="th-files-dialog-body" data-testid="task-files-dialog"><ConversationFiles :scope="scope" group-by-date :uploads="uploads" :families="families" :replies="replies" :links="links" :on-locate-link="onLocateLink" :on-link-action="onLinkAction" @open-link="(selection:ToolSelection,trigger:EventTarget|null)=>emit('openLink',selection,trigger)" @open-artifact="emit('openArtifact',$event)" @reference-artifact="emit('referenceArtifact',$event)" @use-file="emit('useFile',$event)" @file-origin="emit('fileOrigin',$event)"/><section v-if="projectFiles.length" class="th-project-files" data-testid="project-file-list"><h3>{{t('projectFileList')}}</h3><p>{{t('projectFileListHint')}}</p><div class="th-project-files-list"><component :is="'button'" v-for="copy in projectFiles" :key="recordedFileKey(copy)" type="button" @click="file=copy.file"><FileTypeIcon :file="copy.file"/><span>{{copy.file.name}}</span></component></div></section></div>
  <AttachmentReader v-if="file" :file="file" @close="file=undefined"/>
 </section></div></Teleport>
</template>
<script setup lang="ts">
import {onBeforeUnmount,onMounted,ref} from 'vue'
import type {ChatAttachment} from '../../../../packages/demo/attachments'
import type {Artifact} from '../../../../packages/demo/model'
import type {ArtifactFamily} from '../../../../packages/demo/artifacts/queries'
import type {ReplyFile,ReplyLink,ToolSelection} from '../../../../packages/demo/conversation/tool-detail'
import type {AnswerLinkCommand} from '../../../../packages/demo/conversation/answer-link'
import {trapDialog} from '../../../../packages/demo/web-ui'
import {text as t} from '../../../../packages/demo/i18n'
import Icon from '../Icon.uvue'
import ConversationFiles from './ConversationFiles.uvue'
import AttachmentReader from '../web/AttachmentReader.vue'
import FileTypeIcon from './FileTypeIcon.vue'
import {recordedFileKey} from '../../../../packages/demo/conversation/file-record'
import type {ProjectFileCopy} from '../../../../packages/demo/conversation/project-files'
import '../../../../packages/demo/visual/project-files.css'
defineProps<{scope:string;uploads:ChatAttachment[];families:ArtifactFamily[];replies:ReplyFile[];links:ReplyLink[];projectFiles:ProjectFileCopy[];onLocateLink?:(reply:ReplyLink)=>void;onLinkAction?:(reply:ReplyLink,command:AnswerLinkCommand)=>Promise<boolean|undefined>}>()
const emit=defineEmits<{close:[];openArtifact:[artifact:Artifact];referenceArtifact:[artifact:Artifact];useFile:[file:ChatAttachment];fileOrigin:[file:ChatAttachment];openLink:[selection:ToolSelection,trigger:EventTarget|null]}>()
const dialog=ref<HTMLElement>(),file=ref<ChatAttachment>()
let release:(()=>void)|undefined
onMounted(()=>{if(dialog.value)release=trapDialog(dialog.value,()=>emit('close'))})
onBeforeUnmount(()=>release?.())
</script>
<style>
.th-files-dialog-mask{position:fixed;inset:0;z-index:1100;display:flex;align-items:center;justify-content:center;padding:16px;background:var(--dialog-mask)}.th-files-dialog{display:flex;flex-direction:column;box-sizing:border-box;width:min(600px,100%);height:min(680px,calc(100dvh - 32px));overflow:hidden;border-radius:16px;background:var(--surface);color:var(--text);font-family:var(--th-font)}.th-files-dialog>header{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:16px 20px 4px}.th-files-dialog h2{margin:0;font-size:18px;line-height:26px;font-weight:600}.th-files-dialog>header button{display:grid;place-items:center;width:44px;height:44px;padding:0;border:0;border-radius:8px;background:transparent;color:var(--muted)}.th-files-dialog-body{min-height:0;flex:1;overflow:auto;padding:0 20px 18px}.th-files-dialog-body .th-file-library{overflow:visible}.th-files-dialog-body .th-resource-open,.th-files-dialog-body .th-resource-action,.th-files-dialog-body .th-resource-filter{min-height:44px}
@media(max-width:600px){.th-files-dialog-mask{padding:0}.th-files-dialog{width:100%;height:100dvh;border-radius:0}.th-files-dialog-body{padding-bottom:calc(18px + env(safe-area-inset-bottom))}}
</style>
