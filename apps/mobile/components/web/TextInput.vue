<template>
 <component :is="'input'" class="web-text-input" :value="modelValue" :aria-label="label" :placeholder="placeholder??label" :type="type??'text'" :maxlength="maxlength" autocomplete="off" @input="emit('update:modelValue',($event.target as HTMLInputElement).value)"/>
</template>
<script setup lang="ts">
// Web adapter: uni-input does not forward accessible names to its native input.
defineProps<{modelValue:string;label:string;placeholder?:string;type?:string;maxlength?:number}>()
const emit=defineEmits<{'update:modelValue':[value:string]}>()
</script>
<style scoped>
.web-text-input{display:block;width:100%;box-sizing:border-box;min-width:0;height:44px;border:1px solid var(--border);border-radius:8px;padding:0 12px;background:var(--surface);color:var(--text);font-family:var(--th-font);font-size:14px}.web-text-input::placeholder{color:var(--secondary);opacity:1}
</style>
