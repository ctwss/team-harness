<template>
 <span v-if="insideLink" :data-inline-kind="tag.kind">{{inlinePartText(tag)}}</span>
 <VideoReference v-else-if="tag.kind==='video-reference'" :tag="tag"/>
 <GameTemplateReference v-else-if="tag.kind==='game'" :template="tag.template"/>
 <ImageAnnotationReference v-else-if="tag.kind==='image-annotation'" :tag="tag"/>
 <span v-else-if="tag.kind==='skill'" ref="root" data-inline-kind="skill" :data-reference-hover-anchor="tag.canOpen||tag.description||tag.owner||tag.icon?'':undefined" data-hover-kind="skill" :data-hover-title="tag.name" :data-hover-summary="tag.description" :data-hover-owner="owner" :data-hover-owner-kind="tag.owner" :data-hover-skill-icon="tag.icon"><component :is="tag.canOpen?'button':'span'" :type="tag.canOpen?'button':undefined" :class="tag.canOpen?'th-inline-tag th-inline-tag-button':'th-inline-tag'" :data-reference-open="tag.canOpen?'':undefined" @click="tag.canOpen&&(open=true)"><Icon :name="tag.icon??'sparkles'" :size="14"/><span>{{tag.name}}</span></component><Teleport to="body"><div v-if="open&&tag.canOpen" class="th-game-template-mask" @click.self="open=false"><section ref="dialog" class="th-inline-skill-dialog" role="dialog" aria-modal="true" :aria-label="t('inlineSkillDetails')" tabindex="-1" data-testid="inline-skill-dialog"><header><h2>{{tag.name}}</h2><component :is="'button'" type="button" :aria-label="t('close')" @click="open=false"><Icon name="close" :size="18"/></component></header><p v-if="tag.description">{{tag.description}}</p><p v-if="owner">{{owner}}</p><small>{{t('inlineSkillMock')}}</small></section></div></Teleport></span>
 <span v-else-if="tag.kind==='session'" ref="root" data-inline-kind="session" :data-inline-session="tag.sessionId" data-reference-hover-anchor :data-hover-title="tag.title" :data-hover-summary="tag.summary"><component :is="tag.available?'button':'span'" :type="tag.available?'button':undefined" :class="tag.available?'th-inline-tag th-inline-tag-button':'th-inline-tag'" :data-reference-open="tag.available?'':undefined" @click="tag.available&&emit('session',tag.sessionId)"><Icon name="activity" :size="14"/><span>{{tag.title}}</span></component></span>
 <span v-else-if="tag.kind==='quote'" ref="root" data-inline-kind="quote" :data-inline-quote="tag.referenceId" data-reference-hover-anchor data-hover-kind="quote" :data-hover-title="reference?.title??tag.label" :data-hover-summary="tag.quote" :data-hover-prefix="tag.source?.prefix" :data-hover-suffix="tag.source?.suffix"><component :is="reference?'button':'span'" :type="reference?'button':undefined" :class="reference?'th-inline-tag th-inline-tag-button':'th-inline-tag'" :data-reference-open="reference?'':undefined" @click="reference&&emit('reference',reference)"><Icon :name="reference?.kind==='message'?'activity':'file'" :size="14"/><span>{{tag.label}}</span></component></span>
 <span v-else class="th-inline-tag" :data-inline-kind="tag.kind" :title="tag.kind==='local-file'?(tag.devicePath||inlinePartText(tag)):inlinePartText(tag)"><Icon :name="tag.kind==='local-file'?(tag.directory?'folder':'file'):tag.mention==='agent'?'sparkles':'team'" :size="14"/><span>{{inlinePartText(tag)}}</span></span>
</template>
<script setup lang="ts">
import {computed,nextTick,onBeforeUnmount,onMounted,ref,watch} from 'vue'
import {observeReferenceHover} from '../../../../packages/demo/browser/reference-hover'
import {trapDialog} from '../../../../packages/demo/web-ui'
import {inlinePartText,type MessageInlineTag} from '../../../../packages/demo/conversation/message-inline'
import type {ContextReference} from '../../../../packages/demo/conversation/context'
import {text as t,type Word} from '../../../../packages/demo/i18n'
import Icon from '../Icon.uvue'
import GameTemplateReference from './GameTemplateReference.vue'
import ImageAnnotationReference from './ImageAnnotationReference.vue'
import VideoReference from './VideoReference.vue'
import '../../../../packages/demo/visual/message-inline.css'
import '../../../../packages/demo/visual/game-template.css'
import '../../../../packages/demo/visual/reference-hover.css'
const props=defineProps<{tag:MessageInlineTag;insideLink?:boolean;references?:readonly ContextReference[]}>(),emit=defineEmits<{session:[id:string];reference:[value:ContextReference]}>(),root=ref<HTMLElement>(),dialog=ref<HTMLElement>(),open=ref(false)
const owners={official:'inlineSkillOwnerOfficial',user:'inlineSkillOwnerUser',team:'inlineSkillOwnerTeam',project:'inlineSkillOwnerProject',device:'inlineSkillOwnerDevice'} satisfies Record<string,Word>
const reference=computed(()=>{const tag=props.tag;return tag.kind==='quote'?props.references?.find(item=>item.id===tag.referenceId&&item.summary===tag.quote):undefined})
const owner=computed(()=>props.tag.kind==='skill'&&props.tag.owner?t(owners[props.tag.owner]):'')
let releaseHover:(()=>void)|undefined,releaseDialog:(()=>void)|undefined
onMounted(()=>{if(root.value)releaseHover=observeReferenceHover(root.value)})
watch(open,async value=>{releaseDialog?.();releaseDialog=undefined;if(value){await nextTick();if(open.value&&dialog.value)releaseDialog=trapDialog(dialog.value,()=>{open.value=false})}})
onBeforeUnmount(()=>{releaseDialog?.();releaseHover?.()})
</script>
