<template><div :data-step-item-id="event.id"><CalendarCard v-for="card in event.cards" :key="card.id" :event="event" :card="card" :on-action="onAction"/></div></template>
<script setup lang="ts">
import type {CalendarCardEvent} from '../../../../packages/demo/conversation/calendar-cards'
import type {WorkCardHandler} from '../../../../packages/demo/conversation/work-card-action'
import CalendarCard from './CalendarCard.vue'
defineProps<{event:CalendarCardEvent;onAction?:WorkCardHandler}>()
</script>
