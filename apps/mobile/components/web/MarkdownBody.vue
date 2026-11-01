<template><div class="conversation-markdown" :class="{chat:props.variant==='chat'}"><MarkdownNodes v-for="chunk in chunks" :key="chunk.id" :nodes="chunk.nodes" :streaming="streaming&&chunk.id===chunks[chunks.length-1]?.id" :resources="resources" @resource="emit('resource',$event)" @notice="emit('notice',$event)"/></div></template>
<script setup lang="ts">
import {computed} from 'vue'
import {markdownDocument} from '../../../../packages/demo/markdown'
import {markdownChunks} from '../../../../packages/demo/conversation/markdown-stream'
import type {MarkdownResources,MarkdownResource} from '../../../../packages/demo/conversation/markdown-resources'
import MarkdownNodes from './MarkdownNodes.vue'
const props=withDefaults(defineProps<{source:string;variant?:'document'|'chat';streaming?:boolean;incomplete?:boolean;resources?:MarkdownResources}>(),{variant:'document'}),emit=defineEmits<{notice:[value:string];resource:[value:MarkdownResource]}>()
const cache=new Map<string,{source:string;nodes:ReturnType<typeof markdownDocument>}>()
const chunks=computed(()=>{
 const blocks=props.variant==='chat'?markdownChunks(props.source,props.streaming||props.incomplete):[{id:'document',source:props.source}]
 const result=blocks.map(block=>{const previous=cache.get(block.id),entry=previous&&previous.source===block.source?previous:{source:block.source,nodes:markdownDocument(block.source,true)};cache.set(block.id,entry);return {id:block.id,nodes:entry.nodes}})
 for(const id of cache.keys())if(!blocks.some(block=>block.id===id))cache.delete(id)
 return result
})
</script>
<style>
.conversation-markdown{font:15px/1.75 var(--th-font);color:var(--text);min-width:0;overflow-wrap:anywhere}.conversation-markdown.chat{font:16px/24px var(--th-font)}
.conversation-markdown > :deep(:first-child){margin-top:0}.conversation-markdown > :deep(:last-child){margin-bottom:0}
.conversation-markdown :deep(p){margin:0 0 14px;white-space:pre-wrap}.conversation-markdown.chat :deep(p){margin:0 0 4px;font-size:16px;line-height:24px;color:var(--text);font-family:var(--th-font);white-space:pre-wrap}.conversation-markdown :deep(h1),.conversation-markdown :deep(h2),.conversation-markdown :deep(h3),.conversation-markdown :deep(h4),.conversation-markdown :deep(h5),.conversation-markdown :deep(h6){font-family:var(--th-font);font-weight:600;line-height:1.5;margin:24px 0 10px}.conversation-markdown :deep(h1){font-size:21px}.conversation-markdown :deep(h2){font-size:18px}.conversation-markdown :deep(h3),.conversation-markdown :deep(h4),.conversation-markdown :deep(h5),.conversation-markdown :deep(h6){font-size:16px}
.conversation-markdown.chat :deep(p){margin:1px 0;padding:3px 0;font-size:16px;line-height:24px;color:var(--text);font-family:var(--th-font);white-space:pre-wrap}
.conversation-markdown.chat :deep(blockquote){margin:2px 0;border-left:3px solid color-mix(in srgb,var(--muted) 60%,transparent);padding:8px 0 8px 13px;color:var(--muted)}
.conversation-markdown.chat :deep(blockquote p){margin:0;padding:0;color:inherit}
.conversation-markdown.chat > :deep(p:first-child){margin-top:0;padding:0}.conversation-markdown.chat > :deep(p:last-child){margin-bottom:0}.conversation-markdown.chat :deep(li p){margin:0;padding:0}
.conversation-markdown.chat :deep(h1),.conversation-markdown.chat :deep(h2),.conversation-markdown.chat :deep(h3),.conversation-markdown.chat :deep(h4),.conversation-markdown.chat :deep(h5),.conversation-markdown.chat :deep(h6){font-family:var(--th-font);font-weight:600;line-height:1.3;padding:3px 0;color:var(--text)}
.conversation-markdown.chat :deep(h1){font-size:1.875em;margin:32px 0 1px}.conversation-markdown.chat :deep(h2){font-size:1.5em;margin:19.4px 0 1px}.conversation-markdown.chat :deep(h3),.conversation-markdown.chat :deep(h4),.conversation-markdown.chat :deep(h5),.conversation-markdown.chat :deep(h6){font-size:1.25em;margin:16px 0 1px}
.conversation-markdown.chat :deep(p + h2){margin-top:25.4px}.conversation-markdown.chat :deep(p + h3),.conversation-markdown.chat :deep(p + h4),.conversation-markdown.chat :deep(p + h5),.conversation-markdown.chat :deep(p + h6){margin-top:19px}
.conversation-markdown.chat :deep(h1 + p){padding-top:6px}.conversation-markdown.chat :deep(h2 + p),.conversation-markdown.chat :deep(h3 + p),.conversation-markdown.chat :deep(h4 + p),.conversation-markdown.chat :deep(h5 + p),.conversation-markdown.chat :deep(h6 + p){padding-top:3px}
.conversation-markdown.chat :deep(h4){font-size:1.2em}.conversation-markdown.chat :deep(h5){font-size:1.1em}.conversation-markdown.chat :deep(h6){font-size:1em}
.conversation-markdown :deep(ul),.conversation-markdown :deep(ol){display:block;margin:0 0 14px;padding-left:22px}.conversation-markdown :deep(li){display:list-item;margin:4px 0}.conversation-markdown :deep(li p){margin:0}.conversation-markdown :deep(strong){font-weight:600}.conversation-markdown :deep(blockquote){margin:16px 0;border-left:2px solid var(--line-strong);padding:2px 0 2px 14px;color:var(--secondary)}
.conversation-markdown :deep(code){font:.85em/1.5 ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,"Liberation Mono","Courier New",monospace;background:var(--surface3);padding:.2em .4em;border-radius:4px}.conversation-markdown :deep(.md-code){display:block;min-width:0;margin:16px 0;background:var(--surface);border:1px solid var(--line);border-radius:12px;overflow:hidden}.conversation-markdown :deep(.md-code header){display:flex;align-items:center;justify-content:space-between;padding:0 12px;background:var(--surface2);font:12px/20px var(--th-font);color:var(--muted)}.conversation-markdown :deep(.md-code .md-copy){min-width:44px;min-height:44px;background:none;border:0;color:var(--secondary);font:inherit;padding:0 6px}.conversation-markdown :deep(pre){display:block;max-width:100%;margin:0;padding:14px;overflow-x:auto;white-space:pre;word-break:normal;overflow-wrap:normal}.conversation-markdown :deep(pre code){display:block;padding:0;background:none;border:0;white-space:pre;word-break:normal;overflow-wrap:normal}
.conversation-markdown.chat :deep(.md-code){margin:4px 0;background:var(--th-chat-code-bg);border:1px solid var(--line);border-radius:8px;overflow:hidden}
.conversation-markdown.chat :deep(.th-chat-code-container){padding:4px 0}.conversation-markdown.chat :deep(.th-chat-code-container .md-code){margin:0}
.conversation-markdown.chat :deep(.md-code header){box-sizing:border-box;height:36px;padding:0 16px;background:var(--th-chat-code-banner);font:14px/20px var(--th-font)}
.conversation-markdown.chat :deep(.md-code header span){font-size:14px;line-height:20px;color:var(--text)}
.conversation-markdown.chat :deep(.md-code .md-copy){min-height:28px;height:28px;padding:0 6px}
.conversation-markdown.chat :deep(.md-code pre){box-sizing:border-box;padding:16px;overflow-x:auto;white-space:pre!important;word-break:normal;overflow-wrap:normal;font:14px/20px ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,"Liberation Mono","Courier New",monospace}
.conversation-markdown.chat :deep(.md-code pre code){display:block;width:max-content;padding:0;background:none;white-space:pre!important;word-break:normal;overflow-wrap:normal;font:inherit}
.conversation-markdown.chat :deep(ul),.conversation-markdown.chat :deep(ol){margin-top:0;margin-bottom:0;padding-left:0}
.conversation-markdown.chat :deep(li){margin:0 0 0 26px;padding:3px 0 3px 2px;list-style-position:outside}
.conversation-markdown.chat :deep(li:has(ul)),.conversation-markdown.chat :deep(li:has(ol)){margin-top:0;margin-bottom:0;padding-bottom:0}
.conversation-markdown.chat :deep(li>ul),.conversation-markdown.chat :deep(li>ol){padding-top:3px}
.conversation-markdown.chat :deep(h2+ol){padding-top:6px}.conversation-markdown.chat :deep(li>ol){padding-top:7px}.conversation-markdown.chat :deep(li:has(>ol)){padding-bottom:4px}
.conversation-markdown.chat :deep(li:not(:has(ul)):not(:has(ol))){margin-top:2px;margin-bottom:2px}
.conversation-markdown.chat :deep(ul>li){list-style-type:disc}.conversation-markdown.chat :deep(ol>li){list-style-type:decimal}
.conversation-markdown.chat :deep(ul.contains-task-list),.conversation-markdown.chat :deep(ul:has(.md-task-item)){padding-left:2px}
.conversation-markdown.chat :deep(ul.contains-task-list>li),.conversation-markdown.chat :deep(.md-task-item){margin-left:0;padding:3px 0;list-style-type:none}
.conversation-markdown.chat :deep(ul.contains-task-list li input),.conversation-markdown.chat :deep(.md-task-item input[type=checkbox]){vertical-align:middle;margin:0 2px 2px 0!important;width:16px;height:16px}
.conversation-markdown.chat :deep(ul:has(.md-task-check[type="checkbox"])){padding-left:2px!important}
.conversation-markdown.chat :deep(.md-task-check[type="checkbox"]),.conversation-markdown.chat :deep(.md-task-check [type="checkbox"]){width:16px!important;height:16px!important;margin:0 2px 2px 0!important;vertical-align:middle!important}
.conversation-markdown :deep(a){color:var(--text);text-decoration:underline;text-underline-offset:3px}.conversation-markdown :deep(.md-table-scroll){display:block;overflow-x:auto;max-width:100%;margin:16px 0}.conversation-markdown :deep(table){border-collapse:collapse;font-size:13px;line-height:22px;min-width:100%;width:max-content;max-width:700px}.conversation-markdown :deep(td){padding:8px 12px;border:1px solid var(--line);max-width:260px;vertical-align:top}.conversation-markdown :deep(tr:first-child){background:var(--surface2);font-weight:600}.conversation-markdown :deep(hr){border:0;border-top:1px solid var(--line);margin:24px 0}.conversation-markdown :deep(.md-task-check){margin-right:6px}.conversation-markdown :deep(:focus-visible){outline:2px solid var(--secondary);outline-offset:2px}
.conversation-markdown :deep(.md-task-item){list-style:none}.conversation-markdown :deep(.md-task-item>p){display:inline}
</style>
