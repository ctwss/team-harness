<template><section v-if="active&&!question.response" class="th-queue-card" data-testid="queue-card" :data-question-id="question.id" :data-queue-status="question.queue!.status"><p>{{t(question.queue!.status==='waiting'?'queueCardWaiting':'queueCardError')}}</p><div class="th-queue-details"><p v-if="question.queue!.status==='waiting'"><strong>{{t('queueCardEstimate')}}：</strong>{{queueWaitText(question.queue!.waitSeconds)}}</p><template v-if="question.queue!.modes.length"><strong>{{t('queueCardAlternative')}}</strong><ul><li v-for="(mode,index) in question.queue!.modes" :key="mode.id">{{question.options[index+1].label}} · {{queueWaitText(mode.waitSeconds)}}</li></ul></template><div class="th-queue-actions"><component :is="'button'" v-for="option in question.options" :key="option.id" type="button" class="th-queue-action" :data-queue-choice="option.id" :disabled="submitting" @click="emit('choose',option.id)">{{option.label}}</component></div></div><small>{{t('queueCardMock')}}</small></section></template>
<script setup lang="ts">
import {queueWaitText,type TaskQuestion} from '../../../../packages/demo/conversation/question'
import {text as t} from '../../../../packages/demo/i18n'
defineProps<{question:TaskQuestion;active:boolean;submitting:boolean}>()
const emit=defineEmits<{choose:[id:string]}>()
</script>
