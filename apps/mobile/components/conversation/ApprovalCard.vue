<template>
 <section :id="'question-'+question.id" class="th-approval" data-testid="approval-card" :data-approval-id="question.id" :data-question-id="!result&&active?question.id:undefined" :data-status="result||(active?'pending':'ended')" :aria-busy="submitting" tabindex="-1">
  <details v-if="result"><summary><Icon :name="approvalIcon(question.approval!.kind)" :size="16"/><span>{{title}}</span><small>{{t(result==='allow'?'approvalAllowed':'approvalDenied')}}</small><Icon name="down" :size="14"/></summary><ApprovalDetails :question="question"/></details>
  <template v-else>
   <header><Icon :name="approvalIcon(question.approval!.kind)" :size="16"/><strong>{{title}}</strong></header><ApprovalDetails :question="question"/>
   <fieldset v-if="active&&question.approval?.kind==='media'" class="th-approval-checks"><component :is="'label'" class="th-approval-check-label"><component :is="'input'" class="th-approval-check-input" :checked="rights" type="checkbox" :disabled="submitting" @change="rights=($event.target as HTMLInputElement).checked"/>{{t('approvalMediaRights')}}</component><component :is="'label'" class="th-approval-check-label"><component :is="'input'" class="th-approval-check-input" :checked="terms" type="checkbox" :disabled="submitting" @change="terms=($event.target as HTMLInputElement).checked"/>{{t('approvalMediaTerms')}}</component></fieldset>
   <div v-if="active" class="th-approval-actions"><component :is="'button'" v-for="option in [...question.options].reverse()" :key="option.id" class="th-approval-choice" :data-approval-choice="option.id" type="button" :disabled="submitting||(question.approval?.kind==='media'&&option.id==='allow'&&(!rights||!terms))" @click="emit('choose',option.id,question.approval?.kind==='media'&&option.id==='allow'?['media-rights','media-terms']:undefined)">{{submitting&&selected[0]===option.id?t('questionSubmitting'):option.label}}</component></div><p v-else>{{t('approvalEnded')}}</p>
  </template>
  <p class="th-approval-mock">{{t('approvalMock')}}</p><p v-if="active&&!result&&submissionError" role="alert">{{t(question.approval?.kind==='media'?'approvalMediaSubmitError':'approvalSubmitError')}}</p><p v-if="storageError" role="status">{{t('composerStorageError')}}</p>
 </section>
</template>
<script setup lang="ts">
import {computed,ref} from 'vue'
import type {TaskQuestion} from '../../../../packages/demo/conversation/question'
import {approvalIcon,approvalTitle} from '../../../../packages/demo/conversation/question'
import {text as t} from '../../../../packages/demo/i18n'
import Icon from '../Icon.uvue'
import ApprovalDetails from './ApprovalDetails.vue'
const props=defineProps<{question:TaskQuestion;active:boolean;submitting:boolean;selected:string[];storageError:boolean;submissionError:boolean}>()
const emit=defineEmits<{choose:[id:string,acknowledgements?:string[]]}>()
const title=computed(()=>approvalTitle(props.question.approval!.kind)),result=computed(()=>props.question.response?.selected[0])
const rights=ref(false),terms=ref(false)
</script>
