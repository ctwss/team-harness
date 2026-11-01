<template><details ref="menu" class="th-file-link-menu th-attachment-more" data-testid="attachment-more"><summary :aria-label="t('fileActionsMore')" :title="t('fileActionsMore')"><Icon name="more" :size="18"/></summary><div data-file-link-menu><component :is="'button'" v-if="onHistory" type="button" data-file-history @click="close();onHistory()"><Icon name="activity" :size="16"/> {{t('fileHistoryOpen')}}</component><component :is="'button'" type="button" data-file-locate @click="close();onLocate()"><Icon name="search" :size="16"/> {{t('fileLocateInTask')}}</component><component :is="'button'" v-if="copy" type="button" data-file-copy @click="copyContent"><Icon name="copy" :size="16"/> {{t(copyLabel)}}</component><component :is="'button'" v-if="favorite" type="button" data-file-favorite :disabled="!favorite.canChange||busy" @click="toggleFavorite"><Icon name="star" :size="16"/> {{t(favoriteLabel)}}</component></div></details></template>
<script setup lang="ts">
import {computed,onBeforeUnmount,ref,watch} from 'vue'
import type {ChatAttachment} from '../../../../packages/demo/attachments'
import type {FileFavoriteRecord} from '../../../../packages/demo/conversation/file-favorite'
import {attachmentCopyContent} from '../../../../packages/demo/conversation/file-actions'
import {observeFloatingDetails} from '../../../../packages/demo/browser/details-menu'
import {copyBrowserText} from '../../../../packages/demo/web-ui'
import {text as t} from '../../../../packages/demo/i18n'
import Icon from '../Icon.uvue'
import '../../../../packages/demo/visual/file-actions.css'
const props=defineProps<{file:ChatAttachment;favorite?:FileFavoriteRecord;onFavorite:(expected:boolean)=>Promise<boolean|undefined>;onHistory?:()=>void;onLocate:()=>void;onNotice:(message:string)=>void}>(),menu=ref<HTMLDetailsElement>(),copy=computed(()=>attachmentCopyContent(props.file)),copyLabel=computed(()=>copy.value?.label??'fileCopyContent'),favoriteLabel=computed(()=>props.favorite?.favorite?'fileFavoriteRemove':'fileFavoriteAdd'),busy=ref(false);let alive=true
watch(menu,(node,_old,onCleanup)=>{if(node)onCleanup(observeFloatingDetails(node,'[data-file-link-menu]'))},{flush:'post'})
onBeforeUnmount(()=>{alive=false})
function close(){if(menu.value){menu.value.open=false;(menu.value.querySelector('summary') as HTMLElement|null)?.focus({preventScroll:true})}}
async function copyContent(){const current=copy.value;if(!current)return;close();const ok=await copyBrowserText(current.content);if(alive)props.onNotice(t(ok?'fileCopyDone':'copyFailed'))}
async function toggleFavorite(){const current=props.favorite;if(!current||busy.value)return;close();busy.value=true;try{await props.onFavorite(current.favorite)}finally{if(alive)busy.value=false}}
</script>
