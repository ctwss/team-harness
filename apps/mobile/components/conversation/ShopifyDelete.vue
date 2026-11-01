<template>
 <section ref="root" tabindex="-1" class="th-store-delete" data-testid="shopify-delete" :data-store-id="event.id" :data-store-status="event.status"><header><Icon name="artifacts" :size="18"/><div><strong>{{event.title}}</strong><small v-if="event.account">{{event.account}}</small></div><component :is="'button'" v-if="variants&&!active" type="button" data-store-toggle :aria-label="t(expanded?'childShowLess':'childShowMore')" :aria-expanded="expanded" @click="expanded=!expanded"><Icon :name="expanded?'down':'chevron'" :size="15"/></component></header>
  <div v-if="variants&&(active||expanded)&&details.length" class="th-store-details"><p v-for="item in details" :key="item.key">{{item.text}}</p><p v-if="active&&more">…</p></div><p v-if="event.status!=='pending'" role="status">{{t(event.status==='accepted'?'storeDeleteAccepted':'storeDeleteRejected')}}</p>
  <div v-if="active" class="th-store-actions"><component :is="'button'" v-if="variants&&more" type="button" data-store-details @click="dialog=true">{{t('storeDeleteDetails')}}</component><span/><component :is="'button'" type="button" data-store-decision="reject" :disabled="busy" @click="decide('reject')">{{t('storeDeleteReject')}}</component><component :is="'button'" type="button" data-store-decision="accept" :disabled="busy" @click="decide('accept')">{{t(labels[event.operation])}}</component></div><small class="th-store-mock">{{t('storeDeleteMock')}}</small></section>
 <Teleport to="body"><div v-if="dialog" class="th-memory-mask" @click.self="dialog=false"><section ref="dialogElement" class="th-store-dialog" role="dialog" aria-modal="true" :aria-label="t('storeDeleteDetails')" tabindex="-1"><h2>{{event.title}}</h2><p>{{t('storeDeleteMock')}}</p><div><p v-for="item in cardEntries(event.details)" :key="item.key">{{item.text}}</p></div><footer><component :is="'button'" type="button" @click="dialog=false">{{t('storeDeleteClose')}}</component><component :is="'button'" type="button" data-store-confirm :disabled="busy" @click="decide('accept')">{{t(labels[event.operation])}}</component></footer></section></div></Teleport>
</template>
<script setup lang="ts">
import {computed,nextTick,onBeforeUnmount,ref,watch} from 'vue'
import {cardEntries} from '../../../../packages/demo/conversation/work-trace'
import type {ShopifyDeleteCommand,ShopifyDeleteEvent} from '../../../../packages/demo/conversation/shopify-delete'
import type {WorkCardHandler} from '../../../../packages/demo/conversation/work-card-action'
import {trapDialog} from '../../../../packages/demo/web-ui'
import {text as t} from '../../../../packages/demo/i18n'
import Icon from '../Icon.uvue'
const props=defineProps<{event:ShopifyDeleteEvent;onAction?:WorkCardHandler}>(),root=ref<HTMLElement>(),dialogElement=ref<HTMLElement>(),expanded=ref(false),dialog=ref(false),busy=ref(false)
const labels={product:'storeDeleteProduct',variants:'storeDeleteVariants',discount:'storeDeleteDiscount',other:'storeDeleteOther'} as const
const active=computed(()=>props.event.status==='pending'&&!props.event.readOnly&&!!props.onAction),variants=computed(()=>props.event.operation==='variants'),more=computed(()=>props.event.details.length>3),details=computed(()=>cardEntries(active.value?props.event.details.slice(0,3):props.event.details))
let release:(()=>void)|undefined
watch(dialog,async value=>{release?.();release=undefined;if(value){await nextTick();if(dialog.value&&dialogElement.value){release=trapDialog(dialogElement.value,()=>{dialog.value=false});dialogElement.value.querySelector<HTMLElement>('button:not(:disabled)')?.focus({preventScroll:true})}}})
onBeforeUnmount(()=>release?.())
async function decide(decision:ShopifyDeleteCommand['decision']){if(!active.value||busy.value)return;busy.value=true;try{if(await props.onAction!(props.event.id,{kind:'shopify-delete',childId:props.event.id,command:{kind:'decide',decision}})){dialog.value=false;expanded.value=false;await nextTick();root.value?.focus({preventScroll:true})}}finally{busy.value=false}}
</script>
