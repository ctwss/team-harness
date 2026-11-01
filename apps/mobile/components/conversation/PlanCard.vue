<template><section ref="root" tabindex="-1" class="th-plan-card" data-testid="plan-card" :data-plan-id="eventId" :data-plan-status="output.status"><header><Icon name="tasks" :size="16"/><strong>{{output.title||t('planCardTitle')}}</strong><small>{{t(toolState==='failed'?'planCardFailed':toolState==='stopped'?'planCardStopped':planStatusWord(output.status))}}</small></header><p v-if="output.error" role="status">{{output.error}}</p><div class="th-plan-toolbar"><component :is="'button'" v-if="editable" type="button" data-plan-edit @click="editing=!editing">{{t(editing?'planCardRead':'planCardEdit')}}</component><component :is="'button'" v-if="canOpen" type="button" data-plan-open @click="emit('open',$event.currentTarget)">{{t('planCardPreview')}}</component><component :is="'button'" type="button" data-plan-copy :disabled="!output.content" @click="copy">{{t(copied?'chatCopied':'planCardCopy')}}</component><component :is="'button'" type="button" data-plan-download :disabled="!output.content" @click="downloadPlanText(output.content,output.path)">{{t('planCardDownload')}}</component></div><PlanEditor v-if="showEditor" :content="output.content" @change="edit"/><div v-else class="th-plan-body" :data-plan-expanded="expanded||undefined"><div ref="measure" class="th-plan-measure"><MarkdownBody :source="output.content" variant="chat"/></div></div><component :is="'button'" v-if="!showEditor&&long" type="button" class="th-plan-expand" data-plan-expand :aria-expanded="expanded" @click="expanded=!expanded">{{t(expanded?'planCardCollapse':'planCardExpand')}}</component><small class="th-plan-mock">{{t('planCardMock')}}</small><template v-if="output.status==='pending'&&!toolState"><div v-if="editable" class="th-plan-actions"><component :is="'button'" type="button" data-plan-decision="cancel" :disabled="busy" @click="decide('cancel')">{{t('planCardCancel')}}</component><component :is="'button'" type="button" data-plan-decision="accept" :disabled="busy||!output.content.trim()" @click="decide('accept')">{{t('planCardAccept')}}</component></div><p v-else>{{t('planCardInactive')}}</p></template></section></template>
<script setup lang="ts">
import {computed,ref,watch} from 'vue'
import type {PlanOutput} from '../../../../packages/demo/conversation/plan-card'
import {planStatusWord} from '../../../../packages/demo/conversation/plan-card'
import type {WorkCardHandler} from '../../../../packages/demo/conversation/work-card-action'
import {downloadPlanText} from '../../../../packages/demo/browser/download'
import {observePlanOverflow} from '../../../../packages/demo/browser/plan-overflow'
import {copyBrowserText} from '../../../../packages/demo/web-ui'
import {text as t} from '../../../../packages/demo/i18n'
import MarkdownBody from '../web/MarkdownBody.vue'
import Icon from '../Icon.uvue'
import PlanEditor from './PlanEditor.vue'
const props=defineProps<{eventId:string;output:PlanOutput;toolState?:'failed'|'stopped';onAction?:WorkCardHandler;canOpen?:boolean}>(),emit=defineEmits<{open:[trigger:EventTarget|null]}>()
const editing=ref(false),expanded=ref(false),busy=ref(false),copied=ref(false),long=ref(false),root=ref<HTMLElement>(),measure=ref<HTMLElement>()
const editable=computed(()=>!!props.onAction&&!props.toolState&&props.output.status==='pending'),showEditor=computed(()=>editing.value&&editable.value)
watch(measure,(node,_previous,onCleanup)=>{if(node)onCleanup(observePlanOverflow(node,value=>{long.value=value}))},{flush:'post'})
function edit(content:string){copied.value=false;if(editable.value)void props.onAction?.(props.eventId,{kind:'plan',childId:props.eventId,command:{kind:'edit',content}})}
async function decide(decision:'accept'|'cancel'){if(!editable.value||busy.value||!props.onAction)return;busy.value=true;try{if(await props.onAction(props.eventId,{kind:'plan',childId:props.eventId,command:{kind:'decide',decision}}))requestAnimationFrame(()=>root.value?.focus({preventScroll:true}))}finally{busy.value=false}}
async function copy(){copied.value=await copyBrowserText(props.output.content)}
</script>
