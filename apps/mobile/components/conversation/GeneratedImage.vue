<template><span class="th-generated-image" :data-image-id="image.id" :data-image-status="image.status" :title="generatedImageLabel(image)"><component :is="'img'" v-if="url&&!failed" class="th-generated-image-img" :src="url" alt="" @error="failed=true"/><ImageLoading v-else-if="image.status==='running'&&model==='gpt-image'"/><span v-else aria-hidden="true">{{image.status==='running'?'…':'▧'}}</span></span></template>
<script setup lang="ts">
import {onUnmounted,ref,watch} from 'vue'
import {localFile} from '../../../../packages/demo/browser/local-files'
import {generatedImageLabel,type ImageGenerationEvent} from '../../../../packages/demo/conversation/image-generation'
import ImageLoading from './ImageLoading.vue'
const props=defineProps<{image:ImageGenerationEvent['images'][number];model?:string}>(),url=ref(''),failed=ref(false)
watch(()=>props.image.file,file=>{if(url.value)URL.revokeObjectURL(url.value);failed.value=false;const raw=file&&localFile(file);url.value=raw?URL.createObjectURL(raw):''},{immediate:true})
onUnmounted(()=>{if(url.value)URL.revokeObjectURL(url.value)})
</script>
