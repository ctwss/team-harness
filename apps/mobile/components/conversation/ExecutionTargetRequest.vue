<template><details ref="root" class="th-target-request" :data-target-request="request.kind" data-reference-hover-anchor :data-hover-title="t('targetRequestDevice')+': '+device" :data-hover-summary="summary"><summary :title="label" data-reference-open><Icon :name="request.folderPath?'folder':'machines'" :size="14"/>{{label}}</summary><div class="th-target-request-panel" data-target-request-detail><div>{{t('targetRequestDevice')}}: {{device}}</div><div v-if="request.deviceName&&request.deviceId">{{t('targetRequestId')}}: {{request.deviceId}}</div><div v-if="request.folderPath">{{t('targetRequestPath')}}: {{request.folderPath}}</div><small>{{t('targetRequestMock')}}</small></div></details></template>
<script setup lang="ts">
import {computed,onBeforeUnmount,onMounted,ref} from 'vue'
import {observeDetailsMenu} from '../../../../packages/demo/browser/details-menu'
import {observeReferenceHover} from '../../../../packages/demo/browser/reference-hover'
import type {ExecutionTargetRequest} from '../../../../packages/demo/conversation/execution-target'
import {text as t} from '../../../../packages/demo/i18n'
import Icon from '../Icon.uvue'
import '../../../../packages/demo/visual/execution-target.css'
import '../../../../packages/demo/visual/reference-hover.css'
const props=defineProps<{request:ExecutionTargetRequest}>(),root=ref<HTMLDetailsElement>()
const label=computed(()=>t(props.request.folderPath?'targetRequestFolder':'targetRequestSwitch')),device=computed(()=>props.request.kind==='device'?props.request.deviceName||props.request.deviceId:t('targetRequestCloud'))
const summary=computed(()=>[props.request.deviceName&&props.request.deviceId?`${t('targetRequestId')}: ${props.request.deviceId}`:'',props.request.folderPath?`${t('targetRequestPath')}: ${props.request.folderPath}`:'',t('targetRequestMock')].filter(Boolean).join('\n'))
let release:(()=>void)|undefined,releaseHover:(()=>void)|undefined
onMounted(()=>{if(root.value){release=observeDetailsMenu(root.value);releaseHover=observeReferenceHover(root.value)}})
onBeforeUnmount(()=>{release?.();releaseHover?.()})
</script>
