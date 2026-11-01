<template><p>{{question.prompt}}</p><template v-if="question.approval?.kind==='manus-api'"><strong>{{t('approvalApiActions')}}</strong><ul><li v-for="action in question.approval.actions" :key="action">{{action}}</li></ul><p>{{question.approval.description}}</p></template><template v-else-if="question.approval?.kind==='media'"><p>{{question.approval.description}}</p><ul v-if="question.response?.selected[0]==='allow'"><li>{{t('approvalMediaRights')}}</li><li>{{t('approvalMediaTerms')}}</li></ul></template><dl v-else-if="question.approval&&question.approval.kind!=='data-control'&&question.approval.kind!=='touchpoint'"><div><dt>{{t('approvalDevice')}}</dt><dd>{{question.approval.device}}</dd></div><div><dt>{{t('approvalTarget')}}</dt><dd>{{question.approval.target}}</dd></div><div v-if="question.approval.purpose"><dt>{{t('approvalPurpose')}}</dt><dd>{{question.approval.purpose}}</dd></div></dl></template>
<script setup lang="ts">
import type {TaskQuestion} from '../../../../packages/demo/conversation/question'
import {text as t} from '../../../../packages/demo/i18n'
defineProps<{question:TaskQuestion}>()
</script>
