<template><section class="th-browser-suggestion" :data-browser-suggestion-id="event.id" :data-browser-suggestion-status="event.status"><div><Icon name="browser" :size="20"/><span><strong>{{event.connectorName}}</strong><p>{{t(event.status==='ready'?'browserSuggestionReady':'browserSuggestionPrompt')}}</p><details v-if="event.domains.length"><summary>{{t('browserSuggestionDomains')}}</summary><ul><li v-for="domain in event.domains" :key="domain">{{domain}}</li></ul></details></span></div><footer v-if="active"><component :is="'button'" v-if="event.status==='not-installed'" type="button" data-browser-suggestion-info @click="dialog=true">{{t('browserSuggestionConnect')}}</component><component :is="'button'" v-else type="button" data-browser-suggestion-continue @click="decide(event.status==='ready'?'continue':'enable')">{{t(event.status==='ready'?'browserSuggestionContinue':'browserSuggestionEnable')}}</component></footer><small>{{t('browserSuggestionMock')}}</small></section>
 <Teleport to="body"><div v-if="dialog" class="th-memory-mask" @click.self="dialog=false"><section ref="dialogElement" class="th-browser-suggestion-dialog" role="dialog" aria-modal="true" :aria-label="event.connectorName" tabindex="-1"><h2>{{event.connectorName}}</h2><p>{{t('browserSuggestionUnavailable')}}</p><component :is="'button'" type="button" data-browser-suggestion-close @click="dialog=false">{{t('close')}}</component></section></div></Teleport></template>
<script setup lang="ts">
import {computed,nextTick,onBeforeUnmount,ref,watch} from 'vue'
import {trapDialog} from '../../../../packages/demo/web-ui'
import type {BrowserSuggestionCommand,BrowserSuggestionEvent} from '../../../../packages/demo/conversation/browser-suggestion'
import type {WorkCardHandler} from '../../../../packages/demo/conversation/work-card-action'
import {text as t} from '../../../../packages/demo/i18n'
import Icon from '../Icon.uvue'
const props=defineProps<{event:BrowserSuggestionEvent;onAction?:WorkCardHandler}>(),busy=ref(false),dialog=ref(false),dialogElement=ref<HTMLElement>()
const active=computed(()=>props.event.owner&&!props.event.readOnly&&!!props.onAction&&!busy.value)
let release:(()=>void)|undefined
watch(dialog,async value=>{release?.();release=undefined;if(value){await nextTick();if(dialog.value&&dialogElement.value){release=trapDialog(dialogElement.value,()=>{dialog.value=false});dialogElement.value.querySelector<HTMLElement>('button')?.focus({preventScroll:true})}}})
onBeforeUnmount(()=>release?.())
async function decide(decision:BrowserSuggestionCommand['decision']){if(!active.value||!props.onAction)return;busy.value=true;try{if(await props.onAction(props.event.id,{kind:'browser-suggestion',childId:props.event.id,command:{kind:'decide',decision}})){await nextTick();document.querySelector<HTMLElement>('[data-primary-editor=true]')?.focus({preventScroll:true})}}finally{busy.value=false}}
</script>
