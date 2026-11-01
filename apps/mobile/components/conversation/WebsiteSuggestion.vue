<template><component :is="'button'" type="button" class="th-website-suggestion" data-testid="website-suggestion" :disabled="busy" @click="create"><Icon name="browser" :size="14"/>{{t('websiteSuggestionAction')}}</component></template>
<script setup lang="ts">
import {ref} from 'vue'
import Icon from '../Icon.uvue'
import {text as t} from '../../../../packages/demo/i18n'
const props=defineProps<{onCreate:(prompt:string)=>Promise<unknown>}>(),busy=ref(false)
async function create(){if(busy.value)return;busy.value=true;try{await props.onCreate(t('websiteSuggestionPrompt'))}finally{busy.value=false}}
</script>
