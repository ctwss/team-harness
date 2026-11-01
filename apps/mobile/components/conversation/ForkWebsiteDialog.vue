<template><Teleport to="body"><div v-if="open" class="th-fork-website-mask" @click.self="emit('close')"><section ref="dialog" class="th-fork-website" role="dialog" aria-modal="true" :aria-label="t('branchWebsiteTitle')" tabindex="-1"><Icon name="browser" :size="48"/><h2>{{t('branchWebsiteTitle')}}</h2><p>{{t('branchWebsiteHint')}}</p><footer><button type="button" @click="emit('close')">{{t('cancel')}}</button><button type="button" data-fork-website-settings @click="emit('settings')">{{t('branchWebsiteOpenSettings')}}</button></footer></section></div></Teleport></template>
<script setup lang="ts">
import {nextTick,onBeforeUnmount,ref,watch} from 'vue'
import {trapDialog} from '../../../../packages/demo/web-ui'
import {text as t} from '../../../../packages/demo/i18n'
import Icon from '../Icon.uvue'
import '../../../../packages/demo/visual/fork-website.css'
const props=defineProps<{open:boolean}>(),emit=defineEmits<{close:[];settings:[]}>(),dialog=ref<HTMLElement>()
let release:(()=>void)|undefined
watch(()=>props.open,async(value,_old,onCleanup)=>{let active=true;onCleanup(()=>active=false);release?.();release=undefined;if(value){await nextTick();if(active&&props.open&&dialog.value)release=trapDialog(dialog.value,()=>emit('close'))}})
onBeforeUnmount(()=>release?.())
</script>
