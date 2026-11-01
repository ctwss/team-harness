<template>
 <p v-if="event.type==='collaboration-invite'" class="th-session-invite" :data-session-id="event.id">{{invitationText(event)}}</p>
 <p v-else-if="event.type==='addon-notice'" class="th-addon-notice" :data-session-id="event.id"><strong>{{event.addonName}}</strong> {{event.message}}</p>
 <section v-else ref="root" tabindex="-1" class="th-session-control" :data-session-id="event.id" :data-session-type="event.type"><Icon :name="event.type==='mcp-authorization'?'cable':'tasks'" :size="20"/><div class="th-session-copy"><template v-if="event.type==='mcp-authorization'"><strong>{{event.connectorName}}</strong><small>{{t(event.status==='completed'?'sessionAuthComplete':event.status==='failed'?'sessionAuthFailed':event.simulated?'sessionAuthSimulated':'sessionAuthRequired')}}</small></template><template v-else><strong>{{t('sessionScheduleHint')}}</strong><small v-if="event.status==='selected'">{{t(event.mode==='auto'?'sessionModeAuto':'sessionModeConfirm')}}</small></template><small>{{t('sessionControlMock')}}</small></div>
  <component :is="'button'" v-if="event.type==='mcp-authorization'&&event.status==='required'&&!event.simulated&&active" type="button" data-session-login :disabled="busy" @click="decide({kind:'mcp-login'})">{{t('sessionLoginMock')}}</component>
  <div v-if="event.type==='schedule-mode-notice'&&event.status==='pending'&&active" class="th-video-actions"><component :is="'button'" type="button" data-session-auto :disabled="busy" @click="decide({kind:'schedule-mode',mode:'auto'})">{{t('sessionModeAuto')}}</component><details ref="menu"><summary data-session-more :aria-label="t('sessionModeMore')"><Icon name="down" :size="15"/></summary><div role="menu"><component :is="'button'" type="button" role="menuitem" data-session-confirm :disabled="busy" @click="decide({kind:'schedule-mode',mode:'confirm'})">{{t('sessionModeConfirm')}}</component></div></details></div>
 </section>
</template>
<script setup lang="ts">
import {computed,nextTick,ref,watch} from 'vue'
import {observeDetailsMenu} from '../../../../packages/demo/browser/details-menu'
import {invitationText,type SessionEvent,type SessionEventCommand} from '../../../../packages/demo/conversation/session-events'
import type {WorkCardHandler} from '../../../../packages/demo/conversation/work-card-action'
import {text as t} from '../../../../packages/demo/i18n'
import Icon from '../Icon.uvue'
const props=defineProps<{event:SessionEvent;onAction?:WorkCardHandler}>(),busy=ref(false),menu=ref<HTMLDetailsElement>(),root=ref<HTMLElement>()
const active=computed(()=>!!props.onAction&&('owner' in props.event)&&props.event.owner&&!props.event.readOnly)
watch(menu,(node,_previous,onCleanup)=>{if(node)onCleanup(observeDetailsMenu(node))},{flush:'post'})
async function decide(command:SessionEventCommand){if(!active.value||!props.onAction||busy.value)return;busy.value=true;try{if(await props.onAction(props.event.id,{kind:'session-event',childId:props.event.id,command})){await nextTick();root.value?.focus({preventScroll:true})}}finally{busy.value=false}}
</script>
