<template>
 <component :is="'canvas'" ref="canvas" class="th-meeting-waveform" data-meeting-waveform :data-samples="heights?.length||0" role="img" :aria-label="t(heights?.length?'meetingWaveformRecorded':'meetingWaveformEmpty')"/>
</template>
<script setup lang="ts">
import {onBeforeUnmount,onMounted,ref,watch} from 'vue'
import {attachMeetingWaveform} from '../../../../packages/demo/browser/meeting-waveform'
import {text as t} from '../../../../packages/demo/i18n'
const props=defineProps<{heights?:number[]}>(),canvas=ref<HTMLCanvasElement>()
let drawing:ReturnType<typeof attachMeetingWaveform>|undefined
onMounted(()=>{if(canvas.value)drawing=attachMeetingWaveform(canvas.value,props.heights)})
watch(()=>props.heights,heights=>drawing?.update(heights??[]))
onBeforeUnmount(()=>drawing?.dispose())
</script>
