<template>
 <span v-if="label" class="th-file-brief" data-testid="file-brief" :data-file-brief-kind="detail.kind" :data-file-brief-state="detail.kind==='editable'?detail.state:undefined">
  <Icon v-if="detail.kind==='editable'&&detail.state==='saved'" name="check" :size="14"/><component :is="'button'" v-if="detail.kind==='editable'&&detail.state==='outdated'" type="button" data-file-brief-latest :disabled="!brief.latest" :title="!brief.latest?t('fileBriefLatestUnavailable'):undefined" @click="brief.latest&&emit('latest',brief.latest)">{{label}}</component><span v-else class="th-file-brief-label" :title="label">{{label}}</span><span class="th-file-brief-mock">· {{t('fileBriefMock')}}</span>
 </span>
</template>
<script setup lang="ts">
import {computed} from 'vue'
import type {AttachmentSelection} from '../../../../packages/demo/conversation/attachment-reader'
import {fileBriefText,type recordedFileBrief} from '../../../../packages/demo/conversation/file-brief'
import {text as t} from '../../../../packages/demo/i18n'
import Icon from '../Icon.uvue'
import '../../../../packages/demo/visual/file-brief.css'
const props=defineProps<{brief:NonNullable<ReturnType<typeof recordedFileBrief>>}>(),emit=defineEmits<{latest:[target:AttachmentSelection]}>()
const detail=computed(()=>props.brief.record.detail),label=computed(()=>fileBriefText(detail.value))
</script>
