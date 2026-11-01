<template><div v-if="badges.length" class="th-video-settings" data-video-settings :aria-label="t('videoSettingsLabel')"><span v-for="badge in badges" :key="badge.kind" :data-video-setting="badge.kind"><Icon v-if="badge.icon" :name="badge.icon" :size="14"/><span>{{badge.label}}</span></span></div></template>
<script setup lang="ts">
import {computed} from 'vue'
import {videoSettingBadges,type VideoSettings} from '../../../../packages/demo/conversation/video-settings'
import {text as t} from '../../../../packages/demo/i18n'
import Icon from '../Icon.uvue'
import '../../../../packages/demo/visual/video-settings.css'
const props=defineProps<{settings:VideoSettings}>(),badges=computed(()=>videoSettingBadges(props.settings))
</script>
