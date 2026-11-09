<template><ImagePreview v-if="file.type.startsWith('image/')" :file="file" :gallery="imageGallery" @select="emit('imageSelect',$event)"/><AgentEmailPreview v-else-if="kind==='agent-email'" :file="file"/><MediaPreview v-else-if="kind==='audio'||kind==='video'" :file="file" :kind="kind"/><div v-else-if="excerptFallback" class="th-attachment-content" data-testid="attachment-reader-body"><p>{{t('attachmentExcerptOnly')}}</p><MarkdownBody :source="file.excerpt??''"/></div><HtmlPreview v-else-if="kind==='html'" :file="file" :reference-source="source" :annotating="annotating" :marks="marks" :selectable="selectable" @selection="(range:DocumentRange,request:string)=>emit('selection',range,request)" @annotate="(line:number,trigger:HTMLElement)=>emit('annotate',line,trigger)" @mark="(id:string,trigger:HTMLElement)=>emit('mark',id,trigger)" @availability="(value:HtmlAnnotationAvailability)=>emit('htmlAnnotationAvailability',value)"/><LatexPreview v-else-if="kind==='latex'" :file="file"/><PdfPreview v-else-if="kind==='pdf'" :file="file" @pagination="(value:PdfPaginationState)=>emit('pdfPagination',value)"/><ArchivePreview v-else-if="kind==='archive'" :file="file"/><OfficePreview v-else-if="kind==='office'" :file="file" :show-comments="showOfficeComments" :presentation-command="officePresentationCommand" @comments="(value:OfficeCommentState|undefined)=>emit('officeComments',value)" @presentation="(value:OfficePresentationState|undefined)=>emit('officePresentation',value)" @presentation-handled="emit('officePresentationHandled')"/><div v-else class="th-attachment-content" data-testid="attachment-reader-body"><p v-if="!file.excerpt">{{t('attachmentMetadata')}}</p><div v-else-if="kind==='csv'" class="th-material-table"><table data-testid="attachment-csv"><tbody><tr v-for="(row,index) in rows" :key="index"><template v-for="(cell,column) in row" :key="column"><th v-if="index===0" scope="col">{{cell}}</th><td v-else>{{cell}}</td></template></tr></tbody></table></div><div v-else-if="kind==='code'" class="th-material-code" data-testid="attachment-code"><CodePreview :content="file.excerpt" :source="source" :annotating="annotating" :marks="marks" :selectable="selectable" @selection="(range:DocumentRange,request:string)=>emit('selection',range,request)" @annotate="(line:number,trigger:HTMLElement)=>emit('annotate',line,trigger)" @mark="(id:string,trigger:HTMLElement)=>emit('mark',id,trigger)"/></div><MarkdownBody v-else :source="file.excerpt"/></div></template>
<script setup lang="ts">
import {computed} from 'vue'
import type {FileAnnotationMark,HtmlAnnotationAvailability} from '../../../../packages/demo/conversation/file-annotation'
import type {DocumentRange} from '../../../../packages/demo/artifacts/content'
import type {AttachmentSelection} from '../../../../packages/demo/conversation/attachment-reader'
import type {ImageGallery} from '../../../../packages/demo/conversation/image-preview-gallery'
import type {OfficeCommentState,OfficePresentationCommand,OfficePresentationState} from '../../../../packages/demo/browser/office-state'
import {attachmentCsv,attachmentReaderKind,type ChatAttachment} from '../../../../packages/demo/attachments'
import {localFile} from '../../../../packages/demo/browser/local-files'
import {text as t} from '../../../../packages/demo/i18n'
import MarkdownBody from './MarkdownBody.vue'
import ImagePreview from './ImagePreview.vue'
import MediaPreview from './MediaPreview.vue'
import HtmlPreview from './HtmlPreview.vue'
import LatexPreview from './LatexPreview.vue'
import PdfPreview from './PdfPreview.vue'
import type {PdfPaginationState} from '../../../../packages/demo/browser/pdf-preview'
import ArchivePreview from './ArchivePreview.vue'
import OfficePreview from './OfficePreview.vue'
import AgentEmailPreview from './AgentEmailPreview.vue'
import CodePreview from './CodePreview.vue'
const props=defineProps<{file:ChatAttachment;imageGallery?:ImageGallery;source?:{range:DocumentRange;request:number};annotating?:boolean;marks?:FileAnnotationMark[];selectable?:boolean;showOfficeComments?:boolean;officePresentationCommand?:OfficePresentationCommand}>(),emit=defineEmits<{imageSelect:[selection:AttachmentSelection];annotate:[line:number,trigger:HTMLElement];mark:[id:string,trigger:HTMLElement];selection:[range:DocumentRange,request:string];htmlAnnotationAvailability:[value:HtmlAnnotationAvailability];officeComments:[value:OfficeCommentState|undefined];officePresentation:[value:OfficePresentationState|undefined];officePresentationHandled:[];pdfPagination:[value:PdfPaginationState|undefined]}>(),kind=computed(()=>attachmentReaderKind(props.file)),rows=computed(()=>kind.value==='csv'?attachmentCsv(props.file.excerpt??''):[]),excerptFallback=computed(()=>['pdf','archive','office'].includes(kind.value)&&!!props.file.excerpt&&!localFile(props.file))
</script>
<style scoped>.th-attachment-content{min-height:0;overflow:auto;overscroll-behavior:contain;padding:16px 8px 8px;scrollbar-width:thin}</style>
