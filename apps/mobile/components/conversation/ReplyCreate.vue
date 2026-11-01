<template><div data-testid="reply-create"><Select :label="t('replyCreate')" value="" :options="options" :disabled="busy" icon="sparkles" quiet @change="choose"/></div></template>
<script setup lang="ts">
import {ref} from 'vue'
import Select from '../Select.uvue'
import {replyCreatePrompt,type ReplyCreateKind} from '../../../../packages/demo/conversation/reply-create'
import {text as t} from '../../../../packages/demo/i18n'
const props=defineProps<{onCreate:(prompt:string)=>Promise<unknown>}>(),busy=ref(false)
const options=[{id:'slides',label:t('replyCreateSlides'),icon:'artifacts' as const},{id:'website',label:t('replyCreateWebsite'),icon:'browser' as const}]
async function choose(id:string){if(busy.value||id!=='slides'&&id!=='website')return;busy.value=true;try{await props.onCreate(replyCreatePrompt(id as ReplyCreateKind))}finally{busy.value=false}}
</script>
