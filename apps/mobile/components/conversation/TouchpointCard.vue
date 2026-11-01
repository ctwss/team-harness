<template><section v-if="request&&active&&!question.response" :id="'question-'+question.id" class="th-touchpoint" data-testid="touchpoint-card" :data-question-id="question.id" tabindex="-1"><header><Icon name="info" :size="18"/><strong>{{t('touchpointTitle')}}</strong></header><p>{{t(request.action==='call'?'touchpointCall':'touchpointSms')}}<strong v-if="request.targets.length">：{{request.targets.join('、')}}</strong></p><small>{{t('touchpointMock')}}</small><div class="th-touchpoint-actions"><component :is="'button'" type="button" data-touchpoint="deny" :disabled="submitting" @click="emit('choose','deny')">{{t('touchpointDeny')}}</component><component :is="'button'" type="button" data-touchpoint="allow" :disabled="submitting" @click="emit('choose','allow')">{{t('touchpointAllow')}}</component><details ref="menu" class="th-touchpoint-menu"><summary :aria-label="t('touchpointMore')" data-touchpoint="more"><Icon name="down" :size="16"/></summary><div role="menu"><component :is="'button'" type="button" role="menuitem" data-touchpoint="always" :disabled="submitting" @click="chooseAlways">{{t('touchpointAlways')}}</component></div></details></div></section></template>
<script setup lang="ts">
import {computed,ref,watch} from 'vue'
import type {TaskQuestion} from '../../../../packages/demo/conversation/question'
import {observeDetailsMenu} from '../../../../packages/demo/browser/details-menu'
import {text as t} from '../../../../packages/demo/i18n'
import Icon from '../Icon.uvue'
const props=defineProps<{question:TaskQuestion;active:boolean;submitting:boolean}>(),emit=defineEmits<{choose:[id:string]}>()
const request=computed(()=>props.question.approval?.kind==='touchpoint'?props.question.approval:undefined),menu=ref<HTMLDetailsElement>()
watch(menu,(node,_previous,onCleanup)=>{if(node)onCleanup(observeDetailsMenu(node))},{flush:'post'})
function chooseAlways(){if(menu.value)menu.value.open=false;emit('choose','always')}
</script>
