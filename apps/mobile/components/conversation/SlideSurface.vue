<template>
 <div :class="['th-slide-surface',mode==='thumb'?'th-slide-thumb':'th-slide-page']" :data-slide-id="mode==='page'?page?.id:undefined" :data-preview-state="page?.previewState" :data-has-image="view.kind==='image'||undefined" :data-has-html="view.kind==='html'||undefined" :data-has-structured="view.kind==='structured'||undefined" :data-image-state="view.imageState">
  <span v-if="view.kind==='placeholder'">{{placeholder}}</span>
  <div v-else-if="view.kind==='unavailable'" class="th-slide-state"><strong>{{t('slidesPreviewType')}}</strong><span>{{t('slidesUnavailablePreview')}}</span></div>
  <div v-else-if="view.kind==='generating'" class="th-slide-state" role="status"><span>{{t('slidesGeneratingPreview')}}</span></div>
  <template v-else-if="view.kind==='image'"><img :src="view.source" :alt="page?.title??''" draggable="false" @load="mark('loaded',$event)" @error="mark('error',$event)"/><div v-if="view.imageState==='loading'" class="th-slide-image-loading" role="status">{{t('slidesLoadingPreview')}}</div><small v-if="view.generating" class="th-slide-image-progress" role="status">{{t('slidesGeneratingPreview')}}</small></template>
  <template v-else-if="view.kind==='html'||view.kind==='structured'"><StructuredSlidePreview v-if="view.kind==='structured'&&page" :key="page.id" :page="page" :thumbnail="mode==='thumb'"/><HtmlSlidePreview v-else :key="page?.id" :html="view.html??''" :title="page?.title??''" :thumbnail="mode==='thumb'"/><small v-if="view.generating" class="th-slide-image-progress" role="status">{{t('slidesGeneratingPreview')}}</small></template>
  <template v-else><strong>{{page?.title}}</strong><p>{{page?.content??page?.description??''}}</p><small v-if="view.generating" class="th-slide-generating" role="status">{{t('slidesGeneratingPreview')}}</small></template>
 </div>
</template>
<script setup lang="ts">
import {computed,ref} from 'vue'
import type {SlideImageState,SlidePage} from '../../../../packages/demo/conversation/slides'
import {slidePageView} from '../../../../packages/demo/conversation/slides-view'
import {text as t} from '../../../../packages/demo/i18n'
import HtmlSlidePreview from './HtmlSlidePreview.vue'
import StructuredSlidePreview from './StructuredSlidePreview.vue'
const props=defineProps<{page?:SlidePage;mode:'thumb'|'page';placeholder?:string}>()
const state=ref<SlideImageState>(),view=computed(()=>slidePageView(props.page,props.placeholder,state.value,props.mode))
function mark(status:'loaded'|'error',event:Event){state.value={source:(event.currentTarget as HTMLImageElement).getAttribute('src')??'',status}}
</script>
