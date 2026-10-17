<template><section data-testid="image-preview"><template v-if="url&&!failed"><div class="tools"><button role="button" tabindex="0" @keydown="activateWebButton" :aria-label="t('imageZoomOut')" :disabled="zoom<=.5" @click="zoom=Math.max(.5,zoom-.25)">−</button><button role="button" tabindex="0" @keydown="activateWebButton" @click="zoom=1">{{t('imageFit')}} · {{Math.round(zoom*100)}}%</button><button role="button" tabindex="0" @keydown="activateWebButton" :aria-label="t('imageZoomIn')" :disabled="zoom>=3" @click="zoom=Math.min(3,zoom+.25)">+</button></div><div class="canvas" tabindex="0" :aria-label="file.name"><img :src="url" :alt="file.name" :style="{width:zoom*100+'%'}" @error="failed=true"/></div></template><p v-else>{{t('imageUnavailable')}}</p></section></template>
<script setup lang="ts">
import {ref,watch} from 'vue'
import type {ChatAttachment} from '../../../../packages/demo/attachments'
import {imageFile} from '../../../../packages/demo/browser/image-files'
import {activateWebButton} from '../../../../packages/demo/web-ui'
import {text as t} from '../../../../packages/demo/i18n'
const props=defineProps<{file:ChatAttachment}>(),url=ref(''),zoom=ref(1),failed=ref(false)
watch(()=>imageFile(props.file),(raw,_,onCleanup)=>{zoom.value=1;failed.value=false;if(!raw){url.value='';return}const object=URL.createObjectURL(raw);url.value=object;onCleanup(()=>URL.revokeObjectURL(object))},{immediate:true})
</script>
<style scoped>.tools{display:flex;justify-content:center;gap:8px;padding:8px}.tools button{display:inline-flex;align-items:center;justify-content:center;margin:0;min-height:44px;min-width:44px;border:0;border-radius:6px;background:var(--surface2);color:var(--text);font:12px/20px var(--th-font)}.canvas{overflow:auto;max-height:60dvh;border-radius:8px;background:var(--surface2)}img{display:block;max-width:none;height:auto;object-fit:contain;margin:auto}p{font-size:14px;line-height:1.7;color:var(--muted)}</style>
