<template>
 <Teleport to="body"><div class="history-mask" @click.self="emit('close')"><section ref="dialog" class="history-dialog" role="dialog" aria-modal="true" :aria-label="t('projectVersionHistory')" tabindex="-1">
  <header><h2>{{t('projectVersionHistory')}}</h2><button type="button" role="button" tabindex="0" @keydown="activateWebButton" :aria-label="t('close')" @click="emit('close')"><Icon name="close" :size="18"/></button></header>
  <p class="hint">{{t('projectVersionHint')}}</p>
  <div class="history-body"><div class="versions" :aria-label="t('projectVersionHistory')"><button v-for="item in versions" :key="item.id" type="button" role="button" tabindex="0" @keydown="activateWebButton" class="version" :aria-pressed="selected===item.id" :data-version-id="item.id" @click="selected=item.id"><strong>v{{item.version}} · {{item.title}}</strong><small v-if="item.created>0">{{new Date(item.created).toLocaleString()}}</small><small v-if="item.id===currentId">{{t('projectVersionCurrent')}}</small></button></div>
   <section v-if="version" class="details" :aria-label="t('projectVersionDetails')"><h3>v{{version.version}} · {{version.title}}</h3><strong>{{t('projectVersionSummary')}}</strong><p>{{version.content}}</p><button type="button" role="button" :tabindex="version.id===currentId?-1:0" @keydown="activateWebButton" :disabled="version.id===currentId" @click="emit('open',version.id)">{{t(version.id===currentId?'projectVersionCurrent':'projectVersionView')}}</button></section>
  </div>
 </section></div></Teleport>
</template>
<script setup lang="ts">
import {computed,onBeforeUnmount,onMounted,ref} from 'vue'
import type {Artifact} from '../../../../packages/demo/model'
import {activateWebButton,trapDialog} from '../../../../packages/demo/web-ui'
import {text as t} from '../../../../packages/demo/i18n'
import Icon from '../Icon.uvue'
const props=defineProps<{versions:Artifact[];currentId:string}>()
const emit=defineEmits<{close:[];open:[id:string]}>()
const dialog=ref<HTMLElement>(),selected=ref(props.currentId)
const version=computed(()=>props.versions.find(item=>item.id===selected.value))
let release:(()=>void)|undefined
onMounted(()=>{if(dialog.value)release=trapDialog(dialog.value,()=>emit('close'))})
onBeforeUnmount(()=>release?.())
</script>
<style scoped>
.history-mask{position:fixed;inset:0;z-index:1100;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(0,0,0,.32)}.history-dialog{display:flex;flex-direction:column;box-sizing:border-box;width:min(790px,100%);max-height:calc(100dvh - 32px);overflow:hidden;border-radius:16px;background:var(--surface);color:var(--text);font-family:var(--th-font)}header{display:flex;align-items:center;justify-content:space-between;padding:16px 18px 4px}h2{margin:0;font-size:18px;line-height:26px}header button{display:flex;align-items:center;justify-content:center;width:44px;height:44px;border:0;background:transparent;color:var(--muted)}.hint{margin:0;padding:0 18px 12px;color:var(--muted);font-size:12px;line-height:18px}.history-body{display:flex;flex-direction:column;overflow:auto;border-top:1px solid var(--border)}.versions{padding:8px;border-bottom:1px solid var(--border)}.version{display:flex;flex-direction:column;align-items:flex-start;gap:5px;box-sizing:border-box;width:100%;min-height:44px;padding:12px 14px;border:0;border-radius:8px;background:transparent;color:var(--text);text-align:left;font:inherit}.version[aria-pressed=true]{background:var(--surface3)}.version strong{font-size:14px;font-weight:500}.version small{color:var(--muted);font-size:12px}.details{display:flex;flex-direction:column;gap:12px;min-width:0;padding:18px}.details h3{margin:0;font-size:15px;line-height:22px}.details strong{color:var(--secondary);font-size:12px}.details p{margin:0;white-space:pre-wrap;overflow-wrap:anywhere;font-size:13px;line-height:21px}.details button{align-self:flex-start;min-height:44px;padding:8px 12px;border:1px solid var(--border);border-radius:8px;background:var(--surface);color:var(--text)}.details button:disabled{opacity:.55}
</style>
