<template><div v-if="items?.length" class="th-user-task-references" data-testid="user-task-references" :aria-label="t('taskReferencesMock')"><component :is="item.available?'button':'span'" v-for="item in items" :key="item.sessionId" :type="item.available?'button':undefined" :data-task-reference="item.sessionId" :class="['th-user-task-item',item.available?'':'th-user-task-unavailable']" :title="item.title||item.sessionId" @click="item.available&&emit('open',item.sessionId)"><Icon name="activity" :size="16"/><span class="th-user-task-title">{{item.title||item.sessionId}}</span></component><small>{{t('taskReferencesMock')}}</small></div></template>
<script setup lang="ts">
import type {UserTaskReference} from '../../../../packages/demo/conversation/task-references'
import {text as t} from '../../../../packages/demo/i18n'
import Icon from '../Icon.uvue'
defineProps<{items?:UserTaskReference[]}>()
const emit=defineEmits<{open:[id:string]}>()
</script>
