<template><template v-if="request&&active&&!question.response"><section :id="'question-'+question.id" class="th-data-control" data-testid="data-control-card" :data-question-id="question.id" tabindex="-1"><div class="th-data-control-summary"><Icon name="info" :size="16"/><p><strong>{{request.source}}</strong> · {{t(request.sourceType==='tool'?'dataControlTool':'dataControlConnector')}}<br/>{{t('dataControlRequired')}}：{{request.requiredLevel}}<template v-if="request.currentLevel"> · {{t('dataControlCurrent')}}：{{request.currentLevel}}</template></p></div><p class="th-data-control-prompt">{{question.prompt}}</p><p v-if="request.detail" class="th-data-control-excerpt">{{request.detail.content}}</p><small>{{t('dataControlMock')}}</small><div class="th-data-control-actions"><component :is="'button'" type="button" data-data-control="deny" :disabled="submitting" @click="emit('choose','deny')">{{t('dataControlSkip')}}</component><component :is="'button'" v-if="request.detail" type="button" data-data-control="details" :disabled="submitting" @click="open=true">{{t('dataControlDetail')}}</component><component :is="'button'" type="button" data-data-control="allow" :disabled="submitting" @click="emit('choose','allow')">{{t('dataControlAccept')}}</component></div></section>
 <Teleport to="body"><div v-if="open&&request.detail" class="th-data-control-mask" @click.self="open=false"><section ref="dialog" class="th-data-control-dialog" role="dialog" aria-modal="true" :aria-label="request.detail.filename??t('dataControlDetailTitle')" tabindex="-1"><h2>{{request.detail.filename??t('dataControlDetailTitle')}}</h2><pre data-data-control-content>{{request.detail.content}}</pre><small>{{t('dataControlMock')}}</small><div class="th-data-control-actions"><component :is="'button'" type="button" @click="open=false">{{t('calendarCancel')}}</component><component :is="'button'" type="button" data-data-control-modal-allow :disabled="submitting" @click="open=false;emit('choose','allow')">{{t('dataControlAccept')}}</component></div></section></div></Teleport>
 </template></template>
<script setup lang="ts">
import {computed,nextTick,onBeforeUnmount,ref,watch} from 'vue'
import type {TaskQuestion} from '../../../../packages/demo/conversation/question'
import {trapDialog} from '../../../../packages/demo/web-ui'
import {text as t} from '../../../../packages/demo/i18n'
import Icon from '../Icon.uvue'
const props=defineProps<{question:TaskQuestion;active:boolean;submitting:boolean}>(),emit=defineEmits<{choose:[id:string]}>()
const request=computed(()=>props.question.approval?.kind==='data-control'?props.question.approval:undefined),open=ref(false),dialog=ref<HTMLElement>()
let release:(()=>void)|undefined
watch(open,async value=>{release?.();release=undefined;if(value){await nextTick();if(open.value&&dialog.value)release=trapDialog(dialog.value,()=>{open.value=false})}})
onBeforeUnmount(()=>release?.())
</script>
