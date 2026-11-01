<template><component :is="'textarea'" class="text-area" :class="{compact}" :value="modelValue" :aria-label="label" :placeholder="placeholder" :maxlength="maxlength" :disabled="disabled" :rows="compact?3:5" @input="emit('update:modelValue',($event.target as HTMLTextAreaElement).value)" @keydown="emit('keydown',$event)"/></template>
<script setup lang="ts">
// Keep the actual DOM field and accessible name, as in TextInput.vue.
defineProps<{modelValue:string;label:string;maxlength:number;placeholder?:string;compact?:boolean;disabled?:boolean}>()
const emit=defineEmits<{'update:modelValue':[value:string];keydown:[event:KeyboardEvent]}>()
</script>
<style scoped>
.text-area{width:100%;box-sizing:border-box;min-width:0;min-height:120px;max-height:28dvh;border:1px solid var(--border);border-radius:8px;padding:10px 12px;background:var(--surface);color:var(--text);font:14px/22px var(--th-font);resize:vertical}.text-area.compact{height:72px;min-height:72px;margin-top:6px;padding:8px;border-radius:6px}
</style>
