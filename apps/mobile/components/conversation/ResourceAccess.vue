<template><section v-if="event.resourceType==='data_api'&&event.resources.length" class="th-resource-access th-resource-access-api" data-testid="resource-access" :data-step-item-id="event.id" :data-resource-type="event.resourceType"><header><Icon name="cable" :size="18"/><strong>{{event.brief}}</strong><small v-if="event.quota==='exhausted'">{{t('resourceAccessQuota')}}</small></header><ul><li v-for="resource in event.resources" :key="resource.id"><small v-if="resource.provider">{{resource.provider}}</small><span>{{resource.title}}</span></li></ul></section><details v-else-if="event.resourceType!=='data_api'" class="th-resource-access" data-testid="resource-access" :data-step-item-id="event.id" :data-resource-type="event.resourceType" ref="details"><summary :aria-label="t(resourceAccessTitle[event.resourceType])+' · '+event.brief"><Icon name="bookOpen" :size="18"/><span>{{event.brief}} ({{event.resources.length}})</span><Icon name="down" :size="14"/></summary><ul v-if="event.resources.length"><li v-for="resource in event.resources" :key="resource.id">{{resource.title}}</li></ul><p v-else>{{t('resourceAccessEmpty')}}</p></details></template>
<script setup lang="ts">
import {onBeforeUnmount,onMounted,ref} from 'vue'
import type {ResourceAccessEvent} from '../../../../packages/demo/conversation/resource-access'
import {resourceAccessTitle} from '../../../../packages/demo/conversation/resource-access'
import {bindDetailsToggle} from '../../../../packages/demo/browser/details-toggle'
import {text as t} from '../../../../packages/demo/i18n'
import Icon from '../Icon.uvue'
defineProps<{event:ResourceAccessEvent}>()
const emit=defineEmits<{inspect:[]}>(),details=ref<HTMLDetailsElement>()
let releaseDetails:(()=>void)|undefined
onMounted(()=>{if(details.value)releaseDetails=bindDetailsToggle(details.value,open=>{if(open)emit('inspect')})})
onBeforeUnmount(()=>releaseDetails?.())
</script>
