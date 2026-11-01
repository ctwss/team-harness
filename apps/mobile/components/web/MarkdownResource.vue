<template><component :is="'button'" type="button" class="th-inline-resource" :class="{'th-message-image':image}" :data-markdown-resource="resource.kind" :aria-label="t('open')+' '+title" :disabled="resource.kind==='attachment'&&!attachmentReady(resource.file)" @click="emit('open',resource)"><img v-if="url&&!failed" :src="url" :alt="title" @error="failed=true"/><span v-if="image">{{title}}</span><span v-else><slot>{{title}}</slot></span></component></template>
<script setup lang="ts">
import {computed,ref,watch} from 'vue'
import type {MarkdownResource} from '../../../../packages/demo/conversation/markdown-resources'
import {attachmentReady} from '../../../../packages/demo/attachments'
import {localFile} from '../../../../packages/demo/browser/local-files'
import {text as t} from '../../../../packages/demo/i18n'
import '../../../../packages/demo/visual/message-content.css'
const props=defineProps<{resource:MarkdownResource;image?:boolean}>(),emit=defineEmits<{open:[resource:MarkdownResource]}>()
const url=ref(''),failed=ref(false)
const title=computed(()=>props.resource.kind==='attachment'?props.resource.file.name:props.resource.reference.title+' · v'+props.resource.reference.version)
watch(()=>props.image&&props.resource.kind==='attachment'?localFile(props.resource.file):undefined,(file,_,cleanup)=>{failed.value=false;url.value='';if(!file)return;const object=URL.createObjectURL(file);url.value=object;cleanup(()=>URL.revokeObjectURL(object))},{immediate:true})
</script>
