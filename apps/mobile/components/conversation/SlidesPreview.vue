<template><div class="th-slides-preview" data-testid="slides-preview"><small>{{t('slidesMock')}}</small><h3>{{output.title||t('slidesEditing')}}</h3><template v-if="page"><SlideEditor v-if="page.structured&&output.mode==='edit'" :key="scope+':'+page.id" :page="page" :on-action="onAction"/><SlideSurface v-else :key="scope+':'+page.id" :page="page" mode="page"/><div class="th-slides-navigation"><component :is="'button'" type="button" data-slide-nav="previous" :disabled="index===0" @click="selected=output.pages[index-1].id">{{t('slidesPrevious')}}</component><span>{{t('slidesPosition').replace('{current}',String(index+1)).replace('{total}',String(output.pages.length))}}</span><component :is="'button'" type="button" data-slide-nav="next" :disabled="index===output.pages.length-1" @click="selected=output.pages[index+1].id">{{t('slidesNext')}}</component><component :is="'button'" type="button" data-slides-present @click="presenting=true">{{t('slidesPresentation')}}</component></div><SlidesPresentation v-if="presenting" :key="scope" :output="output" :scope="scope" @close="presenting=false"/></template><p v-else>{{t('slidesEmpty')}}</p></div></template>
<script setup lang="ts">
import {computed,ref} from 'vue'
import type {SlidesOutput} from '../../../../packages/demo/conversation/slides'
import type {SlideEditCommand} from '../../../../packages/demo/conversation/slide-edit'
import {text as t} from '../../../../packages/demo/i18n'
import SlideSurface from './SlideSurface.vue'
import SlideEditor from './SlideEditor.vue'
import SlidesPresentation from './SlidesPresentation.vue'
const props=defineProps<{output:SlidesOutput;scope:string;onAction?:(command:SlideEditCommand)=>Promise<boolean|undefined>}>(),selected=ref<string>(),presenting=ref(false)
const index=computed(()=>Math.max(0,props.output.pages.findIndex(page=>page.id===(selected.value??props.output.currentId??props.output.pages[0]?.id)))),page=computed(()=>props.output.pages[index.value])
</script>
