<template><div class="th-pdf-pagination" :class="{'th-pdf-pagination-mini':compact}" :data-pdf-pagination="compact?'mini':'full'">
 <component :is="'button'" v-if="!compact" class="th-pdf-page-button" type="button" :aria-label="t('pdfPrevious')" :disabled="state.page<=1" @click="state.goTo(state.page-1)">‹</component>
 <component :is="'input'" ref="input" class="th-pdf-page-input" :aria-label="t('pdfPage')" inputmode="numeric" :value="value" @input="change" @blur="commit" @keydown="handleKey"/><span>/ {{state.total}}</span>
 <component :is="'button'" v-if="!compact" class="th-pdf-page-button" type="button" :aria-label="t('pdfNext')" :disabled="state.page>=state.total" @click="state.goTo(state.page+1)">›</component>
</div></template>
<script setup lang="ts">
import {onUnmounted,ref,watch} from 'vue'
import type {PdfPaginationState} from '../../../../packages/demo/browser/pdf-preview'
import {text as t} from '../../../../packages/demo/i18n'
const props=defineProps<{state:PdfPaginationState;compact?:boolean}>(),input=ref<HTMLInputElement>(),value=ref(String(props.state.page))
let timer:number|undefined
watch(()=>props.state.page,page=>{if(document.activeElement!==input.value)value.value=String(page)})
function change(event:Event){value.value=(event.target as HTMLInputElement).value;window.clearTimeout(timer);const page=Number(value.value);if(/^\d+$/.test(value.value)&&Number.isSafeInteger(page)&&page>=1&&page<=props.state.total&&page!==props.state.page)timer=window.setTimeout(()=>props.state.goTo(page),300)}
function commit(){window.clearTimeout(timer);const page=Number(value.value);if(/^\d+$/.test(value.value)&&Number.isSafeInteger(page)&&page>=1&&page<=props.state.total)props.state.goTo(page);else value.value=String(props.state.page)}
function handleKey(event:KeyboardEvent){if(event.key==='Enter')(event.target as HTMLInputElement).blur()}
onUnmounted(()=>window.clearTimeout(timer))
</script>
