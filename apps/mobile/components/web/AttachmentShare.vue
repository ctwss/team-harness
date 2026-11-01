<template>
 <details ref="menu" class="th-file-share" data-testid="file-share"><summary :aria-label="t('fileShareAction')" :title="t('fileShareAction')"><Icon name="share" :size="18"/></summary><div class="th-file-share-panel" data-file-share-panel role="region" :aria-label="t('fileShareTitle')">
  <div class="th-file-share-header">{{t('fileShareTitle')}}</div><div class="th-file-share-body">
   <template v-if="record.status==='ready'"><div role="radiogroup" :aria-label="t('fileShareTitle')" @keydown="event=>navigateRadioGroup(event)"><component :is="'button'" v-for="scope in fileShareScopes(record)" :key="scope" type="button" role="radio" :tabindex="record.scope===scope?0:-1" :aria-checked="record.scope===scope" :data-file-share-scope="scope" :disabled="!record.owner" :aria-disabled="busy||undefined" class="th-file-share-option" @click="act({type:'scope',expected:record.scope,value:scope})"><span class="th-file-share-icon"><Icon :name="names[scope][2]" :size="16"/></span><span class="th-file-share-copy"><strong>{{t(names[scope][0])}}</strong><small>{{t(names[scope][1])}}</small></span><Icon v-if="record.scope===scope" name="check" :size="18"/></component></div><p v-if="!record.owner" class="th-file-share-status">{{t('fileShareOwnerOnly')}}</p></template>
   <div v-else role="status" class="th-file-share-status">{{t(record.status==='loading'?'fileShareLoading':record.status==='blocked'?'fileShareBlocked':'fileShareError')}}<component :is="'button'" v-if="record.status==='error'&&record.owner" type="button" class="th-file-share-retry" :disabled="busy" @click="act({type:'retry'})">{{t('fileShareRetry')}}</component></div>
   <p class="th-file-share-mock">{{t('fileShareMock')}}</p>
  </div>
 </div></details>
</template>
<script setup lang="ts">
import {ref,watch} from 'vue'
import {observeFloatingDetails} from '../../../../packages/demo/browser/details-menu'
import {navigateRadioGroup} from '../../../../packages/demo/browser/radio-group'
import {fileShareScopes,type FileShareCommand,type FileShareRecord} from '../../../../packages/demo/conversation/file-share'
import {text as t} from '../../../../packages/demo/i18n'
import Icon from '../Icon.uvue'
import '../../../../packages/demo/visual/file-share.css'
const names={task:['fileShareTask','fileShareTaskHint','lock'],team:['fileShareTeam','fileShareTeamHint','team'],public:['fileSharePublic','fileSharePublicHint','globe']} as const
const props=defineProps<{record:FileShareRecord;openRequest?:number;onAction:(command:FileShareCommand)=>Promise<boolean|undefined>}>()
const menu=ref<HTMLDetailsElement>(),busy=ref(false)
watch(menu,(node,_old,onCleanup)=>{if(node)onCleanup(observeFloatingDetails(node,'[data-file-share-panel]',480))},{flush:'post'})
watch([menu,()=>props.openRequest],([node,request],_old,onCleanup)=>{if(!node||!request)return;node.open=true;const frame=requestAnimationFrame(()=>{if(node.isConnected&&node.open)node.querySelector<HTMLElement>('summary')?.focus({preventScroll:true})});onCleanup(()=>cancelAnimationFrame(frame))},{flush:'post',immediate:true})
async function act(command:FileShareCommand){if(busy.value)return;busy.value=true;try{await props.onAction(command)}finally{busy.value=false}}
</script>
