<template><section class="th-new-task-suggestion" data-testid="new-task-suggestion" :data-suggestion-id="item.eventId"><div class="th-new-task-summary"><strong>{{t('newTaskSuggestion')}}</strong><span>{{item.title}}</span><small>{{t('newTaskSuggestionMock')}}</small></div><div class="th-new-task-actions"><component :is="'button'" type="button" class="th-new-task-button" data-suggestion-action="dismiss" :disabled="busy" @click="resolve('dismissed')">{{t('newTaskSuggestionDismiss')}}</component><component :is="'button'" type="button" class="th-new-task-button" data-suggestion-action="view" :disabled="busy" @click="open=true">{{t('newTaskSuggestionView')}}</component><component :is="'button'" type="button" class="th-new-task-button th-new-task-primary" data-suggestion-action="accept" :disabled="busy" @click="resolve('accepted')">{{t('newTaskSuggestionStart')}}</component></div></section>
 <Teleport to="body"><div v-if="open" class="th-new-task-mask" @click.self="open=false"><section ref="dialog" class="th-new-task-dialog" role="dialog" aria-modal="true" :aria-label="t('newTaskSuggestion')" tabindex="-1"><h2>{{item.title}}</h2><strong>{{t('newTaskSuggestionReason')}}</strong><p>{{item.reason}}</p><strong>{{t('newTaskSuggestionPrompt')}}</strong><p>{{item.prompt}}</p><small>{{t('newTaskSuggestionMock')}}</small><div class="th-new-task-actions"><component :is="'button'" type="button" class="th-new-task-button" @click="open=false">{{t('cancel')}}</component><component :is="'button'" type="button" class="th-new-task-button th-new-task-primary" data-suggestion-modal-accept :disabled="busy" @click="resolve('accepted')">{{t('newTaskSuggestionStart')}}</component></div></section></div></Teleport>
</template>
<script setup lang="ts">
import {nextTick,onBeforeUnmount,ref,watch} from 'vue'
import type {ConversationContent} from '../../../../packages/demo/conversation/presentation'
import {trapDialog} from '../../../../packages/demo/web-ui'
import {text as t} from '../../../../packages/demo/i18n'
const props=defineProps<{item:Extract<ConversationContent,{kind:'new-task-suggestion'}>;onResolve:(decision:'accepted'|'dismissed')=>Promise<boolean|undefined>}>()
const open=ref(false),busy=ref(false),dialog=ref<HTMLElement>()
let release:(()=>void)|undefined
watch(open,async value=>{release?.();release=undefined;if(value){await nextTick();if(open.value&&dialog.value)release=trapDialog(dialog.value,()=>{open.value=false})}})
onBeforeUnmount(()=>release?.())
async function resolve(decision:'accepted'|'dismissed'){if(busy.value)return;busy.value=true;try{if(await props.onResolve(decision))open.value=false}finally{busy.value=false}}
</script>
