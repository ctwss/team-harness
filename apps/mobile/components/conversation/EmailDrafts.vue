<template><div :data-step-item-id="event.id"><EmailDraft v-for="draft in event.drafts" :key="draft.id" :event="event" :draft="draft" :on-action="onAction"/></div></template>
<script setup lang="ts">
import type {EmailDraftEvent,EmailDraftHandler} from '../../../../packages/demo/conversation/email-drafts'
import EmailDraft from './EmailDraft.vue'
defineProps<{event:EmailDraftEvent;onAction?:EmailDraftHandler}>()
</script>
