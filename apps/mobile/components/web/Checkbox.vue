<template><component :is="'label'" class="web-checkbox"><component :is="'input'" class="web-checkbox-input" type="checkbox" :checked="checked" :aria-label="label" @change="emit('change',($event.target as HTMLInputElement).checked)"/><span v-if="caption">{{caption}}</span></component></template>
<script setup lang="ts">
defineProps<{checked:boolean;label:string;caption?:string}>()
const emit=defineEmits<{change:[checked:boolean]}>()
</script>
<style scoped>
.web-checkbox{display:flex;flex:none;align-items:center;gap:6px;min-width:32px;min-height:44px;cursor:pointer;font:12px/20px var(--th-font);color:var(--secondary)}.web-checkbox-input{flex:none;width:16px;height:16px;margin:0;accent-color:var(--text)}.web-checkbox-input:focus-visible{outline:2px solid var(--focus);outline-offset:3px}
</style>
