<template><section v-if="output" class="th-integration-card" data-testid="integration-read" :data-step-item-id="item.id" :data-provider="output.provider" :data-status="item.status"><component :is="'button'" type="button" class="th-integration-heading" :disabled="!available" :aria-expanded="available?open:undefined" @click="toggle"><Icon name="browser" :size="16"/><strong>{{integrationTitle(output)}}</strong><span>{{status}}</span><Icon v-if="available" :name="open?'down':'chevron'" :size="15"/></component><small class="th-integration-mock">{{t('integrationMock')}}</small><ul v-if="available&&open" class="th-integration-results"><li v-for="result in output.results" :key="result.id"><component :is="'button'" type="button" :data-integration-result="result.id" @click="select(result.id,$event)"><strong>{{integrationResultTitle(result)}}</strong><small v-if="integrationResultSubtitle(result)">{{integrationResultSubtitle(result)}}</small></component></li></ul></section></template>
<script setup lang="ts">
import {computed,ref} from 'vue'
import type {WorkTraceItem} from '../../../../packages/demo/model'
import {integrationResultId,integrationResultSubtitle,integrationResultTitle,integrationTitle} from '../../../../packages/demo/conversation/integration-read'
import {text as t} from '../../../../packages/demo/i18n'
import Icon from '../Icon.uvue'
const props=defineProps<{item:Extract<WorkTraceItem,{type:'tool'}>}>()
const emit=defineEmits<{inspect:[];open:[id:string,trigger:EventTarget|null]}>()
const open=ref(false)
const output=computed(()=>props.item.output?.kind==='integration'?props.item.output:undefined)
const available=computed(()=>!!output.value&&props.item.status==='succeeded'&&!output.value.error&&output.value.results.length>0)
const status=computed(()=>props.item.status==='running'?t('integrationRunning'):props.item.status==='failed'||output.value?.error?(output.value?.error||t('integrationFailed')):t('integrationResults').replace('{count}',String(output.value?.results.length??0)))
function toggle(){emit('inspect');open.value=!open.value}
function select(id:string,event:Event){emit('inspect');emit('open',integrationResultId(props.item.id,id),event.currentTarget)}
</script>
