<template>
 <component :is="'button'" v-if="mode==='trigger'&&metadata" type="button" class="th-search-source-trigger" data-testid="search-sources-trigger" @click="emit('open',$event.currentTarget)"><span class="th-search-source-domains" aria-hidden="true"><span v-for="domain in searchSourceDomains(metadata)" :key="domain" class="th-search-source-icon" :title="domain">{{domain.charAt(0).toUpperCase()}}</span></span><span>{{t('chatSourcesCount')}}</span></component>
 <section v-else class="th-search-source-panel" data-testid="search-sources-panel">
  <p v-if="metadata?.simulated" class="th-search-source-disclosure">{{t('searchSourcesMock')}}</p>
  <p v-if="!metadata||metadata.state==='error'" role="status" class="th-search-source-state">{{t('searchSourcesError')}}</p>
  <div v-else-if="metadata.state==='loading'" role="status" :aria-label="t('searchSourcesLoading')"><div v-for="index in 6" :key="index" class="th-search-source-skeleton"/></div>
  <template v-else-if="metadata.results.length"><a v-for="result in searchSourceItems(metadata)" :key="result.key" class="th-search-source-result" data-search-result :href="result.url" target="_blank" rel="noopener noreferrer"><span class="th-search-source-domain"><span class="th-search-source-icon" aria-hidden="true">{{result.domain.charAt(0).toUpperCase()}}</span>{{result.domain}}</span><span class="th-search-source-title">{{result.title}}</span><span class="th-search-source-summary">{{result.summary}}</span></a></template>
  <p v-else class="th-search-source-state">{{t('searchSourcesEmpty')}}</p>
 </section>
</template>
<script setup lang="ts">
import type {SearchSources} from '../../../../packages/demo/conversation/search-sources'
import {searchSourceDomains,searchSourceItems} from '../../../../packages/demo/conversation/search-sources'
import {text as t} from '../../../../packages/demo/i18n'
defineProps<{mode:'trigger'|'panel';metadata?:SearchSources}>()
const emit=defineEmits<{open:[trigger:EventTarget|null]}>()
</script>
<style src="../../../../packages/demo/visual/search-sources.css"></style>
