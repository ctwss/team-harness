<template><section ref="root" class="th-image-preview" data-testid="image-preview" :data-preview-failed="failed||undefined" tabindex="-1"><template v-if="raw&&url&&!failed"><div ref="canvas" class="th-image-preview-canvas" tabindex="0" :aria-label="file.name"><img :key="url" ref="image" :src="url" :alt="file.name" draggable="false" :style="{visibility:loaded?'visible':'hidden'}" @load="loaded=true" @error="failed=true"/><span v-if="!loaded" role="status">{{t('mediaPreparing')}}</span></div><div class="th-image-preview-tools"><component :is="'button'" type="button" :aria-label="t('imageZoomOut')" :disabled="!loaded||zoom<=.1" @click="gesture?.setScale(zoom-.25)">−</component><component :is="'button'" type="button" :disabled="!loaded" @click="gesture?.reset()">{{t('imageFit')}} · {{Math.round(zoom*100)}}%</component><component :is="'button'" type="button" :aria-label="t('imageZoomIn')" :disabled="!loaded||zoom>=10" @click="gesture?.setScale(zoom+.25)">+</component></div></template><p v-else :role="failed?'alert':undefined">{{t(failed?'imageFailed':raw?'mediaPreparing':'imageUnavailable')}}</p><div ref="galleryHost" class="th-image-gallery-host"/></section></template>
<script setup lang="ts">
import {computed,nextTick,onMounted,onUnmounted,ref,shallowRef,watch} from 'vue'
import type {ChatAttachment} from '../../../../packages/demo/attachments'
import type {AttachmentSelection} from '../../../../packages/demo/conversation/attachment-reader'
import type {ImageGallery} from '../../../../packages/demo/conversation/image-preview-gallery'
import {localFile} from '../../../../packages/demo/browser/local-files'
import {mountImagePreviewGestures} from '../../../../packages/demo/browser/image-preview-gestures'
import {mountImagePreviewGallery} from '../../../../packages/demo/browser/image-preview-gallery'
import {text as t} from '../../../../packages/demo/i18n'
import '../../../../packages/demo/visual/image-preview.css'
const props=defineProps<{file:ChatAttachment;gallery?:ImageGallery}>(),emit=defineEmits<{select:[selection:AttachmentSelection]}>(),raw=computed(()=>localFile(props.file)),url=ref(''),zoom=ref(1),loaded=ref(false),failed=ref(false),root=ref<HTMLElement>(),galleryHost=ref<HTMLElement>(),canvas=ref<HTMLElement>(),image=ref<HTMLImageElement>(),gesture=shallowRef<ReturnType<typeof mountImagePreviewGestures>>()
let galleryControl:ReturnType<typeof mountImagePreviewGallery>|undefined
function choose(selection:AttachmentSelection){const current=props.gallery?.items.find(item=>item.key===props.gallery?.current)?.selection;if(current&&current.taskId===selection.taskId&&current.attempt===selection.attempt&&current.origin===selection.origin&&current.fileId===selection.fileId)gesture.value?.reset();else emit('select',selection)}
onMounted(()=>{if(root.value&&galleryHost.value){galleryControl=mountImagePreviewGallery(root.value,galleryHost.value,choose);galleryControl.update(props.gallery,!!raw.value)}})
onUnmounted(()=>{galleryControl?.dispose();galleryControl=undefined})
watch([()=>props.gallery,raw],([gallery,file])=>galleryControl?.update(gallery,!!file))
watch([raw,()=>props.file.id],([file],_,onCleanup)=>{zoom.value=1;loaded.value=false;failed.value=false;if(!file){url.value='';return}const object=URL.createObjectURL(file);url.value=object;onCleanup(()=>URL.revokeObjectURL(object))},{immediate:true})
watch([url,failed],async([value,error],_,onCleanup)=>{let active=true,controller:ReturnType<typeof mountImagePreviewGestures>|undefined;onCleanup(()=>{active=false;controller?.dispose();if(gesture.value===controller)gesture.value=undefined});if(!value||error)return;await nextTick();if(active&&canvas.value&&image.value){controller=mountImagePreviewGestures(canvas.value,image.value,value=>zoom.value=value);gesture.value=controller}},{immediate:true})
</script>
