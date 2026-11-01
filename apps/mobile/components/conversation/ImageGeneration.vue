<template><section v-if="event.images.length" class="th-generated-images" data-testid="image-generation" :data-step-item-id="event.id"><component :is="'button'" type="button" class="th-generated-image-card" data-image-gallery-open @click="emit('inspect');emit('open',$event.currentTarget)"><span class="th-generated-image-icon"><Icon name="sparkles" :size="16"/></span><span class="th-generated-image-copy"><strong>{{event.model?t('imageGenerationModel').replace('{model}',event.model):t('imageGenerationTitle')}}</strong><small>{{imageGenerationSummary(event)}}</small></span><span class="th-generated-image-stack" :style="{width:(32+Math.max(0,view.visible.length-1)*(view.visible.length>=3?15:16))+'px'}" aria-hidden="true"><span v-for="(image,index) in view.visible" :key="image.id" class="th-generated-image-slot" :style="{left:(index*(view.visible.length>=3?15:16))+'px',zIndex:index+1}"><GeneratedImage :image="image" :model="event.model"/><span v-if="view.hidden>0&&index===view.visible.length-1" class="th-generated-image-overflow">+{{view.hidden}}</span></span></span></component></section></template>
<script setup lang="ts">
import {computed} from 'vue'
import {imageGenerationCard,imageGenerationSummary,type ImageGenerationEvent} from '../../../../packages/demo/conversation/image-generation'
import {text as t} from '../../../../packages/demo/i18n'
import Icon from '../Icon.uvue'
import GeneratedImage from './GeneratedImage.vue'
const props=defineProps<{event:ImageGenerationEvent}>(),emit=defineEmits<{open:[trigger:EventTarget|null];inspect:[]}>(),view=computed(()=>imageGenerationCard(props.event))
</script>
