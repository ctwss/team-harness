<template>
 <section class="th-project-dashboard" data-testid="project-dashboard"><header><h2>{{t('dashboardAnalytics')}}</h2><component :is="'label'">{{t('dashboardPeriod')}}<component :is="'select'" :aria-label="t('dashboardPeriod')" :value="period" @change="changePeriod"><component :is="'option'" v-for="item in dashboardPeriods" :key="item.id" :value="item.id">{{t(item.label)}}</component></component></component></header>
  <p class="th-project-dashboard-hint">{{t(published?'dashboardMock':'dashboardUnpublished')}}</p><div class="th-project-dashboard-metrics"><component :is="'button'" v-for="item in dashboardMetrics" :key="item.id" type="button" :aria-pressed="metric===item.id" @click="metric=item.id"><span>{{t(item.label)}}</span><strong>—</strong></component></div><div class="th-project-dashboard-chart" :aria-label="t(metricLabel)">{{t('dashboardNoData')}}</div>
  <div class="th-project-dashboard-tables"><section><h3>{{t('dashboardPages')}}</h3><p>{{t('dashboardNoData')}}</p></section><section><h3>{{t('dashboardReferrers')}}</h3><p>{{t('dashboardNoData')}}</p></section><section><header><h3>{{t('dashboardRegions')}}</h3><div role="group" :aria-label="t('dashboardRegions')"><component :is="'button'" v-for="value in regions" :key="value" type="button" :aria-pressed="region===value" @click="region=value">{{t(value==='list'?'dashboardList':'dashboardMap')}}</component></div></header><p>{{t('dashboardNoData')}}</p></section><section><header><h3>{{t('dashboardDevices')}}</h3><div role="group" :aria-label="t('dashboardDevices')"><component :is="'button'" v-for="item in dashboardDeviceTabs" :key="item.id" type="button" :aria-pressed="device===item.id" @click="device=item.id">{{t(item.label)}}</component></div></header><p>{{t('dashboardNoData')}}</p></section></div>
 </section>
</template>
<script setup lang="ts">
import {computed,ref} from 'vue'
import {dashboardDeviceTabs,dashboardMetrics,dashboardPeriods} from '../../../../packages/demo/artifacts/project-dashboard'
import {text as t} from '../../../../packages/demo/i18n'
defineProps<{published:boolean}>()
const metric=ref<(typeof dashboardMetrics)[number]['id']>('pageviews'),period=ref('month'),region=ref<'list'|'map'>('list'),regions=['list','map'] as const,device=ref<(typeof dashboardDeviceTabs)[number]['id']>('browser')
const metricLabel=computed(()=>dashboardMetrics.find(item=>item.id===metric.value)?.label??'dashboardPageviews')
function changePeriod(event:Event){period.value=(event.target as HTMLSelectElement).value}
</script>
