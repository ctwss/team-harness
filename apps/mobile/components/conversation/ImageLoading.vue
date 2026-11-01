<template><span ref="host" class="th-image-generation-animation" data-testid="image-generation-animation" aria-hidden="true"/></template>
<script setup lang="ts">
import {onBeforeUnmount,onMounted,ref} from 'vue'
import {mountImageGeneration} from '../../../../packages/demo/typing'
const host=ref<HTMLElement>()
let release:(()=>void)|undefined
onMounted(()=>{if(host.value)release=mountImageGeneration(host.value)})
onBeforeUnmount(()=>release?.())
</script>
