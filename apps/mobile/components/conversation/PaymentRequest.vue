<template>
 <section ref="root" tabindex="-1" :class="['th-payment-request',!event.details&&'th-payment-compact']" data-testid="payment-request" :data-payment-id="event.id" :data-payment-status="event.status">
  <header v-if="!event.details"><Icon name="artifacts" :size="20"/><strong>{{t('paymentRequest')}} · {{event.merchant}}</strong><component :is="'button'" v-if="active" type="button" data-payment-decision="approve" :disabled="busy" @click="decide('approve')">{{t('paymentAuthorize')}}</component></header>
  <template v-else><div class="th-payment-order"><h3>{{t('paymentMerchant').replace('{merchant}',event.merchant)}}</h3><p v-if="first">{{first.quantity!==1?first.quantity+' × ':''}}{{first.name}}{{remaining>0?' · '+t('paymentMore').replace('{count}',String(remaining)):''}}</p></div><div class="th-payment-details"><div><span>{{t('paymentTotal')}}</span><strong>{{paymentAmount(event.details)}}</strong></div><div><Icon name="artifacts" :size="20"/><span>{{t('paymentMethod')}} · {{event.details.paymentMethod||t('paymentNoDetails')}}</span></div></div></template>
  <small>{{t('paymentMock')}}</small><footer v-if="event.status==='pending'&&event.details&&active"><component :is="'button'" type="button" data-payment-decision="deny" :disabled="busy" @click="decide('deny')">{{t('paymentDeny')}}</component><component :is="'button'" type="button" data-payment-decision="approve" :disabled="busy" @click="decide('approve')">{{t('paymentApprove')}}</component></footer><footer v-else-if="event.status!=='pending'" role="status"><Icon :name="event.status==='approved'?'check':'info'" :size="16"/>{{t(state[event.status])}}</footer>
 </section>
</template>
<script setup lang="ts">
import {computed,nextTick,ref} from 'vue'
import {paymentAmount,type PaymentRequestEvent} from '../../../../packages/demo/conversation/payment-request'
import type {WorkCardHandler} from '../../../../packages/demo/conversation/work-card-action'
import {text as t} from '../../../../packages/demo/i18n'
import Icon from '../Icon.uvue'
const props=defineProps<{event:PaymentRequestEvent;onAction?:WorkCardHandler}>()
const root=ref<HTMLElement>(),busy=ref(false),active=computed(()=>props.event.status==='pending'&&!props.event.readOnly&&!!props.onAction),first=computed(()=>props.event.details?.items[0]),remaining=computed(()=>Math.max(0,(props.event.details?.items.length??0)-1))
const state={approved:'paymentApproved',denied:'paymentDenied',expired:'paymentExpired',cancelled:'paymentCancelled'} as const
async function decide(decision:'approve'|'deny'){if(!active.value||busy.value)return;busy.value=true;try{if(await props.onAction!(props.event.id,{kind:'payment',childId:props.event.id,command:{kind:'decide',decision}})){await nextTick();root.value?.focus({preventScroll:true})}}finally{busy.value=false}}
</script>
