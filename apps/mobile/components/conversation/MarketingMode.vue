<template><section class="th-quality-advice" :data-marketing-mode="event.id"><div><Icon name="sparkles" :size="24"/><span><strong>{{t('marketingModeTitle')}}</strong><p>{{t('marketingModeDescription')}}</p></span></div><footer><component :is="'button'" type="button" data-marketing-speed :disabled="!active||busy" @click="decide('speed')">{{t('marketingModeSpeed')}}<small v-if="remaining>0" data-marketing-countdown> {{remaining}}s</small></component><component :is="'button'" type="button" data-marketing-max :disabled="!active||busy" @click="chooseMax">{{t(event.entitled?'marketingModeMax':'qualityUpgrade')}}</component></footer><small>{{t('marketingModeMock')}}</small></section><Teleport to="body"><div v-if="dialog" class="th-memory-mask" @click.self="dialog=false"><section ref="dialogElement" class="th-quality-dialog" role="dialog" aria-modal="true" :aria-label="t('qualityUpgrade')" tabindex="-1"><h2>{{t('qualityUpgrade')}}</h2><p>{{t('qualityUpgradeMock')}}</p><component :is="'button'" type="button" data-marketing-upgrade-close @click="dialog=false">{{t('close')}}</component></section></div></Teleport></template>
<script setup lang="ts">
import {computed,nextTick,onBeforeUnmount,ref,watch} from 'vue'
import {marketingCountdown} from '../../../../packages/demo/browser/marketing-countdown'
import {trapDialog} from '../../../../packages/demo/web-ui'
import type {MarketingModeEvent} from '../../../../packages/demo/conversation/marketing-mode'
import type {WorkCardHandler} from '../../../../packages/demo/conversation/work-card-action'
import {text as t} from '../../../../packages/demo/i18n'
import Icon from '../Icon.uvue'
const props=defineProps<{event:MarketingModeEvent;onAction?:WorkCardHandler}>(),remaining=ref(0),busy=ref(false),dialog=ref(false),dialogElement=ref<HTMLElement>()
const active=computed(()=>props.event.owner&&!props.event.readOnly&&!!props.onAction)
let stop:(()=>void)|undefined,release:(()=>void)|undefined
watch(()=>[props.event.id,props.event.createdAt,props.event.countdownEnded,active.value] as const,([,createdAt,ended,enabled],_,cleanup)=>{stop?.();if(enabled&&!ended){stop=marketingCountdown(createdAt,value=>remaining.value=value,()=>void decide('speed'),endCountdown);cleanup(()=>stop?.())}},{immediate:true})
watch(dialog,async value=>{release?.();release=undefined;if(value){await nextTick();if(dialog.value&&dialogElement.value){release=trapDialog(dialogElement.value,()=>{dialog.value=false});dialogElement.value.querySelector<HTMLElement>('button')?.focus({preventScroll:true})}}})
onBeforeUnmount(()=>{stop?.();release?.()})
async function decide(mode:'speed'|'max'){if(!active.value||busy.value||!props.onAction)return;stop?.();remaining.value=0;busy.value=true;try{await props.onAction(props.event.id,{kind:'marketing-mode',childId:props.event.id,command:{kind:'decide',mode}})}catch{/* A newer event can invalidate this local choice. */}finally{busy.value=false}}
function endCountdown(){stop?.();remaining.value=0;if(active.value&&!props.event.countdownEnded&&props.onAction)void props.onAction(props.event.id,{kind:'marketing-mode',childId:props.event.id,command:{kind:'end-countdown'}}).catch(()=>{/* A newer event can invalidate this local choice. */})}
function chooseMax(){if(props.event.entitled)void decide('max');else{endCountdown();dialog.value=true}}
</script>
