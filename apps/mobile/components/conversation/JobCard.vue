<template><div class="th-job" data-testid="job-card" :data-step-item-id="item.id" :data-job-id="item.jobId" :data-job-status="item.status" :data-compact="compact||undefined" :data-recorded-duration="item.durationSeconds!==undefined||undefined"><component :is="canOpen===false?'div':'button'" :type="canOpen===false?undefined:'button'" :class="{'th-job-static':canOpen===false}" :data-testid="deliveryId?'workflow-delivery':undefined" :data-workflow-id="deliveryId" :data-workflow-job-trigger="item.kind==='workflow'||undefined" :title="item.title" @click="canOpen!==false&&emit('open',$event.currentTarget)"><span class="th-job-icon"><Icon :name="item.kind==='exec'?'terminal':'subagents'" :size="16"/></span><span class="th-job-title">{{item.title}}</span><span v-if="confirmation" class="th-job-status th-workflow-awaiting"><svg class="th-spinning" aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path :d="iconPaths.loader"/></svg>{{t('workflowAwaiting')}}</span><span v-else-if="compact" class="th-job-status" :aria-label="t(jobStatusWord(item.status))" :title="t(jobStatusWord(item.status))"><JobStatusIcon :status="item.status"/></span><span v-else class="th-job-status"><JobStatusIcon :status="item.status"/> {{item.status==='succeeded'&&item.durationSeconds!==undefined?compactWorkDuration(item.durationSeconds)+' ':''}}{{t(jobStatusWord(item.status))}}</span></component><WorkflowConfirmation v-if="confirmation" embedded :event="confirmation" :on-action="onWorkCard"/></div></template>
<script setup lang="ts">
import type {JobTraceItem} from '../../../../packages/demo/model'
import type {WorkflowConfirmationEvent} from '../../../../packages/demo/conversation/workflow'
import type {WorkCardHandler} from '../../../../packages/demo/conversation/work-card-action'
import {jobStatusWord} from '../../../../packages/demo/conversation/work-trace'
import {compactWorkDuration} from '../../../../packages/demo/conversation/presentation'
import {text as t} from '../../../../packages/demo/i18n'
import Icon from '../Icon.uvue'
import JobStatusIcon from './JobStatusIcon.vue'
import WorkflowConfirmation from './WorkflowConfirmation.vue'
import {iconPaths} from '../../../../packages/demo/icons'
withDefaults(defineProps<{item:JobTraceItem;compact?:boolean;confirmation?:WorkflowConfirmationEvent;onWorkCard?:WorkCardHandler;deliveryId?:string;canOpen?:boolean}>(),{canOpen:true})
const emit=defineEmits<{open:[trigger:EventTarget|null]}>()
</script>
