<template>
 <span ref="root" class="th-game-reference" data-reference-hover-anchor :data-hover-title="template.title" :data-hover-summary="template.description" :data-hover-image="template.cover">
  <component :is="'button'" type="button" data-reference-open :data-game-template="template.id" @click="show"><img v-if="template.thumbnail&&!failed.has(template.thumbnail)" :src="template.thumbnail" alt="" @error="fail(template.thumbnail)"/><Icon v-else name="build" :size="14"/><span>{{template.title}}</span></component>
  <Teleport to="body"><div v-if="open" class="th-game-template-mask" @click.self="open=false"><section ref="dialog" class="th-game-template-dialog" role="dialog" aria-modal="true" :aria-label="t('gameTemplateDetails')" tabindex="-1" data-testid="game-template-dialog" @keydown="onKey">
   <div class="th-game-template-grid"><div class="th-game-template-preview"><img v-if="images[index]&&!failed.has(images[index])" :src="images[index]" :alt="template.title+' · '+imageLabel(index)" @error="fail(images[index])"/><span v-else>{{t('gameTemplateImageMissing')}}</span><template v-if="images.length>1"><component :is="'button'" type="button" :aria-label="t('gameTemplatePrevious')" @click="change(-1)">‹</component><component :is="'button'" type="button" :aria-label="t('gameTemplateNext')" @click="change(1)">›</component></template></div>
    <div class="th-game-template-info"><header><h2>{{template.title}}</h2><component :is="'button'" type="button" :aria-label="t('close')" @click="open=false"><Icon name="close" :size="18"/></component></header><p v-if="template.description">{{template.description}}</p><div v-if="template.prompt" class="th-game-template-prompt"><strong>{{t('gameTemplatePrompt')}}</strong><p>{{template.prompt}}</p><component :is="'button'" type="button" data-game-template-copy @click="copyPrompt">{{t(copy==='done'?'gameTemplateCopied':copy==='failed'?'gameTemplateCopyFailed':'gameTemplateCopy')}}</component></div><small v-if="template.simulated" class="th-game-template-mock">{{t('gameTemplateMock')}}</small></div>
   </div><div v-if="images.length>1" class="th-game-template-thumbs"><component :is="'button'" v-for="(image,i) in images" :key="i" type="button" :aria-label="imageLabel(i)" :aria-pressed="index===i" @click="index=i"><span v-if="failed.has(image)">{{i+1}}</span><img v-else :src="image" alt="" @error="fail(image)"/></component></div>
  </section></div></Teleport>
 </span>
</template>
<script setup lang="ts">
import {computed,nextTick,onBeforeUnmount,onMounted,ref,watch} from 'vue'
import {copyBrowserText,trapDialog} from '../../../../packages/demo/web-ui'
import {observeReferenceHover} from '../../../../packages/demo/browser/reference-hover'
import {gameTemplateImages,type GameTemplateReference} from '../../../../packages/demo/conversation/game-template'
import {text as t} from '../../../../packages/demo/i18n'
import Icon from '../Icon.uvue'
import '../../../../packages/demo/visual/game-template.css'
import '../../../../packages/demo/visual/reference-hover.css'
const props=defineProps<{template:GameTemplateReference}>()
const root=ref<HTMLElement>(),dialog=ref<HTMLElement>(),open=ref(false),index=ref(0),copy=ref<'idle'|'done'|'failed'>('idle'),failed=ref(new Set<string>()),images=computed(()=>gameTemplateImages(props.template))
let releaseHover:(()=>void)|undefined,releaseDialog:(()=>void)|undefined,alive=true
onMounted(()=>{if(root.value)releaseHover=observeReferenceHover(root.value)})
onBeforeUnmount(()=>{alive=false;releaseDialog?.();releaseHover?.()})
watch(open,async value=>{releaseDialog?.();releaseDialog=undefined;if(value){await nextTick();if(open.value&&dialog.value)releaseDialog=trapDialog(dialog.value,()=>{open.value=false})}})
function show(){index.value=0;copy.value='idle';open.value=true}
function change(step:number){index.value=(index.value+step+images.value.length)%images.value.length}
function onKey(event:KeyboardEvent){if(images.value.length>1&&(event.key==='ArrowLeft'||event.key==='ArrowRight')){event.preventDefault();event.stopPropagation();change(event.key==='ArrowRight'?1:-1)}}
function fail(source:string){failed.value=new Set([...failed.value,source])}
function imageLabel(i:number){return t('gameTemplateImage').replace('{current}',String(i+1)).replace('{total}',String(images.value.length))}
async function copyPrompt(){try{const result=await copyBrowserText(props.template.prompt??'');if(alive)copy.value=result?'done':'failed'}catch{if(alive)copy.value='failed'}}
</script>
