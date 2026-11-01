<template>
 <section ref="root" tabindex="-1" class="th-workflow-confirm" data-testid="workflow-confirmation" :data-workflow-id="event.id" :data-workflow-status="event.status"><header><Icon name="team" :size="16"/><span>{{event.brief}}</span></header><div v-if="event.status==='required'" class="th-workflow-action"><div><strong>{{t('workflowConfirm')}}</strong><small>{{event.owner?t('workflowEstimate').replace('{count}',String(event.estimatedAgentCalls)):t('workflowOwnerOnly')}}</small></div><div v-if="active"><component :is="'button'" type="button" data-workflow-decision="reject" :disabled="busy" @click="decide('reject')">{{t('workflowCancel')}}</component><component :is="'button'" type="button" data-workflow-decision="approve" :disabled="busy" @click="decide('approve')">{{t('workflowStart')}}</component></div></div><p v-else role="status"><Icon :name="event.status==='approved'?'check':'info'" :size="16"/>{{t(event.status==='approved'?'workflowApproved':'workflowRejected')}}</p><small class="th-workflow-mock">{{t('workflowMock')}}</small></section>
</template>
<script setup lang="ts">
import {computed,nextTick,ref} from 'vue'
import type {WorkflowConfirmationEvent} from '../../../../packages/demo/conversation/workflow'
import type {WorkCardHandler} from '../../../../packages/demo/conversation/work-card-action'
import {text as t} from '../../../../packages/demo/i18n'
import Icon from '../Icon.uvue'
const props=defineProps<{event:WorkflowConfirmationEvent;onAction?:WorkCardHandler}>()
const root=ref<HTMLElement>(),busy=ref(false),active=computed(()=>props.event.status==='required'&&props.event.owner&&!props.event.readOnly&&!!props.onAction)
async function decide(decision:'approve'|'reject'){if(!active.value||busy.value)return;busy.value=true;try{if(await props.onAction!(props.event.id,{kind:'workflow',childId:props.event.id,command:{kind:'decide',decision}})){await nextTick();root.value?.focus({preventScroll:true})}}finally{busy.value=false}}
</script>
