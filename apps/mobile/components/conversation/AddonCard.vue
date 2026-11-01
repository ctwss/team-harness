<template><section v-if="item.output?.kind==='addon'&&!item.output.hidden" class="th-addon-card" :data-addon-id="item.id" :data-addon-state="cardState"><div><Icon name="cable" :size="20"/><span><strong>{{item.output.title}}</strong><small>{{cardState==='stopped'?t('addonStopped'):cardState==='loading'?t('addonLoading'):cardState==='failed'?item.output.error??t('addonFailed'):t('addonReady')}}</small></span><component :is="'button'" v-if="canOpenAddon(item)&&canOpen" type="button" data-addon-open @click="emit('open',$event.currentTarget)">{{t('addonOpen')}}</component></div><small>{{t('addonMock')}}</small></section></template>
<script setup lang="ts">
import {computed} from 'vue'
import type {WorkTraceItem} from '../../../../packages/demo/model'
import {addonCardState,canOpenAddon} from '../../../../packages/demo/conversation/addon-card'
import type {WorkTraceState} from '../../../../packages/demo/conversation/work-trace'
import {text as t} from '../../../../packages/demo/i18n'
import Icon from '../Icon.uvue'
const props=defineProps<{item:Extract<WorkTraceItem,{type:'tool'}>;state:WorkTraceState;canOpen:boolean}>()
const cardState=computed(()=>addonCardState(props.item.status,props.item.output?.kind==='addon'?props.item.output.error:undefined,props.state))
const emit=defineEmits<{open:[trigger:EventTarget|null]}>()
</script>
