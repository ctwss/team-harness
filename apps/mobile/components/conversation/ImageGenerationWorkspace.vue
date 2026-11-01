<template><section class="th-image-generation-workspace" data-testid="tool-detail" :data-tool-id="event.id"><header><h2>{{t('imageGenerationWorkspace')}}</h2><p>{{imageGenerationSummary(event)}}</p></header><div ref="host"/><div class="th-image-generation-gallery"><component :is="'button'" v-for="image in event.images" :key="image.id" type="button" :data-gallery-image="image.id" :disabled="!image.file||!canOpen" @click="open(image,$event)"><GeneratedImage :image="image" :model="event.model"/><span>{{generatedImageLabel(image)}}</span></component></div><small>{{t('imageGenerationWorkspaceMock')}}</small></section></template>
<script setup lang="ts">
import {onMounted,onUnmounted,ref,watch} from 'vue'
import {generatedImageLabel,imageGenerationSummary,type ImageGenerationEvent} from '../../../../packages/demo/conversation/image-generation'
import type {ChatAttachment} from '../../../../packages/demo/attachments'
import {mountImageCanvas} from '../../../../packages/demo/browser/image-canvas'
import type {CanvasGeneratorSend,CanvasVideoGeneratorSend} from '../../../../packages/demo/browser/image-canvas-generator'
import type {MediaGenerationEvent} from '../../../../packages/demo/conversation/media-generation'
import type {CanvasDraftMark} from '../../../../packages/demo/conversation/canvas-mark'
import type {CanvasMarkPort} from '../../../../packages/demo/browser/image-canvas-marks'
import {text as t} from '../../../../packages/demo/i18n'
import GeneratedImage from './GeneratedImage.vue'
const props=defineProps<{event:ImageGenerationEvent;videos:MediaGenerationEvent[];canOpen:boolean;scope:string;onGenerate?:CanvasGeneratorSend;onGenerateVideo?:CanvasVideoGeneratorSend;onMark?:CanvasMarkPort;canvasMarks?:CanvasDraftMark[];draft?:string}>(),host=ref<HTMLElement>()
const emit=defineEmits<{open:[file:ChatAttachment,trigger:EventTarget|null]}>()
let canvas:ReturnType<typeof mountImageCanvas>|undefined
onMounted(()=>{if(host.value){canvas=mountImageCanvas(host.value,(eventId,command)=>props.onGenerate?.(eventId,command)??Promise.resolve(false),(eventId,command)=>props.onGenerateVideo?.(eventId,command)??Promise.resolve(false),()=>props.onMark);canvas.update(props.event,props.scope,!!props.onGenerate,props.videos,!!props.onGenerateVideo,props.canvasMarks,props.draft)}})
watch(()=>[props.event,props.videos,props.scope,props.onGenerate,props.onGenerateVideo,props.onMark,props.canvasMarks,props.draft],()=>canvas?.update(props.event,props.scope,!!props.onGenerate,props.videos,!!props.onGenerateVideo,props.canvasMarks,props.draft),{deep:true})
onUnmounted(()=>canvas?.dispose())
function open(image:ImageGenerationEvent['images'][number],event:MouseEvent){if(image.file)emit('open',image.file,event.currentTarget)}
</script>
