<template><div v-if="view" class="th-markdown-write" data-testid="markdown-write-card" :data-step-item-id="item.id"><component :is="'button'" type="button" :title="view.path??view.name" @click="open"><Icon name="edit" :size="16"/><span>{{t(view.status)}} <strong>{{view.name}}</strong></span><small>{{t('markdownLines').replace('{count}',String(view.lines))}}</small><Icon name="chevron" :size="14"/></component><small>{{t('markdownMock')}}</small></div></template>
<script setup lang="ts">
import {computed} from 'vue'
import type {WorkTraceItem} from '../../../../packages/demo/model'
import type {WorkTraceState} from '../../../../packages/demo/conversation/work-trace'
import {markdownWriteView} from '../../../../packages/demo/conversation/markdown-write'
import {text as t} from '../../../../packages/demo/i18n'
import Icon from '../Icon.uvue'
const props=defineProps<{item:Extract<WorkTraceItem,{type:'tool'}>;state:WorkTraceState}>(),emit=defineEmits<{open:[id:string,trigger:EventTarget|null]}>()
const view=computed(()=>markdownWriteView(props.item,props.state))
function open(event:Event){emit('open',props.item.id,event.currentTarget)}
</script>
