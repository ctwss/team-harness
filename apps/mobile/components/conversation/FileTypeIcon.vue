<template><span class="th-file-type-icon" :data-file-icon-kind="visual.kind" :data-file-kind="visual.kind" aria-hidden="true"><Icon :name="visual.icon" :size="18"/></span></template>
<script setup lang="ts">
import {computed} from 'vue'
import {fileTypeIcon,type ChatAttachment} from '../../../../packages/demo/attachments'
import Icon from '../Icon.uvue'
import '../../../../packages/demo/visual/file-type-icon.css'
const props=defineProps<{file:ChatAttachment}>(),visual=computed(()=>fileTypeIcon(props.file))
</script>
