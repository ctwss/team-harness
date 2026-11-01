<template>
 <section v-if="detail" class="th-answer-link-workspace" data-testid="workspace-answer-link"><header><Icon name="browser" :size="18"/><strong>{{detail.link.title}}</strong></header><div class="th-answer-link-location">{{detail.link.url}}</div><p v-if="detail.link.simulated">{{t('answerLinkMockHint')}}</p><template v-if="preview?.status==='ready'&&broken!==preview.image"><img class="th-answer-link-workspace-image" :src="preview.image" :alt="t('answerLinkPreviewScreenshot')" @error="broken=preview.image"/><p>{{t('answerLinkPreviewScreenshot')}}</p></template><div v-else class="th-answer-link-workspace-empty">{{t(preview?.status==='loading'?'answerLinkPreviewLoading':preview?.status==='ready'?'answerLinkPreviewFailed':'answerLinkWorkspaceUnavailable')}}</div><a v-if="answerLinkView(detail.link,false).canVisit" :href="detail.link.url" target="_blank" rel="noopener noreferrer">{{t('answerLinkVisit')}} <Icon name="external" :size="14"/></a></section>
 <p v-else role="status">{{t('toolUnavailable')}}</p>
</template>
<script setup lang="ts">
import {computed,ref} from 'vue'
import {answerLinkView} from '../../../../packages/demo/conversation/answer-link'
import type {answerLinkDetail} from '../../../../packages/demo/conversation/answer-link-reader'
import {text as t} from '../../../../packages/demo/i18n'
import Icon from '../Icon.uvue'
const props=defineProps<{detail:ReturnType<typeof answerLinkDetail>}>(),broken=ref('')
const preview=computed(()=>props.detail?.link.kind==='deploy'?props.detail.link.preview:undefined)
</script>
