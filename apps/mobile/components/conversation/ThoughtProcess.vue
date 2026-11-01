<template><details class="th-thought" data-testid="thought-process" :data-thought-active="active||undefined"><summary data-chat-disclosure><span>{{t('thinkingProcess')}}</span><Icon name="down" :size="16"/></summary><div class="th-thought-body"><MarkdownBody :source="display.text" variant="chat" :streaming="!display.settled" @notice="emit('notice',$event)"/></div></details></template>
<script setup lang="ts">
import {text as t} from '../../../../packages/demo/i18n'
import {useStreamingText} from '../web/useStreamingText'
import MarkdownBody from '../web/MarkdownBody.vue'
import Icon from '../Icon.uvue'
const props=defineProps<{eventKey:string;text:string;active:boolean}>(),emit=defineEmits<{notice:[value:string]}>()
const display=useStreamingText(()=>({key:props.eventKey,text:props.text,receiving:props.active}))
</script>
