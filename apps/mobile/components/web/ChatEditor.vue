<template>
  <component
    :is="'textarea'"
    ref="input"
    class="chat-editor"
    :class="{ compact }"
    :aria-label="label"
    :placeholder="placeholder"
    :value="draft"
    :maxlength="2000"
    @input="emit('draft', $event.target.value)"
    @keydown="shortcut"
    @compositionstart="composing = true"
    @compositionend="composing = false"
    @blur="composing = false"
  />
</template>

<script setup lang="ts">
import { nextTick, onMounted, ref, watch } from 'vue'
import { composerShortcut } from '../../../../packages/demo/web-ui'

const props = defineProps<{
  draft: string
  compact?: boolean
  label: string
  placeholder: string
}>()
const emit = defineEmits<{
  draft: [value: string]
  submit: []
  context: []
}>()
const input = ref<HTMLTextAreaElement>()
let composing = false

function resize() {
  const node = input.value
  if (!node) return
  const minimum = props.compact ? 44 : 58
  node.style.height = minimum + 'px'
  node.style.height = Math.min(160, Math.max(minimum, node.scrollHeight)) + 'px'
}
function shortcut(event: KeyboardEvent) {
  const action = composerShortcut(event, props.draft, composing)
  if (!action) return
  event.preventDefault()
  event.stopPropagation()
  if (action === 'context') emit('context')
  else emit('submit')
}
watch(
  () => props.draft,
  () => nextTick(resize),
)
onMounted(resize)
defineExpose({ focus: () => input.value?.focus() })
</script>

<style scoped>
.chat-editor {
  display: block;
  box-sizing: border-box;
  width: 100%;
  min-height: 58px;
  max-height: 160px;
  margin: 0;
  padding: 12px 16px 4px;
  border: 0;
  border-radius: 0;
  outline: none;
  resize: none;
  overflow-y: auto;
  overscroll-behavior: contain;
  background: transparent;
  color: var(--text);
  font: 14px/22px var(--th-font);
}
.chat-editor.compact {
  min-height: 44px;
  font-size: 16px;
  line-height: 24px;
}
.chat-editor::placeholder {
  color: var(--disabled);
}
</style>
