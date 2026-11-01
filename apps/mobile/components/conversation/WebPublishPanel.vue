<template>
 <div class="th-web-publish" :data-web-publish="view.status">
  <p class="th-web-publish-status">{{t(view.status==='unpublished'?'mobileProjectNotPublished':view.status==='changed'?'webPublishChanged':'webPublishCurrent')}}</p>
  <div v-if="view.status!=='unpublished'" class="th-web-publish-group"><strong>{{t('webPublishUrl')}}</strong><WebPublishLink v-if="project.publishedUrl" :url="project.publishedUrl"/><p v-else class="th-web-publish-empty">{{t('webPublishNoUrl')}}</p></div>
  <div class="th-web-publish-group"><strong>{{t('mobileProjectScope')}}</strong><details ref="scopeMenu" class="th-web-publish-scope"><summary :aria-label="t('mobileProjectScope')">{{t(visibility==='private'?'webPublishInvited':'webPublishAnyone')}}</summary><div role="menu"><component :is="'button'" v-for="value in scopes" :key="value" type="button" role="menuitemradio" :aria-checked="visibility===value" :data-web-publish-scope="value" :disabled="busy" @click="selectScope(value,$event)">{{t(value==='private'?'webPublishInvited':'webPublishAnyone')}}</component></div></details></div>
  <section v-if="visibility==='private'" class="th-web-publish-invites"><div class="th-web-publish-invite-input"><component :is="'input'" type="email" :value="email" :placeholder="t('webPublishInvitePlaceholder')" :aria-label="t('webPublishInvitePlaceholder')" :aria-invalid="invalid" :disabled="busy" @input="updateEmail" @keydown="onEmailKeydown"/><component :is="'button'" type="button" data-web-invite-add :disabled="busy||!email.trim()" @click="add">{{t('webPublishInvite')}}</component></div><small v-if="invalid" role="alert">{{t('webPublishInviteInvalid')}}</small><div v-for="address in project.invitedEmails" :key="address" class="th-web-publish-invite-row"><span>{{address}}</span><component :is="'button'" type="button" :aria-label="t('webPublishRemove')+' · '+address" :disabled="busy" @click="removing=address">×</component></div><small>{{t('webPublishInviteHint')}}</small></section>
  <div v-if="project.publishedId&&project.visibility==='public'" class="th-web-publish-group"><strong>{{t('webPublishSeo')}}</strong><p class="th-web-publish-empty">{{t('webPublishSeoUnavailable')}}</p></div>
  <div class="th-web-publish-auto"><div><span>{{t('webPublishAuto')}}</span><small>{{t('webPublishAutoHint')}}</small></div><component :is="'button'" type="button" role="switch" :aria-label="t('webPublishAuto')" :aria-checked="project.autoPublish" data-web-publish-auto :disabled="busy" @click="emit('auto',!project.autoPublish)"><span/></component></div>
  <component :is="'button'" v-if="project.publishError" type="button" class="th-web-publish-error" data-web-publish-detail @click="copied=undefined;errorOpen=true"><strong>{{t('webPublishError')}}</strong><span>{{project.publishError}}</span></component>
  <small>{{t('webProjectMock')}}</small><small v-if="!view.canPublish">{{t('webPublishNoChange')}}</small>
  <footer v-if="project.publishError&&view.fixPrompt"><component :is="'button'" type="button" :disabled="busy" data-web-publish-retry @click="emit('publish')">{{t('webPublishRetry')}}</component><component :is="'button'" type="button" class="th-mobile-project-confirm" data-web-publish-fix :disabled="busy" @click="emit('explain',view.fixPrompt)">{{t('webPublishFix')}}</component></footer>
  <footer v-else><component :is="'button'" type="button" :disabled="busy" @click="emit('close')">{{t('close')}}</component><component :is="'button'" type="button" class="th-mobile-project-confirm" data-mobile-project-confirm :disabled="busy||!view.canPublish" @click="emit('publish')">{{t(view.status==='changed'?'webPublishUpdate':'webPublishNow')}}</component></footer>
  <Teleport to="body"><div v-if="removing" class="th-memory-mask" @click.self="closeRemove"><section ref="confirmElement" class="th-web-publish-remove" role="dialog" aria-modal="true" :aria-label="t('webPublishRemoveTitle')" tabindex="-1"><h2>{{t('webPublishRemoveTitle')}}</h2><p>{{removing}}</p><small>{{t('webPublishInviteHint')}}</small><footer><component :is="'button'" type="button" :disabled="busy" @click="closeRemove">{{t('webPublishCancel')}}</component><component :is="'button'" type="button" data-web-invite-remove-confirm :disabled="busy" @click="remove">{{t('webPublishRemoveConfirm')}}</component></footer></section></div></Teleport>
  <Teleport to="body"><div v-if="errorOpen" class="th-memory-mask" @click.self="errorOpen=false"><section ref="errorElement" class="th-web-publish-error-dialog" role="dialog" aria-modal="true" :aria-label="t('webPublishErrorDetails')" tabindex="-1"><h2>{{t('webPublishErrorDetails')}}</h2><pre>{{project.publishError}}</pre><footer><component :is="'button'" type="button" data-web-publish-copy @click="copyError">{{t(copied===true?'webPublishCopiedError':copied===false?'webPublishCopyFailed':'webPublishCopyError')}}</component><component :is="'button'" type="button" @click="errorOpen=false">{{t('close')}}</component><component :is="'button'" v-if="view.fixPrompt" type="button" data-web-publish-detail-fix @click="emit('explain',view.fixPrompt)">{{t('webPublishFix')}}</component></footer></section></div></Teleport>
 </div>
</template>
<script setup lang="ts">
import {computed,nextTick,onBeforeUnmount,ref,watch} from 'vue'
import type {ConversationContent} from '../../../../packages/demo/conversation/presentation'
import {projectInviteEmail} from '../../../../packages/demo/conversation/project-delivery'
import {webPublishView,type ProjectVisibility} from '../../../../packages/demo/conversation/web-publish'
import {copyBrowserText,trapDialog} from '../../../../packages/demo/web-ui'
import {observeDetailsMenu} from '../../../../packages/demo/browser/details-menu'
import {text as t} from '../../../../packages/demo/i18n'
import WebPublishLink from './WebPublishLink.vue'
type Project=NonNullable<Extract<ConversationContent,{kind:'artifact'}>['projectDelivery']>
const props=defineProps<{project:Project;visibility:ProjectVisibility;busy:boolean;onInvite:(kind:'add-invite'|'remove-invite',email:string)=>Promise<boolean|undefined>}>()
const emit=defineEmits<{visibility:[value:ProjectVisibility];auto:[value:boolean];publish:[];close:[];explain:[prompt:string]}>()
const scopes=computed(()=>['private',props.project.visibility==='link'?'link':'public'] as const),view=computed(()=>webPublishView(props.project,props.visibility))
const email=ref(''),invalid=ref(false),removing=ref<string>(),errorOpen=ref(false),copied=ref<boolean>(),confirmElement=ref<HTMLElement>(),errorElement=ref<HTMLElement>(),scopeMenu=ref<HTMLDetailsElement>()
let release:(()=>void)|undefined
function selectScope(value:ProjectVisibility,event:Event){emit('visibility',value);const details=(event.currentTarget as HTMLElement).closest('details');if(details)details.open=false}
function updateEmail(event:Event){email.value=(event.target as HTMLInputElement).value;invalid.value=false}
function onEmailKeydown(event:KeyboardEvent){if(event.key==='Enter'&&!event.isComposing){event.preventDefault();void add()}}
async function add(){const address=projectInviteEmail(email.value);if(!address||props.project.invitedEmails.includes(address)){invalid.value=true;return}if(await props.onInvite('add-invite',address)){email.value='';invalid.value=false}}
function closeRemove(){if(!props.busy)removing.value=undefined}
async function remove(){if(removing.value&&await props.onInvite('remove-invite',removing.value))removing.value=undefined}
async function copyError(){try{copied.value=await copyBrowserText(props.project.publishError??'')}catch{copied.value=false}}
watch(()=>!!removing.value||errorOpen.value,async value=>{release?.();release=undefined;if(value){await nextTick();if(removing.value&&confirmElement.value)release=trapDialog(confirmElement.value,closeRemove);else if(errorOpen.value&&errorElement.value)release=trapDialog(errorElement.value,()=>{errorOpen.value=false})}})
watch(scopeMenu,(node,_old,onCleanup)=>{if(node)onCleanup(observeDetailsMenu(node))},{flush:'post'})
onBeforeUnmount(()=>release?.())
</script>
