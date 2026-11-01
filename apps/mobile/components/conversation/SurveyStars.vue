<template><div class="th-survey-stars" role="group" :aria-label="t('surveyTitle')"><component :is="'button'" v-for="value in scores" :key="value" type="button" :aria-label="t('surveyRate').replace('{count}',String(value))" :aria-pressed="score===value" :data-survey-score="value" :disabled="disabled" @click="emit('rate',value)"><span aria-hidden="true" :data-filled="!!score&&value<=score">★</span></component></div></template>
<script setup lang="ts">
import type {SurveyScore} from '../../../../packages/demo/conversation/response-survey'
import {text as t} from '../../../../packages/demo/i18n'
defineProps<{score?:SurveyScore;disabled:boolean}>()
const emit=defineEmits<{rate:[score:SurveyScore]}>(),scores:SurveyScore[]=[1,2,3,4,5]
</script>
