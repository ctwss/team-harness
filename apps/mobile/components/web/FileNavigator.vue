<template>
 <aside class="th-file-navigator" data-testid="file-navigator" :aria-label="t('fileNavigatorTask')" :style="{width:width+'px'}" @keydown="onKey">
  <div ref="handle" class="th-file-navigator-resize" role="separator" tabindex="0" :aria-label="t('fileNavigatorResize')" aria-orientation="vertical" :aria-valuemin="208" :aria-valuemax="420" :aria-valuenow="width"/>
  <div class="th-file-navigator-inner"><component :is="'input'" class="th-file-navigator-search" :aria-label="t('fileNavigatorSearch')" :placeholder="t('fileNavigatorSearch')" :value="query" @input="changeQuery"/><div class="th-file-navigator-heading"><Icon name="folder" :size="14"/><strong>{{t('fileNavigatorTask')}} · {{entries.length}}</strong><component :is="'button'" type="button" class="th-file-navigator-action" :aria-label="t(selecting?'fileNavigatorCancel':'fileNavigatorSelect')" :aria-pressed="selecting" @click="selecting=!selecting;selected=[];error='' "><Icon :name="selecting?'close':'listChecks'" :size="16"/></component></div>
   <div class="th-file-navigator-list"><template v-if="visible.length"><component :is="'button'" v-for="item in visible" :key="item.key" type="button" class="th-file-navigator-row" :data-navigator-file="item.key" :data-navigator-file-id="item.file.id" :aria-current="current===item.key?'true':undefined" :role="selecting?'checkbox':undefined" :aria-checked="selecting?selectedKeys.has(item.key):undefined" :disabled="selecting&&!available.has(item.key)" @click="selecting?toggle(item.key):onOpen(item.selection)"><span v-if="selecting" class="th-file-navigator-box"><Icon v-if="selectedKeys.has(item.key)" name="check" :size="12"/></span><Icon v-else name="file" :size="15"/><span>{{item.file.name}}</span></component></template><p v-else class="th-file-navigator-empty">{{t(entries.length?'fileNavigatorNoResults':'fileNavigatorEmpty')}}</p></div>
   <template v-if="selecting"><p class="th-file-navigator-hint">{{t('fileNavigatorBatchHint')}}</p><p v-if="error" role="status" class="th-file-navigator-hint">{{error}}</p><div class="th-file-navigator-footer"><label><component :is="'input'" type="checkbox" :checked="all" :disabled="!visibleAvailable.length" @change="toggleAll"/>{{t('fileNavigatorSelectAll')}}</label><component :is="'button'" type="button" class="th-file-navigator-action" :aria-label="t('fileNavigatorDownload')" :disabled="!selectedDownloads.length" @click="download"><Icon name="download" :size="16"/></component><component :is="'button'" type="button" class="th-file-navigator-action" :aria-label="t('fileNavigatorCancel')" @click="selecting=false;selected=[];error=''"><Icon name="close" :size="16"/></component></div></template>
  </div>
 </aside>
</template>
<script setup lang="ts">
import {computed,ref,watch} from 'vue'
import {fileNavigatorEntries,navigatorSelected} from '../../../../packages/demo/conversation/file-navigator'
import type {AttachmentSelection} from '../../../../packages/demo/conversation/attachment-reader'
import type {Snapshot} from '../../../../packages/demo/model'
import {navigatorDownloads,observeNavigatorResize} from '../../../../packages/demo/browser/file-navigator'
import {downloadRecordedFiles,MAX_ARCHIVE_FILES} from '../../../../packages/demo/browser/download'
import {text as t} from '../../../../packages/demo/i18n'
import Icon from '../Icon.uvue'
import '../../../../packages/demo/visual/file-navigator.css'
const props=defineProps<{data:Snapshot;scope:string;selection?:AttachmentSelection;onOpen:(selection:AttachmentSelection)=>void;onClose:()=>void}>()
const query=ref(''),selecting=ref(false),selected=ref<string[]>([]),width=ref(260),error=ref(''),handle=ref<HTMLElement>()
const entries=computed(()=>fileNavigatorEntries(props.data,props.scope)),current=computed(()=>navigatorSelected(entries.value,props.selection)),downloads=computed(()=>navigatorDownloads(entries.value)),available=computed(()=>new Set(downloads.value.map(item=>item.key))),selectedKeys=computed(()=>new Set(selected.value)),visible=computed(()=>entries.value.filter(item=>item.file.name.toLocaleLowerCase().includes(query.value.trim().toLocaleLowerCase()))),visibleAvailable=computed(()=>visible.value.filter(item=>available.value.has(item.key))),selectedDownloads=computed(()=>downloads.value.filter(item=>selectedKeys.value.has(item.key))),all=computed(()=>visibleAvailable.value.length>0&&visibleAvailable.value.every(item=>selectedKeys.value.has(item.key)))
watch(handle,(node,_old,onCleanup)=>{if(node)onCleanup(observeNavigatorResize(node,value=>width.value=value))},{flush:'post'})
function changeQuery(event:Event){query.value=(event.target as HTMLInputElement).value}
function onKey(event:KeyboardEvent){if(event.key==='Escape'){event.preventDefault();event.stopPropagation();if(query.value)query.value='';else props.onClose()}}
function toggle(key:string){const live=selected.value.filter(item=>available.value.has(item));selected.value=live.includes(key)?live.filter(item=>item!==key):live.length<MAX_ARCHIVE_FILES?[...live,key]:live}
function toggleAll(){const keys=new Set(visibleAvailable.value.map(item=>item.key)),live=selected.value.filter(key=>available.value.has(key));selected.value=all.value?live.filter(key=>!keys.has(key)):[...new Set([...live,...keys])].slice(0,MAX_ARCHIVE_FILES)}
function download(){try{downloadRecordedFiles(selectedDownloads.value);error.value=''}catch{error.value=t('fileNavigatorDownloadFailed')}}
</script>
