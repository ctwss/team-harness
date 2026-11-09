<template>
 <section v-if="!survey.score" class="th-response-survey th-survey-offered" data-testid="response-survey"><span>{{t('surveyTitle')}}</span><SurveyStars :score="survey.score" :disabled="busy" @rate="(score:SurveyScore)=>perform({kind:'rate',score})"/></section>
 <section v-else class="th-response-survey" data-testid="response-survey"><header><strong>{{t('surveyTitle')}}</strong><SurveyStars :score="survey.score" :disabled="busy" @rate="(score:SurveyScore)=>perform({kind:'rate',score})"/></header>
  <component :is="'label'" v-if="survey.score<=3">{{t('surveyIssue')}}<component :is="'select'" :aria-label="t('surveyIssue')" :value="issue??''" :disabled="busy" @change="issue=($event.target as HTMLSelectElement).value as SurveyIssue||undefined"><option value="">{{t('questionOptional')}}</option><option v-for="value in surveyIssues" :key="value" :value="value">{{t(surveyIssueLabels[value])}}</option></component></component>
  <component :is="'label'">{{t('surveyComment')}}<component :is="'textarea'" :aria-label="t('surveyComment')" maxlength="2000" :value="comment" :disabled="busy" @input="comment=($event.target as HTMLTextAreaElement).value"/></component>
  <div class="th-survey-footer"><component :is="'label'"><component :is="'input'" type="checkbox" :checked="allow" :disabled="busy" @change="allow=($event.target as HTMLInputElement).checked"/>{{t('responseCollect')}}</component><component :is="'button'" type="button" :disabled="busy" @click="perform({kind:'skip'})">{{t('surveySkip')}}</component><component :is="'button'" type="button" class="th-survey-submit" :disabled="busy" @click="perform({kind:'submit',...((survey.score??0)<=3&&issue?{issue}:{}),comment,allowCollectInfo:allow})">{{t('surveySubmit')}}</component></div><small>{{t('responseFeedbackMock')}}</small>
 </section>
</template>
<script setup lang="ts">
import {onBeforeUnmount,ref} from 'vue'
import {surveyIssues,surveyIssueLabels,type ResponseSurvey as Survey,type SurveyCommand,type SurveyIssue,type SurveyScore} from '../../../../packages/demo/conversation/response-survey'
import {text as t} from '../../../../packages/demo/i18n'
import SurveyStars from './SurveyStars.vue'
const props=defineProps<{survey:Survey;onAction:(command:SurveyCommand)=>Promise<boolean|undefined>}>(),issue=ref<SurveyIssue>(),comment=ref(''),allow=ref(props.survey.allowCollectInfo),busy=ref(false)
let alive=true
onBeforeUnmount(()=>{alive=false})
async function perform(command:SurveyCommand){if(busy.value)return;busy.value=true;try{await props.onAction(command)}finally{if(alive)busy.value=false}}
</script>
