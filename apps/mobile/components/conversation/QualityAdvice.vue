<template><section class="th-quality-advice" :data-quality-id="event.id" :data-quality-source="event.source"><div><Icon v-if="!webdev" name="sparkles" :size="24"/><span><strong>{{t(webdev?'qualityWebTitle':terminal?'qualityTerminalTitle':'qualityTitle')}}</strong><p>{{t(webdev?'qualityWebDescription':terminal?'qualityTerminalDescription':'qualityDescription')}}</p></span><span v-if="webdev" class="th-quality-web-illustration" aria-hidden="true"><Icon name="sparkles" :size="32"/></span></div><footer v-if="active"><component :is="'button'" type="button" data-quality-decline :disabled="busy" @click="decide('decline')">{{t(webdev?'qualityWebLite':'qualityContinue')}}</component><component :is="'button'" type="button" data-quality-accept :disabled="busy||blocked" :title="blocked?t('qualityWebBlocked'):undefined" @click="event.entitled?decide('accept'):dialog=true">{{t(webdev?'qualityWebMax':event.entitled?'qualitySwitch':'qualityUpgrade')}}</component></footer><small>{{t('qualityMock')}}</small></section>
 <Teleport to="body"><div v-if="dialog" class="th-memory-mask" @click.self="dialog=false"><section ref="dialogElement" class="th-quality-dialog" role="dialog" aria-modal="true" :aria-label="t('qualityUpgrade')" tabindex="-1"><h2>{{t('qualityUpgrade')}}</h2><p>{{t('qualityUpgradeMock')}}</p><component :is="'button'" type="button" data-quality-close @click="dialog=false">{{t('close')}}</component></section></div></Teleport></template>
<script setup lang="ts">
import {computed,nextTick,onBeforeUnmount,ref,watch} from 'vue'
import {trapDialog} from '../../../../packages/demo/web-ui'
import {qualityUpgradeBlocked,type QualityAdviceCommand,type QualityAdviceEvent} from '../../../../packages/demo/conversation/quality-advice'
import type {WorkCardHandler} from '../../../../packages/demo/conversation/work-card-action'
import {text as t} from '../../../../packages/demo/i18n'
import Icon from '../Icon.uvue'
const props=defineProps<{event:QualityAdviceEvent;onAction?:WorkCardHandler}>(),busy=ref(false),dialog=ref(false),dialogElement=ref<HTMLElement>()
const terminal=computed(()=>props.event.source==='desktop-terminal'||props.event.source==='computer-use'),webdev=computed(()=>props.event.source==='webdev'),active=computed(()=>props.event.owner&&!!props.onAction&&!props.event.readOnly),blocked=computed(()=>qualityUpgradeBlocked(props.event))
let release:(()=>void)|undefined
watch(dialog,async value=>{release?.();release=undefined;if(value){await nextTick();if(dialog.value&&dialogElement.value){release=trapDialog(dialogElement.value,()=>{dialog.value=false});dialogElement.value.querySelector<HTMLElement>('button')?.focus({preventScroll:true})}}})
onBeforeUnmount(()=>release?.())
async function decide(decision:QualityAdviceCommand['decision']){if(!active.value||!props.onAction||busy.value)return;busy.value=true;try{if(await props.onAction(props.event.id,{kind:'quality-advice',childId:props.event.id,command:{kind:'decide',decision}})){await nextTick();document.querySelector<HTMLElement>('[data-primary-editor=true]')?.focus({preventScroll:true})}}finally{busy.value=false}}
</script>
