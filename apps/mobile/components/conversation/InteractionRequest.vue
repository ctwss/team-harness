<template>
 <section ref="root" tabindex="-1" :class="['th-interaction','th-interaction-'+event.kind]" data-testid="interaction-request" :data-interaction-id="event.id" :data-interaction-kind="event.kind">
  <div class="th-interaction-heading"><Icon :name="event.kind==='browser-takeover'||event.kind==='browser-confirm'?'browser':'artifacts'" :size="18"/><strong>{{t(event.kind==='public-deploy'?'interactionDeploy':event.kind==='hosting'?'interactionHosting':event.kind==='browser-takeover'?'interactionBrowserTake':'interactionBrowserConfirm')}}</strong></div>
  <p v-if="event.subject">{{event.subject}}</p><p v-if="event.kind==='hosting'">{{t('interactionHostingHint')}}</p>
  <div v-if="event.kind==='public-deploy'&&event.decision" class="th-interaction-actions" role="status"><component :is="'button'" type="button" class="th-interaction-result" disabled>{{event.decision==='deny'?t('interactionDenied'):allowLabel(event.decision)}}</component></div><div v-else-if="event.kind==='public-deploy'&&owner" class="th-interaction-actions"><component :is="'button'" type="button" data-interaction="deny" :disabled="busy" @click="decide('deny')">{{t('interactionDeny')}}</component><component :is="'button'" type="button" :data-interaction="allowChoices[0]" data-primary-allow :disabled="busy" @click="decide(allowChoices[0])">{{allowLabel(allowChoices[0])}}</component><details ref="menu" class="th-interaction-menu"><summary data-interaction="more" :aria-label="t('interactionAllowMore')"><Icon name="down" :size="15"/></summary><div role="menu"><component :is="'button'" type="button" role="menuitem" :data-interaction="allowChoices[1]" :disabled="busy" @click="allowOther">{{allowLabel(allowChoices[1])}}</component></div></details></div>
  <div v-if="event.kind==='hosting'&&active" class="th-interaction-actions"><component :is="'button'" type="button" data-interaction="skip" :disabled="busy" @click="decide('skip')">{{t('interactionSkip')}}</component><component :is="'button'" v-if="event.owner" type="button" data-interaction="switch" :disabled="busy" @click="dialog=true">{{t('interactionSwitch')}}</component></div>
  <div v-if="event.kind==='browser-takeover'&&owner" class="th-interaction-actions"><component :is="'button'" type="button" data-interaction="later" :disabled="busy" @click="decide('later')">{{t('interactionBrowserLater')}}</component><component :is="'button'" type="button" data-interaction="take" :disabled="busy" @click="decide('take')">{{t('interactionTake')}}</component></div>
  <div v-if="event.kind==='browser-confirm'&&owner" class="th-interaction-actions"><component :is="'button'" type="button" data-interaction="confirm" :disabled="busy" @click="decide('confirm')">{{t('interactionConfirm')}}</component></div>
  <small>{{t('interactionMock')}}</small>
 </section>
 <Teleport to="body"><div v-if="dialog" class="th-memory-mask" @click.self="dialog=false"><section ref="dialogElement" class="th-interaction-dialog" role="dialog" aria-modal="true" :aria-label="t('interactionHostingConfirm')" tabindex="-1"><h2>{{t('interactionHostingConfirm')}}</h2><p>{{t('interactionHostingHint')}}</p><p>{{t(event.published?'interactionHostingPublished':'interactionHostingFuture')}}</p><div><component :is="'button'" type="button" @click="dialog=false">{{t('interactionCancel')}}</component><component :is="'button'" type="button" data-interaction-confirm-switch :disabled="busy" @click="decide('switch')">{{t('interactionConfirm')}}</component></div></section></div></Teleport>
</template>
<script setup lang="ts">
import {computed,nextTick,onBeforeUnmount,ref,watch} from 'vue'
import {observeDetailsMenu} from '../../../../packages/demo/browser/details-menu'
import {deployAllowChoices,type InteractionDecision,type InteractionRequestEvent} from '../../../../packages/demo/conversation/interaction-request'
import type {WorkCardHandler} from '../../../../packages/demo/conversation/work-card-action'
import {trapDialog} from '../../../../packages/demo/web-ui'
import {text as t} from '../../../../packages/demo/i18n'
import Icon from '../Icon.uvue'
const props=defineProps<{event:InteractionRequestEvent;onAction?:WorkCardHandler}>()
const dialog=ref(false),busy=ref(false),menu=ref<HTMLDetailsElement>(),root=ref<HTMLElement>(),dialogElement=ref<HTMLElement>()
const active=computed(()=>!!props.onAction&&!props.event.decision&&!props.event.readOnly),owner=computed(()=>active.value&&props.event.owner)
const allowChoices=computed(()=>deployAllowChoices(props.event))
function allowLabel(decision:InteractionDecision){return t(decision==='allow-all'?'interactionAllowAll':'interactionAllowTask')}
watch(menu,(node,_previous,onCleanup)=>{if(node)onCleanup(observeDetailsMenu(node))},{flush:'post'})
let release:(()=>void)|undefined
watch(dialog,async value=>{release?.();release=undefined;if(value){await nextTick();if(dialog.value&&dialogElement.value){release=trapDialog(dialogElement.value,()=>{dialog.value=false});dialogElement.value.querySelector<HTMLElement>('button:not(:disabled)')?.focus({preventScroll:true})}}})
onBeforeUnmount(()=>release?.())
function allowOther(){if(menu.value)menu.value.open=false;void decide(allowChoices.value[1])}
async function decide(decision:InteractionDecision){if(!active.value||busy.value)return;busy.value=true;try{if(await props.onAction!(props.event.id,{kind:'interaction',childId:props.event.id,command:{kind:'decide',decision}})){dialog.value=false;await nextTick();const target=props.event.kind==='public-deploy'?root.value:document.querySelector<HTMLElement>('[data-primary-editor=true]');target?.focus({preventScroll:true})}}finally{busy.value=false}}
</script>
