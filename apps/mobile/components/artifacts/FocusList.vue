<template><section class="th-focus-preview" data-testid="focus-preview" :data-focus-release="release">
 <div class="th-focus-heading"><div><small>LOCAL DEMO</small><h2>专注清单</h2><p>把今天的事情一件件完成。</p></div><span>✳</span></div>
 <component :is="'form'" class="th-focus-form" @submit.prevent="add"><component :is="'label'" class="th-focus-label" :for="'focus-input-'+scope">添加任务</component><component :is="'input'" class="th-focus-input" :id="'focus-input-'+scope" :value="draft" data-testid="focus-input" :disabled="mini" maxlength="160" placeholder="接下来想完成什么？" @input="draft=($event.target as HTMLInputElement).value"/><component :is="'button'" class="th-focus-button th-focus-add" type="submit" data-testid="focus-add" :disabled="mini||!draft.trim()">添加</component></component>
 <div class="th-focus-filters" role="group" aria-label="筛选任务"><component :is="'button'" v-for="filter in filters" :key="filter" class="th-focus-button th-focus-filter" type="button" :disabled="mini" :data-focus-filter="filter" :aria-pressed="state.filter===filter" @click="apply({type:'filter',filter})">{{focusFilterLabel(filter,open,state.items.length,release,!!recordedCounts)}}</component></div>
 <div class="th-focus-items"><div v-for="item in visible" :key="item.id" class="th-focus-item" :data-focus-item="item.id"><component :is="'label'" class="th-focus-item-label"><component :is="'input'" type="checkbox" :disabled="mini" :checked="item.done" @change="apply({type:'toggle',id:item.id})"/><span :data-done="item.done">{{item.title}}</span></component><component :is="'button'" class="th-focus-button th-focus-delete" type="button" :disabled="mini" :aria-label="'删除 '+item.title" @click="apply({type:'remove',id:item.id})">×</component></div><p v-if="!visible.length">还没有任务，先添加一件吧。</p></div>
 <section class="th-focus-timer" aria-label="专注计时"><div><strong>专注计时</strong><small>25 分钟番茄钟</small></div><output class="th-focus-clock" data-testid="focus-timer" aria-live="off">{{String(Math.floor(seconds/60)).padStart(2,'0')}}:{{String(seconds%60).padStart(2,'0')}}</output><div class="th-focus-timer-actions"><component :is="'button'" class="th-focus-button th-focus-add" type="button" data-testid="focus-timer-toggle" :disabled="mini||seconds===0" @click="toggleTimer">{{running?'暂停':'开始专注'}}</component><component :is="'button'" class="th-focus-button th-focus-filter" type="button" :disabled="mini" @click="resetTimer">重置</component></div><component :is="'label'" class="th-focus-timer-label">关联任务<component :is="'select'" class="th-focus-timer-select" :value="state.timer.itemId??''" :disabled="mini" data-testid="focus-timer-task" @change="linkTimer"><component :is="'option'" value="">不关联</component><component :is="'option'" v-for="item in state.items" :key="item.id" :value="item.id">{{item.title}}</component></component></component></section>
 <small class="th-focus-footer">本地演示 · 数据保存在当前浏览器</small>
</section></template>
<script setup lang="ts">
import {computed,onUnmounted,ref,watch} from 'vue'
import {changeFocusList,focusFilterLabel,focusSeconds,loadFocusList,saveFocusList,type FocusAction,type FocusList} from '../../../../packages/demo/artifacts/focus-list'
const props=defineProps<{scope:string;release:1|2;mini:boolean;recordedCounts?:boolean}>()
const state=ref(loadFocusList(localStorage,props.scope)),draft=ref(''),clock=ref(Date.now()),filters:FocusList['filter'][]=['all','open','done']
const open=computed(()=>state.value.items.filter(item=>!item.done).length)
const visible=computed(()=>state.value.items.filter(item=>state.value.filter==='all'||(state.value.filter==='open'?!item.done:item.done)))
const seconds=computed(()=>focusSeconds(state.value,clock.value)),running=computed(()=>state.value.timer.endsAt!==undefined&&seconds.value>0)
let interval:ReturnType<typeof setInterval>|undefined
watch(()=>state.value.timer.endsAt,value=>{if(interval)clearInterval(interval);interval=undefined;if(value===undefined||value<=Date.now())return;interval=setInterval(()=>{clock.value=Date.now();if(clock.value>=value&&interval){clearInterval(interval);interval=undefined}},1000)},{immediate:true})
onUnmounted(()=>{if(interval)clearInterval(interval)})
function apply(action:FocusAction){state.value=changeFocusList(state.value,action);saveFocusList(localStorage,props.scope,state.value)}
function add(){if(draft.value.trim()){apply({type:'add',title:draft.value});draft.value=''}}
function toggleTimer(){const now=Date.now();clock.value=now;apply({type:running.value?'timer-pause':'timer-start',now})}
function resetTimer(){const now=Date.now();clock.value=now;apply({type:'timer-reset',now})}
function linkTimer(event:Event){const value=(event.target as HTMLSelectElement).value;apply({type:'timer-link',id:value?Number(value):undefined})}
</script>
