<template><section class="th-project-integration-workspace" data-testid="tool-detail" :data-tool-id="event.id"><header><span><Icon name="cable" :size="20"/></span><div><h2>{{event.provider==='shopify'?'Shopify 项目集成':'Stripe 沙盒集成'}}</h2><p>项目设置 · 本地模拟</p></div></header><div class="th-project-integration-detail" data-testid="project-integration-detail" :data-project-integration-state="projectIntegrationState(event)"><h3>{{projectIntegrationTitle(event)}}</h3><p>{{projectIntegrationDescription(event)}}</p><p v-if="event.claimedAt!==undefined">记录时间：{{timelineTimeLabel(event.claimedAt)}}</p><p v-if="event.expiresAt!==undefined">到期时间：{{timelineTimeLabel(event.expiresAt)}}</p><small>本地模拟记录；不会连接商店、支付账户或打开认领链接。</small><component :is="'button'" v-if="canClaimProjectIntegration(event)&&onAction" type="button" data-project-detail-claim :disabled="busy" @click="claim">模拟认领</component></div></section></template>
<script setup lang="ts">
import {ref} from 'vue'
import {canClaimProjectIntegration,projectIntegrationDescription,projectIntegrationState,projectIntegrationTitle,type ProjectIntegrationEvent} from '../../../../packages/demo/conversation/project-integration'
import {timelineTimeLabel} from '../../../../packages/demo/conversation/timeline-time'
import type {WorkCardHandler} from '../../../../packages/demo/conversation/work-card-action'
import Icon from '../Icon.uvue'
const props=defineProps<{event:ProjectIntegrationEvent;onAction?:WorkCardHandler}>(),busy=ref(false)
async function claim(){if(!props.onAction||busy.value||!canClaimProjectIntegration(props.event))return;busy.value=true;try{await props.onAction(props.event.id,{kind:'project-integration',childId:props.event.id,command:{kind:'simulate-claim'}})}finally{busy.value=false}}
</script>
