<template><pre class="th-recorded-terminal" data-testid="tool-output" data-kind="terminal"><span class="th-terminal-prompt">{{recorded.prompt}}</span>{{' '+recorded.command+'\n'}}<template v-for="run in terminalRuns(recorded.output)" :key="run.offset"><span v-if="run.wide" class="th-terminal-wide" :style="{width:run.cells+'ch'}">{{run.text}}</span><template v-else>{{run.text}}</template></template>{{'\n'}}<span class="th-terminal-prompt">{{recorded.endPrompt}}</span></pre></template>
<script setup lang="ts">
import type {RecordedTraceDetail} from '../../../../packages/demo/model'
import {terminalRuns} from '../../../../packages/demo/conversation/terminal-runs'
defineProps<{recorded:Extract<RecordedTraceDetail,{kind:'terminal'}>}>()
</script>
