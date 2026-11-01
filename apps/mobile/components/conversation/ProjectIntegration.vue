<template>
 <section class="th-project-integration" :data-project-integration="event.id" :data-project-integration-state="state"><div class="th-project-integration-icon"><Icon name="cable" :size="19"/></div><div class="th-project-integration-copy"><strong>{{projectIntegrationTitle(event)}}</strong><small :class="state==='error'?'th-project-integration-error':undefined">{{projectIntegrationDescription(event)}} · 本地模拟</small></div><span v-if="state==='pending'" class="th-project-integration-loading" role="status" :aria-label="t('running')"/><component :is="'button'" v-else-if="event.provider==='shopify'&&canClaimProjectIntegration(event)&&onAction" type="button" data-project-integration-claim :disabled="busy" @click="claim">模拟认领</component><component :is="'button'" v-else-if="(state!=='available'||!event.readOnly)&&canOpen" type="button" data-project-integration-view @click="emit('open',$event.currentTarget)">查看</component></section>
</template>
<script setup lang="ts">
import {computed,ref} from 'vue'
import {canClaimProjectIntegration,projectIntegrationDescription,projectIntegrationState,projectIntegrationTitle,type ProjectIntegrationEvent} from '../../../../packages/demo/conversation/project-integration'
import type {WorkCardHandler} from '../../../../packages/demo/conversation/work-card-action'
import {text as t} from '../../../../packages/demo/i18n'
import Icon from '../Icon.uvue'
const props=defineProps<{event:ProjectIntegrationEvent;onAction?:WorkCardHandler;canOpen:boolean}>(),emit=defineEmits<{inspect:[];open:[trigger:EventTarget|null]}>()
const busy=ref(false),state=computed(()=>projectIntegrationState(props.event))
async function claim(){if(!props.onAction||busy.value||!canClaimProjectIntegration(props.event))return;busy.value=true;try{emit('inspect');await props.onAction(props.event.id,{kind:'project-integration',childId:props.event.id,command:{kind:'simulate-claim'}})}finally{busy.value=false}}
</script>
