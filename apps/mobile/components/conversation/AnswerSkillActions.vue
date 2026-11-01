<template>
 <template v-if="view.installed"><span class="th-answer-skill-added"><Icon name="check" :size="14"/>{{t(answerSkillAddedLabel(view.installed.scope))}}</span><div v-if="canTry" class="th-answer-skill-actions"><component :is="'button'" type="button" data-answer-skill-try @click="emit('try')">{{t('answerSkillTry')}}</component></div><label v-if="showToggle" class="th-file-skill-toggle" :title="installedRequired?t('answerSkillRequired'):undefined">{{t('answerSkillEnable')}}<component :is="'input'" type="checkbox" data-answer-skill-enabled :checked="installedEnabled" :disabled="!onToggle||busy||installedRequired" @change="changeEnabled"/></label></template><div v-else-if="onAction" class="th-answer-skill-actions"><component :is="'button'" type="button" :disabled="busy" @click="choose(view.defaultTarget.scope)">{{t(answerSkillActionLabel(view.defaultTarget))}}</component><details v-if="skill.targets.length>1" ref="menu" class="th-answer-skill-menu"><summary :aria-label="t('answerSkillMore')"><Icon name="down" :size="16"/></summary><div><component :is="'button'" v-for="target in skill.targets" :key="target.scope" type="button" :disabled="busy" @click="select(target.scope,$event)">{{t(answerSkillActionLabel(target))}}</component></div></details></div>
 <Teleport to="body"><div v-if="confirm" class="th-memory-mask" @click.self="confirm=undefined"><section ref="dialog" class="th-terminal-dialog" role="dialog" aria-modal="true" :aria-label="t('answerSkillUpdateTitle')" tabindex="-1"><h2>{{t('answerSkillUpdateTitle')}}</h2><p>{{t('answerSkillUpdateHint')}}</p><footer><component :is="'button'" type="button" @click="confirm=undefined">{{t('close')}}</component><component :is="'button'" type="button" data-answer-skill-confirm :disabled="busy" @click="accept">{{t('answerSkillConfirm')}}</component></footer></section></div></Teleport>
</template>
<script setup lang="ts">
import {computed,nextTick,onBeforeUnmount,ref,watch} from 'vue'
import {observeDetailsMenu} from '../../../../packages/demo/browser/details-menu'
import {answerSkillActionLabel,answerSkillAddedLabel,answerSkillView,type AnswerSkill,type SkillScope} from '../../../../packages/demo/conversation/answer-skill'
import {trapDialog} from '../../../../packages/demo/web-ui'
import {text as t} from '../../../../packages/demo/i18n'
import Icon from '../Icon.uvue'
const props=defineProps<{skill:AnswerSkill;onAction?:(scope:SkillScope)=>Promise<boolean|undefined>;onToggle?:(scope:SkillScope,enabled:boolean)=>Promise<boolean|undefined>;showToggle?:boolean;canTry?:boolean}>(),emit=defineEmits<{try:[]}>()
const view=computed(()=>answerSkillView(props.skill)),menu=ref<HTMLDetailsElement>(),dialog=ref<HTMLElement>(),confirm=ref<SkillScope>(),busy=ref(false)
const installedEnabled=computed(()=>view.value.installed?.enabled!==false),installedRequired=computed(()=>!!view.value.installed?.required)
let release:(()=>void)|undefined
watch(menu,(node,_previous,onCleanup)=>{if(node)onCleanup(observeDetailsMenu(node))},{flush:'post'})
watch(confirm,async scope=>{release?.();release=undefined;if(scope){await nextTick();if(confirm.value&&dialog.value)release=trapDialog(dialog.value,()=>{confirm.value=undefined})}})
onBeforeUnmount(()=>release?.())
async function act(scope:SkillScope){if(!props.onAction||busy.value)return;busy.value=true;try{await props.onAction(scope)}finally{busy.value=false}}
async function changeEnabled(event:Event){const installed=view.value.installed;if(!installed||!props.onToggle||busy.value)return;busy.value=true;try{await props.onToggle(installed.scope,(event.target as HTMLInputElement).checked)}finally{busy.value=false}}
function choose(scope:SkillScope){const target=props.skill.targets.find(item=>item.scope===scope);if(!target)return;if(target.installedVersion)confirm.value=scope;else void act(scope)}
function select(scope:SkillScope,event:Event){(event.currentTarget as HTMLElement).closest('details')?.removeAttribute('open');choose(scope)}
function accept(){const scope=confirm.value;confirm.value=undefined;if(scope)void act(scope)}
</script>
