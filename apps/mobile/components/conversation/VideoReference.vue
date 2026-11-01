<template><span ref="root" class="th-inline-video-reference" data-inline-kind="video-reference" :data-video-reference-id="tag.id"><component :is="'button'" type="button" class="th-inline-tag th-inline-tag-button" data-video-reference-trigger><img v-if="tag.thumbnail&&broken!==tag.thumbnail" :src="tag.thumbnail" alt="" @error="broken=tag.thumbnail"/><Icon v-else name="image" :size="14"/><span>{{tag.title}}</span></component></span></template>
<script setup lang="ts">
import {onBeforeUnmount,onMounted,ref,watch} from 'vue'
import {observeVideoReference} from '../../../../packages/demo/browser/video-reference'
import type {VideoReference} from '../../../../packages/demo/conversation/video-reference'
import Icon from '../Icon.uvue'
import '../../../../packages/demo/visual/video-reference.css'
const props=defineProps<{tag:VideoReference}>(),root=ref<HTMLElement>(),broken=ref('')
let release:(()=>void)|undefined
function bind(){release?.();release=root.value?observeVideoReference(root.value,props.tag):undefined}
onMounted(bind);watch(()=>props.tag,bind);onBeforeUnmount(()=>release?.())
</script>
