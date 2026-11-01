<template><section class="th-archive-preview th-archive-mobile" data-testid="attachment-reader-body" data-archive-preview>
 <p v-if="!raw">{{t('mediaUnavailable')}}</p><p v-else-if="failed" role="alert">{{t('archiveInvalid')}}</p><p v-else-if="!data" role="status">{{t('archiveLoading')}}</p><template v-else>
  <component :is="'button'" ref="treeToggle" type="button" class="th-archive-tree-toggle" data-archive-tree-toggle :aria-expanded="treeOpen" @click="treeOpen=!treeOpen">{{t('archiveFiles')}} <Icon name="down" :size="16"/></component>
  <nav v-if="treeOpen" class="th-archive-tree" data-archive-tree :aria-label="t('archiveFiles')"><p v-if="!data.tree.length">{{t('archiveEmpty')}}</p><component :is="'button'" v-for="{node,depth} in rows" :key="node.path" type="button" :style="{paddingInlineStart:(8+depth*14)+'px'}" :data-archive-toggle="node.directory?node.path:undefined" :data-archive-entry="!node.directory?node.path:undefined" :aria-expanded="node.directory?expanded.has(node.path):undefined" :aria-current="!node.directory&&selected===node.path?'true':undefined" @click="select(node)"><Icon :name="node.directory?'folder':'file'" :size="16"/><span>{{node.name}}</span></component><small v-if="data.truncated||data.skipped>0">{{t('archiveSkipped')}}</small></nav>
  <div class="th-archive-content" data-archive-content><p v-if="!selected">{{t('archiveSelect')}}</p><p v-else-if="!preview||preview.kind==='loading'" role="status">{{t('archiveLoading')}}</p><p v-else-if="preview.kind==='error'" role="alert">{{preview.message}}</p><pre v-else-if="preview.kind==='text'">{{preview.text}}</pre><img v-else :src="preview.url" :alt="selected" @error="preview={kind:'error',message:t('archiveImageInvalid')}"/></div><small class="th-archive-local">{{t('archiveLocal')}}</small>
 </template>
</section></template>
<script setup lang="ts">
import {computed,nextTick,ref,shallowRef,watch} from 'vue'
import type {ChatAttachment} from '../../../../packages/demo/attachments'
import {localFile} from '../../../../packages/demo/browser/local-files'
import type {ArchiveNode,ArchivePreview as ArchiveData} from '../../../../packages/demo/browser/archive-preview'
import {visibleArchiveNodes} from '../../../../packages/demo/browser/archive-tree'
import {text as t} from '../../../../packages/demo/i18n'
import Icon from '../Icon.uvue'
type Preview={kind:'text';text:string}|{kind:'image';url:string}|{kind:'error';message:string}|{kind:'loading'}
const props=defineProps<{file:ChatAttachment}>(),raw=computed(()=>localFile(props.file)),source=shallowRef<{file:File;data?:ArchiveData;failed?:boolean}>(),expanded=ref(new Set<string>()),selected=ref<string>(),preview=ref<Preview>(),treeOpen=ref(true),treeToggle=ref<HTMLElement>()
const data=computed(()=>source.value?.file===raw.value?source.value?.data:undefined),failed=computed(()=>source.value?.file===raw.value&&!!source.value?.failed)
const rows=computed(()=>data.value?visibleArchiveNodes(data.value.tree,expanded.value):[])
watch(raw,(file,_,cleanup)=>{let active=true;source.value=file?{file}:undefined;selected.value=undefined;preview.value=undefined;expanded.value=new Set();treeOpen.value=true;cleanup(()=>{active=false});if(file)void import('../../../../packages/demo/browser/archive-preview').then(module=>active?module.openArchive(file):undefined).then(value=>{if(active&&value)source.value={file,data:value}}).catch(()=>{if(active)source.value={file,failed:true}})},{immediate:true})
watch([data,selected],([archive,path],_,cleanup)=>{let active=true,url:string|undefined;const abort=new AbortController();cleanup(()=>{active=false;abort.abort();if(url)URL.revokeObjectURL(url)});if(!archive||!path){preview.value=undefined;return}preview.value={kind:'loading'};void archive.read(path,abort.signal).then(value=>{if(!active)return;if(value.kind==='image'){url=URL.createObjectURL(value.blob);preview.value={kind:'image',url}}else preview.value=value}).catch(error=>{if(active)preview.value={kind:'error',message:error instanceof Error?error.message:t('archiveInvalid')}})},{immediate:true})
async function select(node:ArchiveNode){if(node.directory){const next=new Set(expanded.value);next.has(node.path)?next.delete(node.path):next.add(node.path);expanded.value=next;return}selected.value=node.path;treeOpen.value=false;await nextTick();treeToggle.value?.focus({preventScroll:true})}
</script>
