<template><Teleport to="body"><div v-if="open" class="th-fork-workspace-mask" @click.self="emit('close')"><section ref="dialog" class="th-fork-workspace" role="dialog" aria-modal="true" :aria-label="t('branchWorkspaceTitle')" tabindex="-1"><header><h2>{{t('branchWorkspaceTitle')}}</h2><component :is="'button'" type="button" :aria-label="t('close')" @click="emit('close')"><Icon name="close" :size="18"/></component></header><div class="th-fork-workspace-options"><component :is="'button'" type="button" data-fork-strategy="reuse" :disabled="!canForkWorkspace(workspace,'reuse')" @click="emit('select','reuse')"><strong>{{t('branchWorkspaceReuse')}}</strong><small>{{t('branchWorkspaceReuseHint')}}</small></component><component :is="'button'" type="button" data-fork-strategy="worktree" :disabled="!canForkWorkspace(workspace,'worktree')" @click="emit('select','worktree')"><strong>{{t('branchWorkspaceNew')}}</strong><small>{{t(workspace.state==='ready'?'branchWorkspaceNewHint':messages[workspace.state])}}</small></component></div><small class="th-fork-workspace-mock">{{workspace.deviceName}} · {{t('branchWorkspaceMock')}}</small></section></div></Teleport></template>
<script setup lang="ts">
import {nextTick,onBeforeUnmount,ref,watch} from 'vue'
import Icon from '../Icon.uvue'
import {canForkWorkspace,type ForkWorkspace,type ForkWorkspaceStrategy} from '../../../../packages/demo/conversation/fork-workspace'
import {trapDialog} from '../../../../packages/demo/web-ui'
import {text as t,type Word} from '../../../../packages/demo/i18n'
import '../../../../packages/demo/visual/fork-workspace.css'
const props=defineProps<{open:boolean;workspace:ForkWorkspace}>(),emit=defineEmits<{close:[];select:[strategy:ForkWorkspaceStrategy]}>(),dialog=ref<HTMLElement>()
const messages:Record<Exclude<ForkWorkspace['state'],'ready'>,Word>={checking:'branchWorkspaceChecking',offline:'branchWorkspaceOffline',missing:'branchWorkspaceMissing','not-git':'branchWorkspaceNotGit',unsupported:'branchWorkspaceUnsupported',error:'branchWorkspaceError'}
let release:(()=>void)|undefined
watch(()=>props.open,async(value,_old,onCleanup)=>{let active=true;onCleanup(()=>active=false);release?.();release=undefined;if(value){await nextTick();if(active&&props.open&&dialog.value)release=trapDialog(dialog.value,()=>emit('close'))}})
onBeforeUnmount(()=>release?.())
</script>
