<template>
 <section v-if="output.state==='loading'" class="th-automation-card th-automation-loading" data-testid="automation-trigger" :data-automation-uid="output.uid" data-automation-state="loading" role="status" :aria-label="t('automationLoading')"><i/><i/><i/><small>{{t('automationMock')}}</small></section>
 <section v-else-if="output.state!=='ready'||!snapshot" class="th-automation-card th-automation-unavailable" data-testid="automation-trigger" :data-automation-uid="output.uid" :data-automation-state="output.state"><Icon name="tasks" :size="18"/><span><strong>{{output.title}}</strong><small>{{t(output.state==='deleted'&&output.owner?'automationDeleted':'automationUnavailable')}}</small><small>{{t('automationMock')}}</small></span></section>
 <section v-else class="th-automation-card" data-testid="automation-trigger" :data-automation-uid="output.uid" :data-automation-state="snapshot.status" :data-automation-view="view">
  <header><div><div class="th-automation-sources"><span v-for="(source,index) in snapshot.sources" :key="source+':'+index" :title="source"><Icon name="tasks" :size="16"/></span></div><strong>{{snapshot.title||output.title}}</strong></div><div class="th-automation-views" role="group" :aria-label="t('automationConfiguration')"><component :is="'button'" type="button" data-automation-text :aria-label="t('automationTextView')" :aria-pressed="view==='text'" @click="view='text'"><Icon name="type" :size="16"/></component><component :is="'button'" type="button" data-automation-code :aria-label="t('automationCodeView')" :aria-pressed="view==='code'" @click="view='code'"><Icon name="fileCode" :size="16"/></component></div></header>
  <div class="th-automation-body"><strong>{{t('automationConfiguration')}}</strong><div v-if="view==='code'"><small>{{t('automationConfiguration')}}</small><pre>{{snapshot.code||'—'}}</pre></div><template v-else><div><small>{{t('automationWhen')}}</small><p v-if="snapshot.conditionState==='loading'" role="status">{{t('automationConditionLoading')}}</p><template v-else-if="snapshot.conditionState==='error'"><p>{{t('automationConditionError')}}</p><component :is="'button'" type="button" data-automation-retry @click="retry=true">{{t('automationRetry')}}</component><p v-if="retry" role="status">{{t('automationRetryUnavailable')}}</p></template><p v-else>{{snapshot.condition||'—'}}</p></div><div><small>{{t('automationThen')}}</small><p>{{snapshot.description||'—'}}</p></div></template></div>
  <footer><span><i :data-status="snapshot.status"/>{{t(snapshot.status==='active'?'automationActive':snapshot.status==='paused'?'automationPaused':'automationExpired')}}</span><component :is="'button'" v-if="output.owner&&canOpen" type="button" data-automation-details @click="emit('open',$event.currentTarget)">{{t('automationDetails')}}</component></footer><small class="th-automation-mock">{{t('automationMock')}}</small>
 </section>
</template>
<script setup lang="ts">
import {computed,ref,watch} from 'vue'
import type {AutomationTriggerOutput} from '../../../../packages/demo/conversation/automation-trigger'
import {text as t} from '../../../../packages/demo/i18n'
import Icon from '../Icon.uvue'
import '../../../../packages/demo/visual/automation-trigger.css'
const props=defineProps<{output:AutomationTriggerOutput;canOpen?:boolean}>(),emit=defineEmits<{open:[trigger:EventTarget|null]}>()
const view=ref<'text'|'code'>('text'),retry=ref(false),snapshot=computed(()=>props.output.snapshot)
watch(()=>props.output.uid,()=>{view.value='text';retry.value=false})
watch(()=>props.output.snapshot?.conditionState,()=>{retry.value=false})
</script>
