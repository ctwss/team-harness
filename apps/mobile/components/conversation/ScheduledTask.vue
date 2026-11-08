<template>
 <section class="th-schedule-card" data-testid="scheduled-task" :data-schedule-id="eventId" :data-schedule-status="output.snapshot?.status??'unavailable'">
  <header><component :is="'button'" type="button" class="th-schedule-title" :disabled="!canOpen||!canManageSchedule(output)" :aria-label="t('scheduleOpen')+' · '+output.name" @click="emit('open',$event.currentTarget)"><Icon name="tasks" :size="16"/><strong>{{output.name}}</strong><small v-if="output.snapshot?.status==='paused'">{{t('schedulePaused')}}</small><small v-if="output.snapshot?.status==='deleted'">{{t('scheduleDeleted')}}</small></component>
   <details v-if="available" ref="menu" class="th-schedule-menu"><summary :aria-label="t('scheduleActions')">···</summary><div role="menu"><component :is="'button'" type="button" role="menuitem" data-schedule-pause @click="closeMenu();perform({kind:output.snapshot?.status==='active'?'pause':'resume'})">{{t(output.snapshot?.status==='active'?'schedulePause':'scheduleResume')}}</component><component :is="'button'" type="button" role="menuitem" data-schedule-test :disabled="busy" @click="closeMenu();perform({kind:'test-run'})">{{t('scheduleTestRun')}}</component><component :is="'button'" type="button" role="menuitem" data-schedule-edit @click="closeMenu();edit()">{{t('scheduleEdit')}}</component><component :is="'button'" type="button" role="menuitem" data-schedule-delete @click="closeMenu();dialog='delete'">{{t('scheduleDelete')}}</component><span>{{t('scheduleUnavailable')}}</span></div></details></header>
  <template v-if="!compact"><p>{{output.detail}}</p><dl v-if="output.snapshot"><div><dt>{{t('scheduleRepeat')}}</dt><dd>{{output.snapshot.repeat||t('scheduleUnknown')}}</dd></div><div><dt>{{t('scheduleNext')}}</dt><dd>{{output.snapshot.nextRun||t('scheduleUnknown')}}{{output.snapshot.nextRun&&output.snapshot.timezone?' ('+output.snapshot.timezone+')':''}}</dd></div></dl><div v-if="available" class="th-schedule-auto"><label data-schedule-auto-label><span>{{t('scheduleAuto')}}</span><component :is="'input'" data-schedule-auto type="checkbox" :checked="output.snapshot?.autoApprove" :disabled="busy" @change="changeAuto"/></label><small>{{t('scheduleAutoHint')}}</small></div></template>
  <small v-if="output.snapshot?.testRunRequested" class="th-schedule-mock" role="status" data-schedule-test-status>{{t('scheduleTestRequested')}}</small><small class="th-schedule-mock">{{t('scheduleMock')}}</small>
 </section>
 <Teleport to="body"><div v-if="dialog" class="th-memory-mask" @click.self="dialog=null"><section ref="dialogElement" class="th-schedule-dialog" role="dialog" aria-modal="true" :aria-label="t(dialog==='edit'?'scheduleEdit':'scheduleDeleteConfirm')" tabindex="-1"><h2>{{t(dialog==='edit'?'scheduleEdit':'scheduleDeleteConfirm')}}</h2><p>{{t('scheduleMock')}}</p>
  <div v-if="dialog==='edit'" class="th-schedule-fields"><component :is="'label'" v-for="key in fields" :key="key" data-schedule-field-row>{{t(key==='name'?'scheduleName':key==='detail'?'scheduleDetail':key==='repeat'?'scheduleRepeat':'scheduleTimezone')}}<component :is="'input'" :data-schedule-field="key" :maxlength="key==='detail'?4000:key==='timezone'?200:500" :value="draft[key]" @input="setField(key,$event)"/></component></div>
  <div class="th-schedule-dialog-actions"><component :is="'button'" type="button" @click="dialog=null">{{t('scheduleCancel')}}</component><component :is="'button'" v-if="dialog==='edit'" type="button" data-schedule-save :disabled="busy||!draft.name.trim()" @click="perform({kind:'edit',...draft})">{{t('scheduleSave')}}</component><component :is="'button'" v-else type="button" data-schedule-confirm-delete :disabled="busy" @click="perform({kind:'delete'})">{{t('scheduleDelete')}}</component></div>
 </section></div></Teleport>
</template>
<script setup lang="ts">
import {computed,nextTick,onBeforeUnmount,ref,watch} from 'vue'
import {canManageSchedule,type ScheduleCommand,type ScheduleOutput} from '../../../../packages/demo/conversation/scheduled-task'
import {observeDetailsMenu} from '../../../../packages/demo/browser/details-menu'
import type {WorkCardHandler} from '../../../../packages/demo/conversation/work-card-action'
import {trapDialog} from '../../../../packages/demo/web-ui'
import {text as t} from '../../../../packages/demo/i18n'
import Icon from '../Icon.uvue'
const props=defineProps<{eventId:string;output:ScheduleOutput;compact?:boolean;canOpen?:boolean;onAction?:WorkCardHandler}>()
const emit=defineEmits<{open:[trigger:EventTarget|null]}>()
const fields=['name','detail','repeat','timezone'] as const
const available=computed(()=>canManageSchedule(props.output)&&!!props.onAction),menu=ref<HTMLDetailsElement>(),dialogElement=ref<HTMLElement>()
const dialog=ref<'edit'|'delete'|null>(null),busy=ref(false),draft=ref({name:'',detail:'',repeat:'',timezone:''})
watch(menu,(node,_,onCleanup)=>{if(node)onCleanup(observeDetailsMenu(node))},{flush:'post'})
let release:(()=>void)|undefined
watch(dialog,async value=>{release?.();release=undefined;if(value){await nextTick();if(dialog.value&&dialogElement.value){release=trapDialog(dialogElement.value,()=>{dialog.value=null});dialogElement.value.querySelector<HTMLElement>('input:not(:disabled),button:not(:disabled)')?.focus({preventScroll:true})}}})
onBeforeUnmount(()=>release?.())
function closeMenu(){if(menu.value)menu.value.open=false}
function edit(){draft.value={name:props.output.name,detail:props.output.detail,repeat:props.output.snapshot?.repeat??'',timezone:props.output.snapshot?.timezone??''};dialog.value='edit'}
function setField(key:typeof fields[number],event:Event){draft.value={...draft.value,[key]:(event.target as HTMLInputElement).value}}
function changeAuto(event:Event){void perform({kind:'auto-approve',enabled:(event.target as HTMLInputElement).checked})}
async function perform(command:ScheduleCommand){if(!available.value||busy.value)return;busy.value=true;try{if(await props.onAction!(props.eventId,{kind:'schedule',childId:props.eventId,command}))dialog.value=null}finally{busy.value=false}}
</script>
