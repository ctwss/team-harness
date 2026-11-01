<template><section class="th-latex-reader" data-testid="attachment-reader-body"><div class="th-latex-toolbar" role="group" :aria-label="t('latexModes')"><component :is="'button'" type="button" data-latex-mode="preview" :aria-pressed="mode==='preview'" @click="mode='preview'">{{t('htmlPreview')}}</component><component :is="'button'" type="button" data-latex-mode="source" :aria-pressed="mode==='source'" @click="mode='source'">{{t('htmlSource')}}</component></div><template v-if="file.excerpt"><div v-if="mode==='source'" data-testid="latex-source"><CodePreview :content="file.excerpt"/></div><div v-else data-testid="latex-preview"><MarkdownBody :source="latexPreviewMarkdown(file.excerpt)"/></div></template><p v-else>{{t('attachmentMetadata')}}</p><small>{{t('latexApproximation')}}</small></section></template>
<script setup lang="ts">
import {ref} from 'vue'
import type {ChatAttachment} from '../../../../packages/demo/attachments'
import {latexPreviewMarkdown} from '../../../../packages/demo/conversation/latex-preview'
import {text as t} from '../../../../packages/demo/i18n'
import CodePreview from './CodePreview.vue'
import MarkdownBody from './MarkdownBody.vue'
defineProps<{file:ChatAttachment}>()
const mode=ref<'preview'|'source'>('preview')
</script>
