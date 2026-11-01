<template>
 <view class="th-resource-row" :data-file-link-row="reply.blockId">
  <button type="button" class="th-resource-open" :data-reply-link="reply.blockId" :data-reply-attempt="reply.attempt" :disabled="!onOpen" @click="onOpen?.({taskId:reply.taskId,attempt:reply.attempt,itemId:reply.blockId},$event.currentTarget)"><Icon name="browser" :size="18"/><view class="th-resource-copy"><view class="th-file-link-title"><text class="th-resource-name">{{reply.link.title}}</text><text v-if="badge" class="th-file-link-status" :data-link-badge="badge">{{badgeText}}{{reply.link.simulated?' · '+t('answerLinkMock'):''}}</text></view><text class="th-resource-meta">{{answerLinkLabel(reply.link)}}</text></view></button>
  <details v-if="onLocate||view.canVisit||view.primary||view.canMakePrivate" ref="menu" class="th-file-link-menu"><summary :aria-label="t('answerLinkMore')+' · '+reply.link.title"><Icon name="more" :size="18"/></summary><div data-file-link-menu>
   <a v-if="view.canVisit" data-link-visit :href="reply.link.url" target="_blank" rel="noopener noreferrer" @click="closeMenu">{{t('answerLinkVisit')}}</a>
   <component :is="'button'" v-if="onLocate" type="button" data-link-locate @click="closeMenu();onLocate(reply)">{{t('answerLinkLocate')}}</component>
   <component :is="'button'" v-if="view.primary" type="button" data-link-primary :disabled="busy" @click="act(view.primary)">{{t(view.primary==='wake'?'answerLinkWake':view.primary==='publish'?'answerLinkPublish':'answerLinkPublic')}}</component>
   <component :is="'button'" v-if="view.canMakePrivate" type="button" data-link-private @click="openConfirm">{{t('answerLinkMakePrivate')}}</component>
  </div></details>
  <Teleport to="body"><div v-if="confirm" class="th-memory-mask" @click.self="confirm=false"><section ref="dialog" class="th-terminal-dialog" role="dialog" aria-modal="true" :aria-label="t('answerLinkPrivateTitle')" tabindex="-1"><h2>{{t('answerLinkPrivateTitle')}}</h2><p>{{t('answerLinkPrivateHint')}}</p><footer><component :is="'button'" type="button" @click="confirm=false">{{t('close')}}</component><component :is="'button'" type="button" data-file-link-confirm :disabled="busy" @click="confirm=false;act('make-private')">{{t('answerLinkConfirm')}}</component></footer></section></div></Teleport>
 </view>
</template>
<script setup lang="ts">
import {computed,nextTick,onBeforeUnmount,ref,watch} from 'vue'
import {observeFloatingDetails} from '../../../../packages/demo/browser/details-menu'
import {answerLinkLabel,answerLinkStatusBadge,answerLinkView,type AnswerLinkCommand} from '../../../../packages/demo/conversation/answer-link'
import type {ReplyLink,ToolSelection} from '../../../../packages/demo/conversation/tool-detail'
import {trapDialog} from '../../../../packages/demo/web-ui'
import {text as t} from '../../../../packages/demo/i18n'
import Icon from '../Icon.uvue'
const props=defineProps<{reply:ReplyLink;onOpen?:(selection:ToolSelection,trigger:EventTarget|null)=>void;onLocate?:(reply:ReplyLink)=>void;onAction?:(reply:ReplyLink,command:AnswerLinkCommand)=>Promise<boolean|undefined>}>()
const badge=computed(()=>answerLinkStatusBadge(props.reply.link)),view=computed(()=>answerLinkView(props.reply.link,!!props.onAction&&!!props.reply.actionEventId))
const badgeText=computed(()=>badge.value?t(badge.value):'')
const menu=ref<HTMLDetailsElement>(),dialog=ref<HTMLElement>(),confirm=ref(false),busy=ref(false)
let release:(()=>void)|undefined
watch(menu,(node,_previous,onCleanup)=>{if(node)onCleanup(observeFloatingDetails(node,'[data-file-link-menu]'))},{flush:'post'})
watch(confirm,async open=>{release?.();release=undefined;if(open){await nextTick();if(confirm.value&&dialog.value)release=trapDialog(dialog.value,()=>{confirm.value=false})}})
onBeforeUnmount(()=>release?.())
function closeMenu(){if(menu.value)menu.value.open=false}
function openConfirm(){closeMenu();const summary=menu.value?.querySelector('summary') as HTMLElement|null;summary?.focus({preventScroll:true});confirm.value=true}
async function act(command:AnswerLinkCommand|undefined){if(!command||!props.onAction||busy.value)return;closeMenu();busy.value=true;try{await props.onAction(props.reply,command)}finally{busy.value=false}}
</script>
