<template><div v-if="plans.length" class="th-user-plans" data-user-plan-list><component :is="'button'" v-for="file in plans" :key="file.id" type="button" :data-user-plan="file.id" @click="emit('preview',file,$event.currentTarget)"><span class="th-user-plan-icon"><Icon name="listChecks" :size="16"/></span><span class="th-user-plan-copy"><strong>{{file.name}}</strong><small>{{label(file)}}</small></span></component></div></template>
<script setup lang="ts">
import {computed} from 'vue'
import {attachmentReady,type ChatAttachment} from '../../../../packages/demo/attachments'
import {timelineFullTime} from '../../../../packages/demo/conversation/timeline-time'
import {text as t} from '../../../../packages/demo/i18n'
import Icon from '../Icon.uvue'
import '../../../../packages/demo/visual/user-plan-attachment.css'
const props=defineProps<{files:ChatAttachment[];created:number}>(),emit=defineEmits<{preview:[file:ChatAttachment,trigger:EventTarget|null]}>(),plans=computed(()=>props.files.filter(file=>file.userPlan&&attachmentReady(file)))
function label(file:ChatAttachment){const time=file.userPlan?.createdAt??props.created;return time>0?t('userPlanCreated').replace('{time}',timelineFullTime(time)):t('userPlanType')}
</script>
