<template><section v-if="error" class="content-error" role="alert"><h2>{{t('previewFailed')}}</h2><p>{{error}}</p><button role="button" tabindex="0" @keydown="activateWebButton" @click="retry">{{t('previewRetry')}}</button><button role="button" tabindex="0" @keydown="activateWebButton" @click="emit('fix',error)">{{t('previewFix')}}</button></section><slot v-else :key="attempt"/></template>
<script setup lang="ts">
import {activateWebButton} from '../../../../packages/demo/web-ui'
import {ref,onErrorCaptured} from 'vue'
import {text as t} from '../../../../packages/demo/i18n'
const emit=defineEmits<{fix:[message:string]}>(),error=ref(''),attempt=ref(0)
onErrorCaptured(value=>{error.value=(value instanceof Error?value.message:String(value)).slice(0,400);return false})
function retry(){attempt.value++;error.value=''}
</script>
<style scoped>.content-error{padding:20px;color:var(--text)}h2{font-size:16px}p{white-space:pre-wrap;overflow-wrap:anywhere;font-size:13px}button{min-height:44px;padding:8px 12px;border:1px solid var(--border);border-radius:8px;margin:4px;background:var(--surface);color:var(--text)}</style>
