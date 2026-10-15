<template>
 <template v-for="node in nodes" :key="node.key">
  <template v-if="node.tag==='text'">{{node.text}}</template>
  <section v-else-if="node.tag==='pre'" class="md-code">
   <header><span>{{node.language||t('codeBlock')}}</span><component :is="'button'" class="md-copy" type="button" :aria-label="copied===node.key?t('chatCopied'):t('copyCode')" @click="copy(node)">{{t(copied===node.key?'chatCopied':'copyCode')}}</component></header>
   <pre tabindex="0"><code>{{node.text}}</code></pre>
  </section>
  <div v-else-if="node.tag==='table'" class="md-table-scroll" tabindex="0"><table><tbody><MarkdownNodes :nodes="node.children" @notice="emit('notice',$event)"/></tbody></table></div>
  <component v-else :is="node.tag==='a'&&!node.href?'span':node.tag" :class="node.checked!==undefined?'md-task-item':undefined" :href="node.href" :target="node.href?'_blank':undefined" :rel="node.href?'noopener noreferrer':undefined" :start="node.tag==='ol'?node.start:undefined">
   <component :is="'input'" v-if="node.checked!==undefined" class="md-task-check" type="checkbox" :checked="node.checked" disabled :aria-label="t('todo')"/>
   <template v-if="node.text!==undefined">{{node.text}}</template>
   <MarkdownNodes v-else :nodes="node.children" @notice="emit('notice',$event)"/>
  </component>
 </template>
</template>
<script setup lang="ts">
import {ref,onUnmounted} from 'vue'
import type {MarkdownNode} from '../../../../packages/demo/markdown'
import {copyBrowserText} from '../../../../packages/demo/web-ui'
import {text as t} from '../../../../packages/demo/i18n'
defineProps<{nodes:MarkdownNode[]}>()
const emit=defineEmits<{notice:[value:string]}>(),copied=ref('')
let timer:ReturnType<typeof setTimeout>|undefined,alive=true
onUnmounted(()=>{alive=false;clearTimeout(timer)})
async function copy(node:MarkdownNode){
 const ok=await copyBrowserText(node.text??'')
 if(!alive)return
 if(!ok){emit('notice',t('copyFailed'));return}
 clearTimeout(timer);copied.value=node.key;timer=setTimeout(()=>copied.value='',1200)
}
</script>
