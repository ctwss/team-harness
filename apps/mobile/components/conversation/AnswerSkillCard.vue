<template>
 <article class="th-answer-skill" :data-answer-skill="skill.name">
  <component :is="'button'" type="button" class="th-answer-skill-open" @click="emit('open',$event.currentTarget)"><span class="th-answer-skill-icon"><Icon name="sparkles" :size="16"/></span><span><strong>{{skill.name}}</strong><small>{{t('answerSkillKind')}} · {{skill.version}}</small></span></component>
  <AnswerSkillActions :skill="skill" :on-action="onAction" :can-try="canTry" @try="emit('try')"/>
  <small class="th-answer-skill-mock">{{t('answerSkillMock')}}</small>
 </article>
</template>
<script setup lang="ts">
import type {AnswerSkill,SkillScope} from '../../../../packages/demo/conversation/answer-skill'
import {text as t} from '../../../../packages/demo/i18n'
import Icon from '../Icon.uvue'
import AnswerSkillActions from './AnswerSkillActions.vue'
defineProps<{skill:AnswerSkill;onAction?:(scope:SkillScope)=>Promise<boolean|undefined>;canTry?:boolean}>()
const emit=defineEmits<{open:[trigger:EventTarget|null];try:[]}>()
</script>
