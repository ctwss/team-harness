<template><section :id="'question-'+question.id" tabindex="-1" class="th-secret-request" data-testid="secret-request" :data-question-id="question.id" :data-secret-stage="finished?(secret.result??(result==='deny'?'rejected':'completed')):(active?secret.stage:'ended')"><details v-if="finished" open><summary><Icon :name="result==='deny'||secret.result==='failed'?'info':'check'" :size="16"/><strong>{{t(resultLabel)}}</strong><Icon name="down" :size="14"/></summary><ul><li v-for="key in secret.keys" :key="key">{{key}}</li></ul></details><template v-else><header><Icon name="cable" :size="16"/><strong>{{secret.mode==='edit'?t('secretEdit'):question.prompt}}</strong></header><div class="th-secret-keys"><component :is="'label'" v-for="key in secret.keys" :key="key" class="th-secret-key"><span>{{key}}</span><span><component :is="'input'" type="checkbox" class="th-secret-ack" :data-secret-ack="key" :disabled="!active||submitting||secret.stage==='pending'" :checked="checked.includes(key)" @change="toggle(key,$event)"/> {{t('secretPlaceholder')}}</span></component></div><p v-if="!active">{{t('questionStopped')}}</p><p v-else-if="secret.stage==='pending'" role="status">{{t('secretPending')}}</p><div v-else class="th-secret-actions"><component :is="'button'" type="button" class="th-secret-action" data-secret-choice="deny" :disabled="submitting" @click="emit('choose','deny')">{{t('cancel')}}</component><component :is="'button'" type="button" class="th-secret-action" data-secret-choice="allow" :disabled="submitting||checked.length!==secret.keys.length" @click="emit('choose','allow',secret.keys.map(secretAcknowledgement))">{{t('secretSave')}}</component></div></template><small>{{t('secretMock')}}</small></section></template>
<script setup lang="ts">
import {computed,ref} from 'vue'
import type {TaskQuestion} from '../../../../packages/demo/conversation/question'
import {secretAcknowledgement} from '../../../../packages/demo/conversation/question'
import {text as t} from '../../../../packages/demo/i18n'
import Icon from '../Icon.uvue'
const props=defineProps<{question:TaskQuestion;active:boolean;submitting:boolean}>()
const emit=defineEmits<{choose:[id:string,acknowledgements?:string[]]}>()
const checked=ref<string[]>([]),secret=computed(()=>props.question.secret!)
const result=computed(()=>props.question.response?.selected[0]),finished=computed(()=>!!result.value)
const resultLabel=computed(()=>secret.value.result==='failed'?'secretFailed':result.value==='deny'?'secretRejected':'secretComplete')
function toggle(key:string,event:Event){checked.value=(event.target as HTMLInputElement).checked?[...checked.value,key]:checked.value.filter(item=>item!==key)}
</script>
