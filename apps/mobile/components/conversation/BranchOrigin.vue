<template><div class="th-branch-origin" :data-testid="eventId?'fork-event':undefined" :data-fork-id="eventId"><span>{{t('branchContinuedFrom')}}</span><component :is="'button'" v-if="available" type="button" :title="title" :aria-label="ariaLabel" @click="emit('open')">{{title}}</component><span v-else class="th-branch-unavailable" :title="title+' · '+t('branchSourceMissing')">{{title}} · {{t('branchSourceMissing')}}</span></div></template>
<script setup lang="ts">
import {text as t} from '../../../../packages/demo/i18n'
defineProps<{title:string;available:boolean;ariaLabel?:string;eventId?:string}>()
const emit=defineEmits<{open:[]}>()
</script>
