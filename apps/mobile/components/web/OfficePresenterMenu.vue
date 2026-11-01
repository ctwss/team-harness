<template><details ref="root" class="th-file-link-menu" data-testid="office-presenter-menu"><summary :aria-label="t('officePresent')" :title="t('officePresent')"><Icon name="play" :size="18"/></summary><div data-file-link-menu><component :is="'button'" type="button" data-office-presenter-view @click="start('presenter','current')">{{t('officePresenterView')}}</component><component :is="'button'" type="button" data-office-present-start @click="start('slideshow','beginning')">{{t('officePresentBeginning')}}</component><component :is="'button'" type="button" data-office-present-current @click="start('slideshow','current')">{{t('officePresentCurrent')}}</component></div></details></template>
<script setup lang="ts">
import {ref,watch} from 'vue'
import type {OfficePresentationCommand} from '../../../../packages/demo/browser/office-state'
import {observeFloatingDetails} from '../../../../packages/demo/browser/details-menu'
import {text as t} from '../../../../packages/demo/i18n'
import Icon from '../Icon.uvue'
import '../../../../packages/demo/visual/file-actions.css'
const emit=defineEmits<{start:[mode:OfficePresentationCommand['mode'],from:OfficePresentationCommand['start']]}>(),root=ref<HTMLDetailsElement>()
watch(root,(node,_old,cleanup)=>{if(node)cleanup(observeFloatingDetails(node,'[data-file-link-menu]'))},{flush:'post'})
function start(mode:OfficePresentationCommand['mode'],from:OfficePresentationCommand['start']){if(root.value){root.value.open=false;(root.value.querySelector('summary') as HTMLElement|null)?.focus({preventScroll:true})}emit('start',mode,from)}
</script>
