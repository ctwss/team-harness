<template><MarkdownBody v-if="output.kind==='markdown'" :source="output.content" variant="chat"/><pre v-else class="th-child-output" :data-child-output-kind="output.kind">{{output.content}}</pre></template>
<script setup lang="ts">
import type {JobResultView} from '../../../../packages/demo/conversation/job-detail'
import MarkdownBody from '../web/MarkdownBody.vue'
defineProps<{output:NonNullable<JobResultView['output']>}>()
</script>
