<template>
 <section ref="root" tabindex="-1" class="th-client-auth" data-testid="client-authorization" :data-client-auth-id="event.id" :data-client-auth-status="event.status"><header><Icon name="info" :size="18"/><strong>{{t('clientAuthTitle')}}</strong></header><p>{{event.message}}</p><p>{{event.decision?t('clientAuthRecorded'):hint}}</p><component :is="'button'" v-if="active" type="button" data-client-auth-action :disabled="busy" @click="decide">{{t(event.status==='required'?'clientAuthAuthorize':'clientAuthRetry')}}</component><small>{{t('clientAuthMock')}}</small></section>
</template>
<script setup lang="ts">
import {computed,nextTick,ref} from 'vue'
import type {ClientAuthorizationEvent} from '../../../../packages/demo/conversation/client-authorization'
import type {WorkCardHandler} from '../../../../packages/demo/conversation/work-card-action'
import {text as t} from '../../../../packages/demo/i18n'
import Icon from '../Icon.uvue'
const props=defineProps<{event:ClientAuthorizationEvent;actionable:boolean;onAction?:WorkCardHandler}>(),busy=ref(false),root=ref<HTMLElement>()
const active=computed(()=>props.actionable&&!!props.onAction)
const hint=computed(()=>props.event.status==='other-device'?t('clientAuthOther').replace('{source}',props.event.sourceDevice||t('clientAuthUnknownDevice')).replace('{device}',props.event.targetDevice):props.event.status==='required'?t('clientAuthRequired').replace('{device}',props.event.targetDevice):t(props.event.status==='authorized'?'clientAuthAuthorized':'clientAuthUnavailable'))
async function decide(){if(!active.value||busy.value)return;busy.value=true;try{if(await props.onAction!(props.event.id,{kind:'client-auth',childId:props.event.id,command:{kind:'decide',decision:props.event.status==='required'?'authorize':'retry'}})){await nextTick();root.value?.focus({preventScroll:true})}}finally{busy.value=false}}
</script>
