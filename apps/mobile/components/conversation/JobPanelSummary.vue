<template><div data-testid="job-panel-summary"><section v-for="section in sections" :key="section.kind" class="th-cascade-summary"><h3>{{t(section.kind==='agent'?'childAgent':'jobProcesses')}} <span>{{section.jobs.length}}</span></h3><component :is="'button'" v-for="entry in section.jobs.slice(0,5)" :key="entry.key" type="button" :data-summary-job="entry.item.id" @click="emit('open',entry,section.jobs[0],false,$event.currentTarget)"><Icon :name="section.kind==='process'?'terminal':'subagents'" :size="16"/><span :title="entry.item.title">{{entry.item.title}}</span><i :title="t(jobStatusWord(status(entry)))"><JobStatusIcon :status="status(entry)"/></i></component><component :is="'button'" v-if="section.jobs.length>5" type="button" :data-testid="'job-summary-all-'+section.kind" class="th-cascade-summary-all" @click="emit('open',section.jobs[0],section.jobs[0],true,$event.currentTarget)">{{t('jobViewAll')}}<Icon name="chevron" :size="16"/></component></section></div></template>
<script setup lang="ts">
import type {jobPanelSummaries,JobPanelEntry} from '../../../../packages/demo/conversation/job-panel'
import {jobGroupStatus} from '../../../../packages/demo/conversation/work-trace'
import {jobStatusWord} from '../../../../packages/demo/conversation/job-status'
import {text as t} from '../../../../packages/demo/i18n'
import Icon from '../Icon.uvue'
import JobStatusIcon from './JobStatusIcon.vue'
defineProps<{sections:ReturnType<typeof jobPanelSummaries>}>()
const emit=defineEmits<{open:[entry:JobPanelEntry,anchor:JobPanelEntry,list:boolean,trigger:EventTarget|null]}>()
function status(entry:JobPanelEntry){return entry.item.type==='job'?entry.item.status:jobGroupStatus(entry.item)}
</script>
