<template>
 <template v-for="{node,resource} in entries" :key="node.key">
  <InlineMessageReference v-if="node.tag==='inline'&&inlineTags?.[node.inlineIndex??-1]" :tag="inlineTags[node.inlineIndex!]" :inside-link="insideLink" :references="resources?.references" @reference="emit('resource',{kind:'reference',reference:$event})" @session="emit('session',$event)"/>
  <template v-else-if="node.tag==='text'">{{node.text}}</template>
  <template v-else-if="node.tag==='pre'">
   <pre v-if="user" tabindex="0"><code>{{node.text}}</code></pre>
   <CodeFence v-else :source="node.text??''" :language="node.language" :streaming="streaming" @notice="emit('notice',$event)"/>
  </template>
  <MathFormula v-else-if="node.tag==='math'" :source="node.text??''" :display="node.display"/>
  <template v-else-if="node.tag==='a'||node.tag==='img'">
   <MarkdownResource v-if="resource" :resource="resource" :image="node.tag==='img'" @open="emit('resource',$event)"><template v-if="node.tag==='img'">{{node.text}}</template><MarkdownNodes v-else :nodes="node.children" :resources="resources" :inline-tags="inlineTags" :inside-link="insideLink||node.tag==='a'" :user="user" :streaming="streaming" @notice="emit('notice',$event)" @resource="emit('resource',$event)" @session="emit('session',$event)"/></MarkdownResource>
   <a v-else-if="node.tag==='a'&&externalHref(node)" :href="externalHref(node)" target="_blank" rel="noopener noreferrer"><MarkdownNodes :nodes="node.children" :resources="resources" :inline-tags="inlineTags" :inside-link="insideLink||node.tag==='a'" :user="user" :streaming="streaming" @notice="emit('notice',$event)" @resource="emit('resource',$event)" @session="emit('session',$event)"/></a>
   <span v-else><template v-if="node.text!==undefined">{{node.text}}</template><MarkdownNodes v-else :nodes="node.children" :resources="resources" :inline-tags="inlineTags" :inside-link="insideLink||node.tag==='a'" :user="user" :streaming="streaming" @notice="emit('notice',$event)" @resource="emit('resource',$event)" @session="emit('session',$event)"/></span>
  </template>
  <div v-else-if="node.tag==='table'" class="md-table-scroll" tabindex="0"><table><tbody><MarkdownNodes :nodes="node.children" :resources="resources" :inline-tags="inlineTags" :inside-link="insideLink||node.tag==='a'" :user="user" :streaming="streaming" @notice="emit('notice',$event)" @resource="emit('resource',$event)" @session="emit('session',$event)"/></tbody></table></div>
  <component v-else :is="node.tag" :class="node.checked!==undefined?'md-task-item':undefined" :start="node.tag==='ol'?node.start:undefined">
   <component :is="'input'" v-if="node.checked!==undefined" class="md-task-check" type="checkbox" :checked="node.checked" disabled :aria-label="t('todo')"/>
   <template v-if="node.text!==undefined">{{node.text}}</template>
   <MarkdownNodes v-else :nodes="node.children" :resources="resources" :inline-tags="inlineTags" :inside-link="insideLink||node.tag==='a'" :user="user" :streaming="streaming" @notice="emit('notice',$event)" @resource="emit('resource',$event)" @session="emit('session',$event)"/>
  </component>
 </template>
</template>
<script setup lang="ts">
import {computed} from 'vue'
import type {MarkdownNode} from '../../../../packages/demo/markdown'
import type {MessageInlineTag} from '../../../../packages/demo/conversation/message-inline'
import InlineMessageReference from '../conversation/InlineMessageReference.vue'
import {markdownHref} from '../../../../packages/demo/markdown'
import {resolveMarkdownResource,type MarkdownResource as Resource,type MarkdownResources} from '../../../../packages/demo/conversation/markdown-resources'
import {text as t} from '../../../../packages/demo/i18n'
import CodeFence from './CodeFence.vue'
import MathFormula from './MathFormula.vue'
import MarkdownResource from './MarkdownResource.vue'
const props=defineProps<{nodes:MarkdownNode[];resources?:MarkdownResources;user?:boolean;streaming?:boolean;inlineTags?:MessageInlineTag[];insideLink?:boolean}>()
const emit=defineEmits<{notice:[value:string];resource:[value:Resource];session:[id:string]}>()
const entries=computed(()=>props.nodes.map(node=>({node,resource:resolveMarkdownResource(node.href??'',props.resources)})))
const externalHref=(node:MarkdownNode)=>markdownHref(node.href??'')
</script>
