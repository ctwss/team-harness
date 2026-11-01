<template><view :id="hostId" class="file-host" aria-hidden="true"/></template>
<script setup lang="ts">
import {getCurrentInstance,onMounted,onBeforeUnmount} from 'vue'
import {CHAT_FILE_ACCEPT} from '../../../../packages/demo/attachments'
const props=defineProps<{label:string}>(),emit=defineEmits<{files:[files:File[]]}>()
const hostId='chat-file-input-'+getCurrentInstance()?.uid
let input:HTMLInputElement|undefined
function change(){if(input){emit('files',Array.from(input.files??[]));input.value=''}}
// uni-app compiles template input to uni-input, whose Web contract has no file type.
// Keep this browser capability local and release its DOM/listener with the component.
onMounted(()=>{input=document.createElement('input');input.type='file';input.multiple=true;input.accept=CHAT_FILE_ACCEPT;input.tabIndex=-1;input.setAttribute('aria-label',props.label);input.addEventListener('change',change);document.getElementById(hostId)?.append(input)})
onBeforeUnmount(()=>{input?.removeEventListener('change',change);input?.remove();input=undefined})
defineExpose({pick:()=>input?.click()})
</script>
<style scoped>.file-host{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0);opacity:0;pointer-events:none}</style>
