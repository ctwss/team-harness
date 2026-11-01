<template><template v-if="fallback"><p class="th-plan-rich-fallback">{{t('planRichFallback')}}</p><component :is="'textarea'" ref="plain" data-plan-content data-plan-source :aria-label="t('planCardEdit')" maxlength="32000" :value="content" @input="editPlain"/></template><template v-else><div ref="host" class="th-plan-rich" data-testid="plan-rich-editor"/><div v-if="unsupported" class="th-plan-rich-notice" role="status"><span>{{t('planPasteUnsupported')}}</span><component :is="'button'" type="button" data-plan-source-edit @click="useSource">{{t('planSourceEdit')}}</component></div></template></template>
<script setup lang="ts">
import {nextTick,onMounted,onUnmounted,ref,watch} from 'vue'
import {mountChatEditor} from '../../../../packages/demo/browser/chat-editor'
import {text as t} from '../../../../packages/demo/i18n'
const props=defineProps<{content:string}>(),emit=defineEmits<{change:[value:string]}>(),host=ref<HTMLElement>(),plain=ref<HTMLTextAreaElement>(),fallback=ref(false),unsupported=ref(false)
let controller:ReturnType<typeof mountChatEditor>|undefined
const options=()=>({draft:props.content,label:t('planCardEdit'),placeholder:'',maxLength:32000,multiline:true,selectionToolbar:'plan' as const,preserveMarkdown:true,onDraft:(value:string)=>emit('change',value),onKeyDown:()=>false,onUnsupportedPaste:()=>{unsupported.value=true}})
function editPlain(event:Event){emit('change',(event.target as HTMLTextAreaElement).value)}
function useSource(){controller?.dispose();controller=undefined;fallback.value=true;void nextTick(()=>plain.value?.focus())}
onMounted(()=>{if(!host.value)return;let instance:ReturnType<typeof mountChatEditor>|undefined;try{instance=mountChatEditor(host.value,options());if(!instance.compatible()){instance.dispose();fallback.value=true;return}controller=instance}catch{instance?.dispose();fallback.value=true}})
watch(()=>props.content,()=>{const instance=controller;if(!instance)return;try{if(instance.update(options()))return}catch{}instance.dispose();controller=undefined;fallback.value=true})
onUnmounted(()=>controller?.dispose())
</script>
