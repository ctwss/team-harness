<template><div v-if="notice" class="th-credit-notice" :data-credit-notice="notice"><Icon name="sparkles" :size="16"/><span>{{t(notice==='campaign'?'creditCampaignMock':'creditWaivedMock')}}</span></div></template>
<script setup lang="ts">
import type {CreditNotice} from '../../../../packages/demo/conversation/credit-notice'
import {text as t} from '../../../../packages/demo/i18n'
import Icon from '../Icon.uvue'
import '../../../../packages/demo/visual/credit-notice.css'
defineProps<{notice?:CreditNotice}>()
</script>
