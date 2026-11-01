<template><span ref="root" class="th-annotation-reference" data-inline-kind="image-annotation" data-reference-hover-anchor data-hover-kind="annotation" :data-hover-title="tag.name" :data-hover-summary="t('annotationMock')" :data-hover-image="hover" :data-hover-bounds="bounds"><component :is="'button'" type="button" data-reference-open @click="show"><Icon v-if="failed.has(tag.image)" name="image" :size="20"/><img v-else :src="tag.image" alt="" @error="fail(tag.image)"/><small v-if="tag.index">{{tag.index}}</small><span>{{tag.name}}</span></component><Teleport to="body"><div v-if="open" class="th-annotation-mask" @click.self="open=false"><section ref="dialog" class="th-annotation-dialog" role="dialog" aria-modal="true" :aria-label="t('annotationDetails')" tabindex="-1" data-testid="image-annotation-dialog"><header><h2>{{tag.name}}</h2><component :is="'button'" type="button" :aria-label="t('close')" @click="open=false"><Icon name="close" :size="18"/></component></header><nav v-if="tag.markedImage"><component :is="'button'" type="button" :aria-pressed="!marked" @click="marked=false">{{t('annotationOriginal')}}</component><component :is="'button'" type="button" :aria-pressed="marked" @click="marked=true">{{t('annotationMarked')}}</component></nav><div class="th-annotation-view"><span v-if="failed.has(active)">{{t('annotationUnavailable')}}</span><img v-else :src="active" :alt="tag.name" @error="fail(active)"/></div><small>{{t('annotationMock')}}</small></section></div></Teleport></span></template>
<script setup lang="ts">
import {computed,nextTick,onBeforeUnmount,onMounted,ref,watch} from 'vue'
import {observeReferenceHover} from '../../../../packages/demo/browser/reference-hover'
import {trapDialog} from '../../../../packages/demo/web-ui'
import type {MessageInlineTag} from '../../../../packages/demo/conversation/message-inline'
import {text as t} from '../../../../packages/demo/i18n'
import Icon from '../Icon.uvue'
import '../../../../packages/demo/visual/image-annotation.css'
import '../../../../packages/demo/visual/reference-hover.css'
const props=defineProps<{tag:Extract<MessageInlineTag,{kind:'image-annotation'}>}>(),root=ref<HTMLElement>(),dialog=ref<HTMLElement>(),open=ref(false),marked=ref(false),failed=ref(new Set<string>())
const crop=computed(()=>props.tag.bounds&&props.tag.markedImage&&props.tag.markedImage!==props.tag.image?props.tag.bounds:undefined),hover=computed(()=>crop.value?props.tag.image:props.tag.markedImage||props.tag.image),active=computed(()=>marked.value&&props.tag.markedImage?props.tag.markedImage:props.tag.image),bounds=computed(()=>crop.value?[crop.value.x,crop.value.y,crop.value.width,crop.value.height,crop.value.imageWidth,crop.value.imageHeight].join(','):undefined)
let releaseHover:(()=>void)|undefined,releaseDialog:(()=>void)|undefined
onMounted(()=>{if(root.value)releaseHover=observeReferenceHover(root.value)})
watch(open,async value=>{releaseDialog?.();releaseDialog=undefined;if(value){await nextTick();if(open.value&&dialog.value)releaseDialog=trapDialog(dialog.value,()=>{open.value=false})}})
onBeforeUnmount(()=>{releaseDialog?.();releaseHover?.()})
function show(){marked.value=false;open.value=true}
function fail(source:string){failed.value=new Set([...failed.value,source])}
</script>
