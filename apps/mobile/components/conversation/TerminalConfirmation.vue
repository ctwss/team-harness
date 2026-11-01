<template>
 <section v-if="terminal&&request" :id="'question-'+question.id" class="th-terminal-confirm" data-testid="terminal-confirmation" :data-question-id="enabled?question.id:undefined" :data-terminal-action="terminal.toolEventId" tabindex="-1">
  <header><Icon name="terminal" :size="20"/><strong>{{t('terminalConfirmTitle')}}</strong></header>
  <p v-if="request.purpose">{{request.purpose}}</p><div class="th-terminal-code"><strong>Bash</strong><pre>{{request.target}}</pre></div><small>{{t('terminalConfirmHint')}}</small>
  <div v-if="enabled" class="th-terminal-actions"><component :is="'button'" type="button" data-terminal-explain :disabled="submitting" @click="emit('explain',t('terminalExplainPrompt')+' '+request.target)">{{t('terminalExplain')}}</component><span class="th-terminal-spacer"/><component :is="'button'" type="button" data-terminal-choice="deny" :disabled="submitting" @click="emit('choose','deny')">{{t('terminalDeny')}}</component><component :is="'button'" type="button" data-terminal-choice="allow" :disabled="submitting" @click="emit('choose','allow')">{{t('terminalAllowOnce')}}</component><component :is="'button'" ref="menuTrigger" type="button" class="th-terminal-menu-trigger" data-terminal-menu :aria-label="t('terminalMore')" aria-haspopup="menu" :aria-expanded="menuOpen" :disabled="submitting" @click="menuOpen=!menuOpen"><Icon name="down" :size="16"/></component></div>
  <p v-else>{{t(terminal.readOnly?'terminalReadOnly':'questionStopped')}}</p>
 </section>
 <Teleport to="body"><div v-if="menuOpen&&terminal" ref="menu" class="th-terminal-floating" role="menu" :aria-label="t('terminalMore')"><component :is="'button'" type="button" role="menuitem" data-terminal-choice="always" :disabled="submitting" @click="openConfirmation">{{t('terminalAllowTask')}}</component><component :is="'button'" v-if="terminal.folderAttached" type="button" role="menuitem" data-terminal-choice="folder" :disabled="submitting" @click="chooseFolder">{{t('terminalAllowFolder').replace('{folder}',terminal.folder!)}}</component></div><div v-if="confirm" class="th-memory-mask" @click.self="confirm=false"><section ref="dialog" class="th-terminal-dialog" role="dialog" aria-modal="true" :aria-label="t('terminalConfirmAlways')" tabindex="-1"><h2>{{t('terminalConfirmAlways')}}</h2><p>{{t('terminalConfirmHint')}}</p><footer><component :is="'button'" type="button" @click="confirm=false">{{t('close')}}</component><component :is="'button'" type="button" data-terminal-confirm :disabled="submitting" @click="acceptAlways">{{t('terminalConfirmButton')}}</component></footer></section></div></Teleport>
</template>
<script setup lang="ts">
import {computed,nextTick,onBeforeUnmount,ref,watch} from 'vue'
import {anchorFloating} from '../../../../packages/demo/browser/floating'
import type {TaskQuestion} from '../../../../packages/demo/conversation/question'
import {trapDialog} from '../../../../packages/demo/web-ui'
import {text as t} from '../../../../packages/demo/i18n'
import Icon from '../Icon.uvue'
const props=defineProps<{question:TaskQuestion;active:boolean;submitting:boolean}>(),emit=defineEmits<{choose:[id:string,acknowledgements?:string[]];explain:[prompt:string]}>()
const terminal=computed(()=>props.question.terminalConfirmation),request=computed(()=>props.question.approval?.kind==='terminal'?props.question.approval:undefined),enabled=computed(()=>props.active&&!terminal.value?.readOnly&&!props.question.response)
const menu=ref<HTMLElement>(),menuTrigger=ref<HTMLButtonElement>(),menuOpen=ref(false),dialog=ref<HTMLElement>(),confirm=ref(false)
let release:(()=>void)|undefined
watch(menuOpen,async(value,_previous,onCleanup)=>{let active=true;onCleanup(()=>{active=false});if(!value)return;await nextTick();if(!active||!menuOpen.value||!menu.value||!menuTrigger.value)return
 const element=menu.value,trigger=menuTrigger.value,unplace=anchorFloating(trigger,element,'bottom-end',240)
 const outside=(event:PointerEvent)=>{if(event.target instanceof Node&&!element.contains(event.target)&&!trigger.contains(event.target))menuOpen.value=false}
 const focusOutside=(event:FocusEvent)=>{if(event.target instanceof Node&&!element.contains(event.target)&&!trigger.contains(event.target))menuOpen.value=false}
 const keyboard=(event:KeyboardEvent)=>{if(event.key==='Escape'){event.preventDefault();event.stopPropagation();menuOpen.value=false;trigger.focus({preventScroll:true});return}if(!['ArrowDown','ArrowUp','Home','End'].includes(event.key)||!element.contains(document.activeElement))return;const buttons=Array.from(element.querySelectorAll('button:not(:disabled)')) as HTMLButtonElement[];if(!buttons.length)return;event.preventDefault();const current=buttons.indexOf(document.activeElement as HTMLButtonElement),next=event.key==='Home'?0:event.key==='End'?buttons.length-1:(current+(event.key==='ArrowDown'?1:-1)+buttons.length)%buttons.length;buttons[next].focus({preventScroll:true})}
 document.addEventListener('pointerdown',outside);document.addEventListener('focusin',focusOutside);document.addEventListener('keydown',keyboard)
 const frame=requestAnimationFrame(()=>{if(menuOpen.value)(element.querySelector('button') as HTMLButtonElement|null)?.focus({preventScroll:true})})
 onCleanup(()=>{cancelAnimationFrame(frame);unplace();document.removeEventListener('pointerdown',outside);document.removeEventListener('focusin',focusOutside);document.removeEventListener('keydown',keyboard)})
})
watch(confirm,async value=>{release?.();release=undefined;if(value){await nextTick();if(confirm.value&&dialog.value){release=trapDialog(dialog.value,()=>{confirm.value=false});(dialog.value.querySelector('button:not(:disabled)') as HTMLElement|null)?.focus({preventScroll:true})}}else if(menuTrigger.value?.isConnected)menuTrigger.value.focus({preventScroll:true})})
onBeforeUnmount(()=>release?.())
function openConfirmation(){menuOpen.value=false;confirm.value=true}
function chooseFolder(){menuOpen.value=false;emit('choose','folder')}
function acceptAlways(){confirm.value=false;emit('choose','always',['terminal-confirm'])}
</script>
