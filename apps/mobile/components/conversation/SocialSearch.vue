<template><section class="th-social-search" :data-social-id="event.id" :data-social-state="status"><component :is="'button'" type="button" class="th-social-heading" :disabled="status!=='ready'" :aria-expanded="status==='ready'?open:undefined" @click="emit('inspect');open=!open"><Icon :name="event.source==='creator-search'?'team':'search'" :size="16"/><strong>{{t(event.source==='creator-search'?'socialCreators':'socialHashtag')}} · {{event.query}}</strong><span>{{status==='loading'?t('socialLoading'):status==='stopped'?t('socialStopped'):status==='failed'?event.error||t('socialFailed'):status==='empty'?t('socialEmpty'):t('socialCount').replace('{count}',String(event.total??event.results.length))}}</span><Icon v-if="status==='ready'" :name="open?'down':'chevron'" :size="15"/></component><small class="th-social-mock">{{t('socialMock')}}</small>
 <ul v-if="status==='ready'&&open"><li v-for="result in event.results" :key="result.id"><div><strong>{{result.name}}</strong><small v-if="result.metrics">{{result.metrics}}</small><p v-if="result.description">{{result.description}}</p></div><div class="th-social-actions"><component :is="'button'" v-if="result.media" type="button" :data-social-media="result.id" @click="emit('inspect');emit('resource',{kind:'attachment',file:result.media})">{{t('socialViewMedia')}}</component><component :is="'button'" v-if="event.source==='creator-search'&&result.contact" type="button" :data-social-contact="result.id" @click="draft(result.id,result.contact)">{{t('socialDraft')}}</component></div></li></ul></section></template>
<script setup lang="ts">
import {computed,ref} from 'vue'
import {applySuggestion} from '../../../../packages/demo/composer-suggestion'
import {socialSearchState,type SocialSearchEvent} from '../../../../packages/demo/conversation/social-search'
import type {WorkTraceState} from '../../../../packages/demo/conversation/work-trace'
import type {MarkdownResource} from '../../../../packages/demo/conversation/markdown-resources'
import {text as t} from '../../../../packages/demo/i18n'
import Icon from '../Icon.uvue'
const props=defineProps<{event:SocialSearchEvent;state:WorkTraceState}>(),emit=defineEmits<{inspect:[];resource:[value:MarkdownResource]}>(),open=ref(false),status=computed(()=>socialSearchState(props.event,props.state))
function draft(id:string,contact:string){emit('inspect');applySuggestion('social:'+props.event.id+':'+id,t('socialDraftPrompt').replace('{contact}',contact))}
</script>
