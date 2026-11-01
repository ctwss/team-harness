<template>
 <component :is="canOpen?'button':'div'" :type="canOpen?'button':undefined" class="th-workflow-delivery" data-testid="workflow-delivery" :data-workflow-id="id" :aria-label="canOpen?t('workflowOpen')+' · '+brief:undefined" @click="canOpen&&emit('open',$event.currentTarget)"><Icon name="team" :size="16"/><span>{{brief}}</span><small v-if="status">{{t(jobStatusWord(status))}}</small><small>{{t('memoryLocal')}}</small></component>
</template>
<script setup lang="ts">
import {jobStatusWord} from '../../../../packages/demo/conversation/content-stream'
import type {JobStatus} from '../../../../packages/demo/model'
import {text as t} from '../../../../packages/demo/i18n'
import Icon from '../Icon.uvue'
defineProps<{id:string;brief:string;status?:JobStatus;canOpen?:boolean}>()
const emit=defineEmits<{open:[trigger:EventTarget|null]}>()
</script>
