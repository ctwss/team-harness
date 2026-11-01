<template><section class="th-web-publish-success" data-web-publish-success><span><Icon name="browser" :size="40"/></span><p>{{t(update?'webPublishSuccessUpdate':'webPublishSuccessNew')}}</p><p>{{t(visibility==='private'?'webPublishSuccessPrivate':'webPublishSuccessPublic')}}</p><small>{{t('webProjectMock')}}</small><footer><component :is="'button'" type="button" @click="emit('manage')">{{t('webPublishManageAccess')}}</component><component :is="'button'" type="button" data-web-publish-success-close @click="emit('close')">{{t('webPublishDone')}}</component></footer></section></template>
<script setup lang="ts">
import type {ProjectVisibility} from '../../../../packages/demo/conversation/web-publish'
import {text as t} from '../../../../packages/demo/i18n'
import Icon from '../Icon.uvue'
defineProps<{visibility:ProjectVisibility;update:boolean}>()
const emit=defineEmits<{manage:[];close:[]}>()
</script>
