<template>
 <div class="th-cascade-list" data-testid="job-panel-list" tabindex="-1">
  <p v-if="!running.length&&!finished.length" class="th-cascade-empty">{{t('jobListEmpty')}}</p>
  <section v-for="section in sections" :key="section.title" class="th-cascade-section"><h3>{{section.title}} <span>{{section.items.length}}</span></h3><div>
   <div v-for="entry in section.items" :key="entry.key" class="th-cascade-entry" :data-cascade-entry="entry.item.id">
    <div class="th-cascade-heading"><component :is="'button'" type="button" class="th-cascade-main" data-testid="job-list-entry" :aria-expanded="entry.item.type==='job-group'?isExpanded(entry,section.active&&section.items[0]?.key===entry.key):undefined" @click="open(entry,section.active&&section.items[0]?.key===entry.key,$event.currentTarget)">
     <Icon :name="entry.item.type==='job'&&entry.item.kind==='exec'?'terminal':'subagents'" :size="18"/><span class="th-cascade-title"><span :title="entry.item.title">{{entry.item.title}}</span><small v-if="entry.item.type==='job'&&entry.item.durationSeconds!==undefined">{{compactWorkDuration(entry.item.durationSeconds)}}</small></span><span class="th-cascade-status"><JobStatusIcon :status="status(entry)"/> {{t(jobStatusWord(status(entry)))}}</span><span v-if="entry.item.type==='job-group'" class="th-cascade-chevron" :data-expanded="isExpanded(entry,section.active&&section.items[0]?.key===entry.key)"><Icon name="down" :size="16"/></span>
    </component><component :is="'button'" v-if="canStop(entry)" type="button" class="th-group-stop" data-testid="job-list-stop" :aria-label="t(entry.item.type==='job'?'childStop':'jobGroupStop')" :disabled="stopping===entry.key" @click="stop(entry)"><span v-if="stopping===entry.key" class="th-spinning"><Icon name="loader" :size="16"/></span><svg v-else width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="5" width="14" height="14" rx="3" fill="currentColor"/></svg></component></div>
    <div v-if="entry.item.type==='job-group'&&isExpanded(entry,section.active&&section.items[0]?.key===entry.key)" class="th-cascade-body"><JobGroupDetail :detail="{task:entry.task,item:entry.item}" :allow-retry="canChange(entry)" @retry="retry(entry)" @open="(id:string|undefined,trigger:EventTarget|null)=>emit('open',entry,id,trigger)"/></div>
   </div>
  </div></section>
 </div>
</template>
<script setup lang="ts">
import {computed,reactive,ref} from 'vue'
import {jobPanelStopAction,type JobPanelEntry} from '../../../../packages/demo/conversation/job-panel'
import type {WorkCardAction} from '../../../../packages/demo/conversation/work-card-action'
import {jobStatusWord} from '../../../../packages/demo/conversation/job-status'
import {jobGroupStatus} from '../../../../packages/demo/conversation/work-trace'
import {compactWorkDuration} from '../../../../packages/demo/conversation/presentation'
import {text as t} from '../../../../packages/demo/i18n'
import Icon from '../Icon.uvue'
import JobStatusIcon from './JobStatusIcon.vue'
import JobGroupDetail from './JobGroupDetail.vue'
const props=defineProps<{running:JobPanelEntry[];finished:JobPanelEntry[];canChange:(entry:JobPanelEntry)=>boolean;onChange:(entry:JobPanelEntry,action:WorkCardAction)=>Promise<boolean|undefined>}>()
const emit=defineEmits<{open:[entry:JobPanelEntry,id:string|undefined,trigger:EventTarget|null]}>()
const sections=computed(()=>[{title:t('jobRunning'),items:props.running,active:true},{title:t('jobFinished'),items:props.finished,active:false}].filter(section=>section.items.length))
const expanded=reactive<Record<string,boolean>>({}),stopping=ref('')
function isExpanded(entry:JobPanelEntry,initial:boolean){return expanded[entry.key]??initial}
function status(entry:JobPanelEntry){return entry.item.type==='job'?entry.item.status:jobGroupStatus(entry.item)}
function open(entry:JobPanelEntry,initial:boolean,trigger:EventTarget|null){if(entry.item.type==='job-group')expanded[entry.key]=!isExpanded(entry,initial);else emit('open',entry,undefined,trigger)}
function canStop(entry:JobPanelEntry){return props.canChange(entry)&&!!jobPanelStopAction(entry)}
async function stop(entry:JobPanelEntry){const action=props.canChange(entry)?jobPanelStopAction(entry):undefined;if(stopping.value||!action)return;stopping.value=entry.key;try{await props.onChange(entry,action)}finally{stopping.value=''}}
function retry(entry:JobPanelEntry){if(entry.item.type==='job-group'&&props.canChange(entry))void props.onChange(entry,{kind:'job-group',childId:entry.item.id,command:'retry'})}
</script>
