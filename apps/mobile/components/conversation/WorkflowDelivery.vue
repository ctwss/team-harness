<template>
 <JobCard v-if="job" :item="job" :delivery-id="id" :can-open="canOpen" @open="(trigger:EventTarget|null)=>emit('open',trigger)"/>
 <component v-else :is="canOpen?'button':'div'" :type="canOpen?'button':undefined" class="th-workflow-delivery" data-testid="workflow-delivery" :data-workflow-id="id" @click="canOpen&&emit('open',$event.currentTarget)"><Icon :name="kind==='process'?'terminal':'subagents'" :size="16"/><span>{{brief}}</span></component>
</template>
<script setup lang="ts">
import type {JobTraceItem} from '../../../../packages/demo/model'
import type {WorkflowDeliveryEvent} from '../../../../packages/demo/conversation/workflow'
import Icon from '../Icon.uvue'
import JobCard from './JobCard.vue'
defineProps<{id:string;brief:string;kind:WorkflowDeliveryEvent['kind'];job?:JobTraceItem;canOpen?:boolean}>()
const emit=defineEmits<{open:[trigger:EventTarget|null]}>()
</script>
