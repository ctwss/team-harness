<template><Teleport to="body"><section ref="root" class="th-file-annotation-editor" role="dialog" :aria-label="t('fileAnnotate')" data-testid="file-annotation-editor"><component :is="'textarea'" ref="input" :aria-label="t('fileAnnotateDescription')" :placeholder="t('fileAnnotateDescription')" :value="value" maxlength="1000" @input="update"/><footer><component :is="'button'" v-if="existing" type="button" data-annotation-delete @click="emit('delete')">{{t('fileAnnotateDelete')}}</component><component :is="'button'" type="button" @click="emit('cancel')">{{t('fileAnnotateCancel')}}</component><component :is="'button'" type="button" data-annotation-save @click="emit('save',value)">{{t('fileAnnotateSave')}}</component></footer></section></Teleport></template>
<script setup lang="ts">
import {nextTick,onBeforeUnmount,onMounted,ref} from 'vue'
import {anchorFloating} from '../../../../packages/demo/browser/floating'
import {text as t} from '../../../../packages/demo/i18n'
import '../../../../packages/demo/visual/file-annotation.css'
const props=defineProps<{trigger:HTMLElement;initial:string;existing:boolean}>(),emit=defineEmits<{save:[value:string];delete:[];cancel:[]}>(),root=ref<HTMLElement>(),input=ref<HTMLTextAreaElement>(),value=ref(props.initial)
let release:(()=>void)|undefined,observer:MutationObserver|undefined,alive=true
function update(event:Event){value.value=(event.target as HTMLTextAreaElement).value}
function key(event:KeyboardEvent){if(event.key==='Escape'&&root.value?.contains(document.activeElement)){event.preventDefault();event.stopPropagation();emit('cancel')}}
function outside(event:PointerEvent){if(event.target instanceof Node&&!root.value?.contains(event.target)&&!props.trigger.contains(event.target))emit('cancel')}
onMounted(async()=>{await nextTick();if(!alive||!root.value)return;const node=root.value;release=anchorFloating(props.trigger,node);observer=new MutationObserver(()=>{if(node.style.visibility==='visible'){observer?.disconnect();input.value?.focus({preventScroll:true})}});observer.observe(node,{attributes:true,attributeFilter:['style']});document.addEventListener('keydown',key,true);document.addEventListener('pointerdown',outside,true)})
onBeforeUnmount(()=>{alive=false;const restore=!!root.value?.contains(document.activeElement);observer?.disconnect();release?.();document.removeEventListener('keydown',key,true);document.removeEventListener('pointerdown',outside,true);if(restore&&props.trigger.isConnected)props.trigger.focus({preventScroll:true})})
</script>
