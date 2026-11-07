<template>
 <article class="th-answer-link" :data-answer-link="link.kind" :data-link-status="'status' in link?link.status:undefined" :data-link-editing="link.kind==='deploy'?String(editing):undefined" :data-preview-state="link.kind==='deploy'?previewState:undefined">
  <div class="th-answer-link-head"><span class="th-answer-link-icon"><Icon name="browser" :size="18"/></span><span class="th-answer-link-info"><component :is="'button'" v-if="link.kind==='deploy'" type="button" data-answer-link-open @click="emit('open',$event.currentTarget)">{{link.title}}</component><a v-else-if="view.canVisit" :href="link.url" target="_blank" rel="noopener noreferrer">{{link.title}}</a><strong v-else>{{link.title}}</strong><small>{{answerLinkLabel(link)}}</small></span><details v-if="view.canMakePrivate" ref="menu" class="th-answer-link-menu"><summary :aria-label="t('answerLinkMore')"><Icon name="more" :size="18"/></summary><div><component :is="'button'" type="button" @click="openConfirm">{{t('answerLinkMakePrivate')}}</component></div></details></div>
  <component :is="'button'" v-if="link.kind==='deploy'&&previewState!=='error'" type="button" class="th-answer-link-preview" :aria-label="t('answerLinkOpenPreview')+' · '+link.title" @click="emit('open',$event.currentTarget)"><img v-if="previewState==='ready'&&preview?.status==='ready'" :src="preview.image" alt="" @error="broken=preview.image"/><span v-else>{{t(previewState==='loading'?'answerLinkPreviewLoading':previewState==='broken'?'answerLinkPreviewFailed':'answerLinkPreviewUnavailable')}}</span></component>
  <div v-if="hint||view.primary||view.canEdit||view.canCreatePermanent||(view.canVisit&&link.kind!=='web')" class="th-answer-link-footer"><span v-if="hint">{{hint}}</span><small v-if="editing" data-answer-link-editing>{{t('answerLinkEditing')}}</small><span class="th-answer-link-spacer"/><component :is="'button'" v-if="view.canCreatePermanent" type="button" @click="emit('followup',t('answerLinkCreatePrompt'))">{{t('answerLinkCreate')}}</component><component :is="'button'" v-if="view.primary" type="button" :disabled="busy" @click="act(view.primary)">{{t(view.primary==='wake'?'answerLinkWake':view.primary==='publish'?'answerLinkPublish':'answerLinkPublic')}}</component><component :is="'button'" v-if="view.canEdit" type="button" data-answer-link-edit :aria-pressed="editing" :disabled="busy" @click="editing=!editing">{{t(editing?'answerLinkExitEdit':'answerLinkEdit')}}</component><a v-if="view.canVisit&&link.kind!=='web'" :href="link.url" target="_blank" rel="noopener noreferrer">{{t('answerLinkVisit')}}</a></div>
  <small v-if="link.simulated" class="th-answer-link-mock" :title="t('answerLinkMockHint')">{{t('answerLinkMock')}} · {{t('answerLinkMockHint')}}</small>
 </article>
 <Teleport to="body"><div v-if="confirm" class="th-memory-mask" @click.self="confirm=false"><section ref="dialog" class="th-terminal-dialog" role="dialog" aria-modal="true" :aria-label="t('answerLinkPrivateTitle')" tabindex="-1"><h2>{{t('answerLinkPrivateTitle')}}</h2><p>{{t('answerLinkPrivateHint')}}</p><footer><component :is="'button'" type="button" @click="confirm=false">{{t('close')}}</component><component :is="'button'" type="button" data-answer-link-confirm :disabled="busy" @click="confirm=false;act('make-private')">{{t('answerLinkConfirm')}}</component></footer></section></div></Teleport>
</template>
<script setup lang="ts">
import {computed,nextTick,onBeforeUnmount,ref,watch} from 'vue'
import {observeDetailsMenu} from '../../../../packages/demo/browser/details-menu'
import {answerLinkHint,answerLinkLabel,answerLinkView,type AnswerLink,type AnswerLinkCommand} from '../../../../packages/demo/conversation/answer-link'
import {trapDialog} from '../../../../packages/demo/web-ui'
import {text as t} from '../../../../packages/demo/i18n'
import Icon from '../Icon.uvue'
const props=defineProps<{link:AnswerLink;onAction?:(command:AnswerLinkCommand)=>Promise<boolean|undefined>}>(),emit=defineEmits<{followup:[prompt:string];open:[trigger:EventTarget|null]}>()
const view=computed(()=>answerLinkView(props.link,!!props.onAction)),busy=ref(false),editing=ref(false),confirm=ref(false),dialog=ref<HTMLElement>(),menu=ref<HTMLDetailsElement>()
const broken=ref(''),preview=computed(()=>props.link.kind==='deploy'?props.link.preview:undefined),previewState=computed(()=>preview.value?.status==='ready'&&broken.value===preview.value.image?'broken':preview.value?.status??'missing')
const hint=computed(()=>{const key=answerLinkHint(props.link);return key?t(key):undefined})
let release:(()=>void)|undefined
watch(menu,(node,_previous,onCleanup)=>{if(node)onCleanup(observeDetailsMenu(node))},{flush:'post'})
watch(confirm,async open=>{release?.();release=undefined;if(open){await nextTick();if(confirm.value&&dialog.value)release=trapDialog(dialog.value,()=>{confirm.value=false})}})
onBeforeUnmount(()=>release?.())
function openConfirm(event:Event){(event.currentTarget as HTMLElement).closest('details')?.removeAttribute('open');confirm.value=true}
async function act(command:AnswerLinkCommand|undefined){if(!command||!props.onAction||busy.value)return;busy.value=true;try{await props.onAction(command)}finally{busy.value=false}}
</script>
