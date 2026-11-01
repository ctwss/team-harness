<template>
 <section ref="root" tabindex="-1" class="th-service-notice" data-testid="service-notice" :data-service-id="event.id" :data-service-kind="event.kind">
  <div class="th-service-heading"><Icon :name="event.kind==='connector-expired'?'cable':'info'" :size="18"/><span>{{event.kind==='connector-expired'?t(event.connector.installed?'serviceConnectorExpired':'serviceConnectorMissing').replace('{name}',event.connector.name):t(event.kind==='credit-confirm'?'serviceCredit':'serviceOverrun').replace('{count}',String(event.totalCredit))}}</span></div>
  <p v-if="summary" class="th-service-breakdown">{{fields.filter(([label,value])=>label==='serviceDomains'||label==='serviceMonths'||value>0).map(([label,value])=>t(label).replace('{count}',String(value))).join(' · ')}}</p>
  <p v-if="event.decision" role="status">{{t('serviceResolved')}}</p>
  <div v-if="active" class="th-service-actions"><component :is="'button'" v-if="event.kind==='connector-expired'" type="button" data-service-action="reauth" :disabled="busy" @click="decide('reauth')">{{t('serviceAuthenticate')}}</component><template v-else-if="event.kind==='credit-overrun'"><component :is="'button'" type="button" data-service-action="alternative" :disabled="busy" @click="decide('alternative')">{{t('serviceAlternative')}}</component><component :is="'button'" type="button" data-service-action="continue" :disabled="busy" @click="decide('continue')">{{t('serviceContinue')}}</component></template><template v-else><component :is="'button'" type="button" data-service-action="reject" :disabled="busy" @click="decide('reject')">{{t('serviceCancel')}}</component><component :is="'button'" type="button" data-service-action="continue" :disabled="busy" @click="decide('continue')">{{t('serviceContinue')}}</component><details ref="menu" class="th-service-menu"><summary data-service-more :aria-label="t('serviceMore')"><Icon name="down" :size="15"/></summary><div role="menu"><component :is="'button'" type="button" role="menuitem" data-service-action="always" :disabled="busy" @click="chooseAlways">{{t('serviceAlways')}}</component></div></details></template></div>
  <small class="th-service-mock">{{t('serviceMock')}}</small>
 </section>
</template>
<script setup lang="ts">
import {computed,nextTick,ref,watch} from 'vue'
import {creditBreakdownSummary,type ServiceNoticeCommand,type ServiceNoticeEvent} from '../../../../packages/demo/conversation/service-notice'
import {observeDetailsMenu} from '../../../../packages/demo/browser/details-menu'
import type {WorkCardHandler} from '../../../../packages/demo/conversation/work-card-action'
import {text as t} from '../../../../packages/demo/i18n'
import Icon from '../Icon.uvue'
const props=defineProps<{event:ServiceNoticeEvent;actionable:boolean;onAction?:WorkCardHandler}>()
const root=ref<HTMLElement>(),menu=ref<HTMLDetailsElement>(),busy=ref(false),active=computed(()=>props.actionable&&!!props.onAction)
const summary=computed(()=>props.event.kind==='credit-confirm'?creditBreakdownSummary(props.event.breakdown):undefined)
const fields=computed(()=>summary.value?([['serviceDomains',summary.value.domains],['serviceMonths',summary.value.months],['serviceKeywords',summary.value.keywords],['serviceReferrals',summary.value.referrals],['servicePages',summary.value.pages],['serviceRegions',summary.value.regions]] as const):[])
watch(menu,(node,_previous,onCleanup)=>{if(node)onCleanup(observeDetailsMenu(node))},{flush:'post'})
function chooseAlways(){if(menu.value)menu.value.open=false;void decide('always')}
async function decide(decision:ServiceNoticeCommand['decision']){if(!active.value||busy.value)return;busy.value=true;try{if(await props.onAction!(props.event.id,{kind:'service-notice',childId:props.event.id,command:{kind:'decide',decision}})){await nextTick();const target=props.event.kind==='credit-confirm'?root.value:document.querySelector<HTMLElement>('[data-primary-editor=true]');target?.focus({preventScroll:true})}}finally{busy.value=false}}
</script>
