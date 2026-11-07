<template>
 <section class="th-video-request" data-testid="video-request" :data-video-id="event.id"><div><Icon name="sparkles" :size="20"/><p>{{event.description}}</p></div>
  <div v-if="active" class="th-video-actions"><template v-if="event.type==='video-offer'"><component :is="'button'" v-for="offer in event.offers" :key="offer.choice" type="button" :data-video-choice="offer.choice" :disabled="busy" @click="decide({kind:'choose',choice:offer.choice})">{{offer.label}}</component></template><template v-else><component :is="'button'" type="button" data-video-reject :disabled="busy" @click="decide({kind:'decide',decision:'reject'})">{{t('videoReject')}}</component><component :is="'button'" type="button" data-video-accept :disabled="busy" @click="decide({kind:'decide',decision:'accept'})">{{event.confirmLabel||t('videoAccept')}}</component><details ref="menu"><summary data-video-more :aria-label="t('videoMore')"><Icon name="down" :size="15"/></summary><div role="menu"><component :is="'button'" type="button" role="menuitem" data-video-auto :disabled="busy" @click="decide({kind:'decide',decision:'accept',autoApprove:true})">{{t('videoAuto')}}</component></div></details></template></div>
  <div class="th-video-actions"><component :is="'button'" type="button" data-video-workspace :aria-expanded="editorOpen" @click="editorOpen=true">{{t('videoEditorOpen')}}</component></div>
  <small>{{t('videoMock')}}</small>
  <view v-if="editorOpen" class="th-video-editor-overlay" data-video-editor-overlay><VideoEditorWorkspace :id="event.generationId" :title="event.description.slice(0,60)" :on-close="()=>{editorOpen=false}"/></view>
 </section>
</template>
<script setup lang="ts">
import {computed,nextTick,ref,watch} from 'vue'
import {observeDetailsMenu} from '../../../../packages/demo/browser/details-menu'
import type {VideoRequestCommand,VideoRequestEvent} from '../../../../packages/demo/conversation/video-approval'
import type {WorkCardHandler} from '../../../../packages/demo/conversation/work-card-action'
import {text as t} from '../../../../packages/demo/i18n'
import Icon from '../Icon.uvue'
import VideoEditorWorkspace from './VideoEditorWorkspace.vue'
const props=defineProps<{event:VideoRequestEvent;onAction?:WorkCardHandler}>(),busy=ref(false),editorOpen=ref(false),menu=ref<HTMLDetailsElement>()
const active=computed(()=>!!props.onAction&&!props.event.readOnly&&props.event.decision===undefined)
watch(menu,(node,_previous,onCleanup)=>{if(node)onCleanup(observeDetailsMenu(node))},{flush:'post'})
async function decide(command:VideoRequestCommand){if(!active.value||busy.value)return;busy.value=true;try{if(await props.onAction!(props.event.id,{kind:'video-request',childId:props.event.id,command})){await nextTick();document.querySelector<HTMLElement>('[data-primary-editor=true]')?.focus({preventScroll:true})}}finally{busy.value=false}}
</script>
<style scoped>
.th-video-editor-overlay{position:fixed;inset:0;z-index:60;display:flex;flex-direction:column;background:var(--surface)}
</style>
