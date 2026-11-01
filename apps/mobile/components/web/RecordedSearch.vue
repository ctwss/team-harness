<template><div class="th-recorded-search" data-testid="tool-output" data-kind="search"><article v-for="result in results" :key="result.url+':'+result.title"><component :is="'a'" :href="result.url" target="_blank" rel="noreferrer"><span class="th-search-favicon" aria-hidden="true">{{initial(result.url)}}</span>{{result.title}}</component><p>{{result.summary}}</p></article></div></template>
<script setup lang="ts">
import type {RecordedTraceDetail} from '../../../../packages/demo/model'
defineProps<{results:Extract<RecordedTraceDetail,{kind:'search'}>['results']}>()
function initial(url:string){return new URL(url).hostname.replace(/^www\./,'').charAt(0).toUpperCase()}
</script>
