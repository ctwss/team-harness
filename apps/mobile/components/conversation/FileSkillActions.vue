<template>
 <div v-if="detail" class="th-file-skill-actions" data-testid="file-skill-actions">
  <span class="th-file-skill-scope">{{t('answerSkillKind')}} · {{detail.skill.name}} · {{detail.skill.version}}</span>
  <AnswerSkillActions :skill="detail.skill" :on-action="detail.actionEventId?act:undefined" :on-toggle="detail.actionEventId?toggle:undefined" :show-toggle="true" :can-try="true" @try="trySkill"/>
  <small>{{t('answerSkillMock')}}</small>
 </div>
</template>
<script setup lang="ts">
import type {AnswerSkill,SkillScope} from '../../../../packages/demo/conversation/answer-skill'
import type {answerSkillReader} from '../../../../packages/demo/conversation/answer-skill-reader'
import {text as t} from '../../../../packages/demo/i18n'
import AnswerSkillActions from './AnswerSkillActions.vue'
const props=defineProps<{detail?:ReturnType<typeof answerSkillReader>;onAction:(taskId:string,attempt:number,eventId:string,blockId:string,target:SkillScope,enabled?:boolean)=>Promise<boolean|undefined>;onTry:(skill:AnswerSkill)=>void}>()
function act(target:SkillScope){const value=props.detail;return value?.actionEventId?props.onAction(value.task.id,value.task.attempt,value.actionEventId,value.blockId,target):Promise.resolve(undefined)}
function toggle(target:SkillScope,enabled:boolean){const value=props.detail;return value?.actionEventId?props.onAction(value.task.id,value.task.attempt,value.actionEventId,value.blockId,target,enabled):Promise.resolve(undefined)}
function trySkill(){if(props.detail)props.onTry(props.detail.skill)}
</script>
