<template><div ref="host" class="th-chat-editor" :data-compact="compact" :data-framed="framed"/></template>
<script setup lang="ts">
import {onMounted,onUnmounted,ref,watch} from 'vue'
import {mountChatEditor} from '../../../../packages/demo/browser/chat-editor'
import {composerShortcut} from '../../../../packages/demo/web-ui'
import type {MarkdownFormat} from '../../../../packages/demo/browser/composers'
import type {CanvasDraftMark} from '../../../../packages/demo/conversation/canvas-mark'
const props=defineProps<{draft:string;canvasMarks?:CanvasDraftMark[];compact?:boolean;framed?:boolean;multiline?:boolean;maxLength?:number;primary?:boolean;label:string;placeholder:string}>()
const emit=defineEmits<{draft:[value:string];canvasMarksRestored:[draft:string,marks:CanvasDraftMark[]];submit:[];context:[]}>()
const host=ref<HTMLElement>()
let controller:ReturnType<typeof mountChatEditor>|undefined
const options=()=>({primary:props.primary,draft:props.draft,canvasMarks:props.canvasMarks,label:props.label,placeholder:props.placeholder,maxLength:props.maxLength,multiline:props.multiline,onDraft:(value:string)=>emit('draft',value),onCanvasMarksRestored:(draft:string,marks:CanvasDraftMark[])=>emit('canvasMarksRestored',draft,marks),onKeyDown:(event:KeyboardEvent,draft:string)=>{
 const action=composerShortcut(event,draft,false)
 if(!action)return false
 event.preventDefault();event.stopPropagation();if(action==='context')emit('context');else emit('submit');return true
}})
onMounted(()=>{if(host.value)controller=mountChatEditor(host.value,options())})
watch(()=>[props.draft,props.canvasMarks,props.placeholder,props.label,props.multiline,props.maxLength],()=>{controller?.update(options())})
onUnmounted(()=>controller?.dispose())
defineExpose({focus:()=>controller?.focus(),format:(kind:MarkdownFormat)=>controller?.format(kind)})
</script>
