<template><svg v-if="status==='pending'||status==='queued'" :data-job-status-icon="status" aria-hidden="true" :width="size" :height="size" viewBox="0 0 15 16" fill="none"><circle cx="7.33" cy="8" r="6.44" stroke="#f1a403" stroke-width="1.33" stroke-dasharray="2.17 1.44"/></svg><svg v-else :class="{'th-spinning':status==='running'}" :data-job-status-icon="status" aria-hidden="true" :width="size" :height="size" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path :d="iconPaths[jobStatusIcon(status)]"/></svg></template>
<script setup lang="ts">
import type {JobStatus} from '../../../../packages/demo/model'
import {jobStatusIcon} from '../../../../packages/demo/conversation/job-status'
import {iconPaths} from '../../../../packages/demo/icons'
withDefaults(defineProps<{status:JobStatus;size?:number}>(),{size:14})
</script>
