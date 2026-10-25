<template><div ref="host" class="th-chat-editor" :data-compact="compact" :data-framed="framed"/></template>
<script setup lang="ts">
import {onMounted,onUnmounted,ref,watch} from 'vue'
import {mountChatEditor} from '../../../../packages/demo/browser/chat-editor'
import {composerShortcut} from '../../../../packages/demo/web-ui'
import type {MarkdownFormat} from '../../../../packages/demo/browser/composers'
const props=defineProps<{draft:string;compact?:boolean;framed?:boolean;multiline?:boolean;maxLength?:number;primary?:boolean;label:string;placeholder:string}>()
const emit=defineEmits<{draft:[value:string];submit:[];context:[]}>()
const host=ref<HTMLElement>()
let controller:ReturnType<typeof mountChatEditor>|undefined
const options=()=>({primary:props.primary,draft:props.draft,label:props.label,placeholder:props.placeholder,maxLength:props.maxLength,multiline:props.multiline,onDraft:(value:string)=>emit('draft',value),onKeyDown:(event:KeyboardEvent,draft:string)=>{
 const action=composerShortcut(event,draft,false)
 if(!action)return false
 event.preventDefault();event.stopPropagation();if(action==='context')emit('context');else emit('submit');return true
}})
onMounted(()=>{if(host.value)controller=mountChatEditor(host.value,options())})
watch(()=>[props.draft,props.placeholder,props.label,props.multiline,props.maxLength],()=>controller?.update(options()))
onUnmounted(()=>controller?.dispose())
defineExpose({focus:()=>controller?.focus(),format:(kind:MarkdownFormat)=>controller?.format(kind)})
</script>
