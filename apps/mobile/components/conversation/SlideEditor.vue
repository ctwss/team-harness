<template><div ref="root" class="th-slide-editor"><SlideSurface :page="page" mode="page"/></div><p v-if="notice" role="status">{{notice}}</p></template>
<script setup lang="ts">
import {onMounted,onUnmounted,ref,watch} from 'vue'
import {mountSlideEditor} from '../../../../packages/demo/browser/slide-editor'
import type {SlidePage} from '../../../../packages/demo/conversation/slides'
import type {SlideEditCommand} from '../../../../packages/demo/conversation/slide-edit'
import SlideSurface from './SlideSurface.vue'
const props=defineProps<{page:SlidePage;onAction?:(command:SlideEditCommand)=>Promise<boolean|undefined>}>(),root=ref<HTMLElement>(),notice=ref('')
let controller:ReturnType<typeof mountSlideEditor>|undefined
onMounted(()=>{if(root.value){controller=mountSlideEditor(root.value,command=>props.onAction?.(command)??Promise.resolve(false),message=>notice.value=message);controller.update(props.page,!!props.onAction)}})
watch(()=>[props.page,props.onAction],()=>controller?.update(props.page,!!props.onAction),{deep:true})
onUnmounted(()=>controller?.dispose())
</script>
