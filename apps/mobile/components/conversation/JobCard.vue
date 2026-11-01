<template><div class="th-job" data-testid="job-card" :data-step-item-id="item.id" :data-job-id="item.jobId" :data-job-status="item.status" :data-compact="compact||undefined" :data-recorded-duration="item.durationSeconds!==undefined||undefined"><component :is="'button'" type="button" :title="item.title" @click="emit('open',$event.currentTarget)"><Icon :name="item.kind==='exec'?'terminal':'subagents'" :size="16"/><span class="th-job-title">{{item.title}}<small v-if="!compact&&item.durationSeconds===undefined">{{item.agent}}</small></span><span v-if="compact" class="th-job-status" :aria-label="t(jobStatusWord(item.status))" :title="t(jobStatusWord(item.status))"><Icon :name="item.status==='succeeded'?'check':item.status==='running'?'loader':item.status==='stopped'?'stop':'close'" :size="14"/></span><span v-else class="th-job-status"><Icon v-if="item.status==='succeeded'&&item.durationSeconds!==undefined" name="check" :size="14"/> {{item.durationSeconds!==undefined?compactWorkDuration(item.durationSeconds)+' ':''}}{{t(jobStatusWord(item.status))}}</span></component></div></template>
<script setup lang="ts">
import type {JobTraceItem} from '../../../../packages/demo/model'
import {jobStatusWord} from '../../../../packages/demo/conversation/work-trace'
import {compactWorkDuration} from '../../../../packages/demo/conversation/presentation'
import {text as t} from '../../../../packages/demo/i18n'
import Icon from '../Icon.uvue'
defineProps<{item:JobTraceItem;compact?:boolean}>()
const emit=defineEmits<{open:[trigger:EventTarget|null]}>()
</script>
