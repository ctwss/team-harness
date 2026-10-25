<template><div ref="dialog" class="reader-mask" @click.self="emit('close')"><section role="dialog" aria-modal="true" :aria-label="file.name" tabindex="-1"><header><strong>{{file.name}}</strong><button role="button" tabindex="0" @keydown="activateWebButton" :aria-label="t('close')" @click="emit('close')"><Icon name="close" :size="18"/></button></header><ImagePreview v-if="file.type.startsWith('image/')" :file="file"/><div v-else class="reader-body" data-testid="attachment-reader-body"><MarkdownBody v-if="file.excerpt" :source="file.excerpt"/><p v-else>{{t('attachmentMetadata')}}</p></div><p>{{t('attachmentHint')}}</p></section></div></template>
<script setup lang="ts">
import {activateWebButton} from '../../../../packages/demo/web-ui'
import {onMounted,onUnmounted,ref} from 'vue'
import type {ChatAttachment} from '../../../../packages/demo/attachments'
import {trapDialog} from '../../../../packages/demo/web-ui'
import {text as t} from '../../../../packages/demo/i18n'
import MarkdownBody from './MarkdownBody.vue'
import Icon from '../Icon.uvue'
import ImagePreview from './ImagePreview.vue'
defineProps<{file:ChatAttachment}>()
const emit=defineEmits<{close:[]}>(),dialog=ref<HTMLElement>()
let release:(()=>void)|undefined,trigger:HTMLElement|null=null
onMounted(()=>{trigger=document.activeElement as HTMLElement|null;const node=dialog.value?.querySelector('section') as HTMLElement|null;if(node)release=trapDialog(node,()=>emit('close'))})
onUnmounted(()=>{release?.();if(trigger?.isConnected)trigger.focus({preventScroll:true})})
</script>
<style scoped>.reader-mask{position:fixed;inset:0;z-index:130;background:#0005;display:flex;align-items:center;justify-content:center;padding:16px}.reader-mask>section{width:100%;max-width:680px;max-height:85dvh;overflow:hidden;display:flex;flex-direction:column;background:var(--surface);color:var(--text);border-radius:16px;padding:16px;box-sizing:border-box}header{flex:none;display:flex;align-items:center;gap:8px}strong{flex:1;overflow-wrap:anywhere;font-size:14px}button{min-width:44px;min-height:44px;border:0;border-radius:8px;background:transparent;color:var(--text);font-size:22px}.reader-body{min-height:0;overflow:auto;overscroll-behavior:contain;padding:16px 8px 8px;scrollbar-width:thin}section>p{flex:none;margin:12px 8px 0;font:12px/20px var(--th-font);color:var(--muted)}</style>
