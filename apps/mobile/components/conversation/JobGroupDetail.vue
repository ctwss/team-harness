<template>
 <section :id="id" tabindex="-1" :aria-label="item.title" class="th-job-board" data-testid="job-group-detail" :data-virtual="item.jobs.length>60||undefined">
  <header><Icon name="subagents" :size="16"/><strong>{{item.title}}</strong><small>{{counts.done}} / {{counts.total}}</small><small v-if="counts.failed" class="th-job-group-failed">{{t('jobGroupFailed').replace('{count}',String(counts.failed))}}</small><component :is="'button'" v-if="onStop&&jobGroupCanStop(item)" type="button" class="th-group-stop" data-testid="job-group-stop" :aria-label="t('jobGroupStop')" :title="t('jobGroupStop')" :disabled="stopping" @click="stop"><span v-if="stopping" class="th-spinning"><Icon name="loader" :size="16"/></span><svg v-else width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="5" width="14" height="14" rx="3" fill="currentColor"/></svg></component></header>
  <p v-if="item.loadState" role="status">{{t(item.loadState==='loading'?'jobGroupLoading':'jobGroupLoadFailed')}} <component :is="'button'" v-if="item.loadState==='error'" type="button" class="th-job-group-retry" :disabled="!allowRetry" @click="emit('retry')">{{t('jobGroupRetry')}}</component></p>
  <p v-if="!item.jobs.length&&!item.loadState">{{t('jobGroupEmpty')}}</p>
  <div v-if="item.jobs.length" ref="tableScroll" class="th-job-table-scroll" @scroll="onScroll"><table :aria-label="item.title" :aria-rowcount="item.jobs.length+1"><thead><tr><th>#</th><th>{{t('jobGroupTask')}}</th><th v-for="column in columns??[t('jobGroupResult')]" :key="column">{{column}}</th><th>{{t('jobGroupDuration')}}</th></tr></thead><tbody>
   <tr v-if="range.top" aria-hidden="true" class="th-job-table-spacer"><td :colspan="3+(columns?.length??1)" :style="{height:range.top+'px'}"/></tr>
   <tr v-for="(job,index) in item.jobs.slice(range.start,range.end)" :key="job.id" :aria-rowindex="range.start+index+2" :data-job-row="job.id" @click="emit('open',job.id,$event.currentTarget)"><td>{{range.start+index+1}}</td><td><component :is="'button'" type="button" class="th-job-table-open" :title="job.title" @click.stop="emit('open',job.id,$event.currentTarget)"><Icon :name="job.kind==='agent'?'subagents':'terminal'" :size="16"/><span>{{job.title}}</span><i :data-status="job.status" :title="t(jobStatusWord(job.status))"><JobStatusIcon :status="job.status"/></i></component></td><td v-for="(cell,cellIndex) in jobTableCells(job,columns)" :key="columns?.[cellIndex]??'result'" :title="cell.hint?t(cell.hint==='too-large'?'jobGroupTooLarge':'jobGroupTruncated'):cell.text"><span>{{cell.text}}</span><sup v-if="cell.hint" :aria-label="t(cell.hint==='too-large'?'jobGroupTooLarge':'jobGroupTruncated')">*</sup></td><td>{{job.durationSeconds===undefined?'—':compactWorkDuration(job.durationSeconds)}}</td></tr>
   <tr v-if="range.bottom" aria-hidden="true" class="th-job-table-spacer"><td :colspan="3+(columns?.length??1)" :style="{height:range.bottom+'px'}"/></tr>
  </tbody></table></div>
 </section>
</template>
<script setup lang="ts">
import {computed,getCurrentInstance,nextTick,ref,watch} from 'vue'
import type {jobGroupDetail} from '../../../../packages/demo/conversation/job-detail'
import {jobTableCells,jobTableColumns,jobTableWindow} from '../../../../packages/demo/conversation/job-group-table'
import {compactWorkDuration} from '../../../../packages/demo/conversation/presentation'
import {jobGroupCounts,jobStatusWord} from '../../../../packages/demo/conversation/work-trace'
import {jobGroupCanStop} from '../../../../packages/demo/conversation/job-status'
import {text as t} from '../../../../packages/demo/i18n'
import Icon from '../Icon.uvue'
import JobStatusIcon from './JobStatusIcon.vue'
const props=withDefaults(defineProps<{detail:NonNullable<ReturnType<typeof jobGroupDetail>>;allowRetry?:boolean;onStop?:()=>Promise<boolean|undefined>;visible?:boolean}>(),{visible:true})
const emit=defineEmits<{open:[id:string,trigger:EventTarget|null];retry:[]}>()
const scroll=ref(0),tableScroll=ref<HTMLElement|null>(null),item=computed(()=>props.detail.item),counts=computed(()=>jobGroupCounts(item.value)),columns=computed(()=>jobTableColumns(item.value.jobs)),range=computed(()=>jobTableWindow(item.value.jobs.length,scroll.value))
watch(()=>props.visible,async visible=>{if(visible){await nextTick();if(tableScroll.value)tableScroll.value.scrollTop=scroll.value}},{flush:'post'})
const id='job-group-'+getCurrentInstance()!.uid,stopping=ref(false)
async function stop(){if(!props.onStop||stopping.value)return;stopping.value=true;try{if(await props.onStop()){await nextTick();document.getElementById(id)?.focus({preventScroll:true})}}finally{stopping.value=false}}
function onScroll(event:Event){scroll.value=(event.currentTarget as HTMLElement).scrollTop}
</script>
