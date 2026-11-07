<template>
 <section class="th-video-editor" data-testid="video-editor" data-video-editor="open" :data-aspect="project.aspect" :data-export="project.export.status">
  <header class="th-video-editor-bar">
   <component :is="'button'" type="button" data-testid="video-editor-close" :aria-label="t('videoEditorClose')" @click="onClose"><Icon name="back" :size="18"/></component>
   <div class="th-video-editor-heading"><strong>{{project.title}}</strong><small>{{t('videoEditorTimeline')}} · {{duration.toFixed(1)}}s</small></div>
   <component :is="'button'" type="button" data-testid="video-editor-library" :aria-pressed="project.panel==='library'" @click="run({kind:'panel',panel:project.panel==='library'?'none':'library'})">{{t('videoEditorLibrary')}}</component>
   <component :is="'button'" type="button" data-testid="video-editor-generate" :aria-pressed="project.panel==='generate'" @click="run({kind:'panel',panel:project.panel==='generate'?'none':'generate'})">{{t('videoEditorGenerate')}}</component>
   <select data-testid="video-editor-size" :aria-label="t('videoEditorSize')" :value="project.aspect" @change="run({kind:'aspect',aspect:($event.target as HTMLSelectElement).value as VideoAspect})"><option v-for="aspect in ASPECT_PRESETS" :key="aspect" :value="aspect">{{aspect}}</option></select>
  </header>
  <div class="th-video-editor-body" :data-panel="project.panel">
   <aside v-if="project.panel==='library'" data-testid="video-editor-assets"><h3>{{t('videoEditorAssets')}}</h3>
    <p>{{t('videoEditorLibraryHint')}}</p>
    <component :is="'button'" type="button" v-for="item in VIDEO_LIBRARY" :key="item.id" :data-library-id="item.id" @click="run({kind:'add-clip',clip:{id:id+':'+item.id,name:item.name,kind:item.kind,duration:item.duration,trimStart:0,trimEnd:item.duration,transition:'fade'}})"><Icon :name="item.kind==='audio'?'microphone':item.kind==='image'?'image':'play'" :size="16"/><span>{{item.name}}</span><small>{{item.kind}} · {{item.duration}}s</small></component>
   </aside>
   <aside v-if="project.panel==='generate'" data-testid="video-editor-generator"><h3>{{t('videoEditorGenerate')}}</h3>
    <textarea data-testid="video-editor-prompt" :value="project.generation.prompt" :maxlength="2000" :placeholder="t('videoEditorPromptHint')" @input="run({kind:'prompt',value:($event.target as HTMLTextAreaElement).value})"/>
    <component :is="'button'" type="button" data-prompt-sample @click="run({kind:'prompt',value:'森林晨雾中的长镜头，缓慢推进'})">{{t('videoEditorPromptSample')}}</component>
    <component :is="'button'" type="button" data-testid="video-editor-generate-run" :disabled="!project.generation.prompt.trim()||project.generation.status==='running'" @click="run({kind:'generate',media:project.generation.media,prompt:project.generation.prompt,quality:project.generation.quality})">{{project.generation.status==='running'?t('videoEditorGenerating'):t('videoEditorGenerateRun')}}</component>
    <small data-testid="video-editor-generator-state">{{project.generation.status==='done'?t('videoEditorGenerated').replace('{count}',String(project.generation.added||0)):t('videoEditorMock')}}</small>
   </aside>
   <main>
    <div class="th-video-editor-stage" data-testid="video-editor-stage" :style="{aspectRatio:aspectRatio,filter:stageFilter}">
     <span class="th-video-editor-clip">{{selected?selected.name:t('videoEditorEmpty')}}</span>
     <span v-for="text in project.texts" :key="text.id" :data-video-text="text.preset" :class="'th-video-editor-'+text.preset">{{text.value}}</span>
    </div>
    <section class="th-video-editor-timeline" data-testid="video-editor-timeline">
     <header><strong>{{t('videoEditorTimeline')}}</strong><span>{{project.clips.length}} {{t('videoEditorClips')}}</span></header>
     <div class="th-video-editor-clips"><component :is="'button'" type="button" v-for="(clip,index) in project.clips" :key="clip.id" :data-clip-select="clip.id" :data-clip-selected="clip.id===project.selectedId" :aria-pressed="clip.id===project.selectedId" @click="run({kind:'select',clipId:clip.id})"><span>{{index+1}}</span><strong>{{clip.name}}</strong><small>{{(clip.trimEnd-clip.trimStart).toFixed(1)}}s</small></component></div>
     <div v-if="selected" class="th-video-editor-trim" data-testid="video-editor-trim">
      <label>{{t('videoEditorTrimStart')}}<input type="range" :min="0" :max="Math.max(0,selected.duration-1)" step="0.5" :value="selected.trimStart" data-trim-start @input="run({kind:'trim',clipId:selected!.id,trimStart:Number(($event.target as HTMLInputElement).value),trimEnd:selected!.trimEnd})"/></label>
      <label>{{t('videoEditorTrimEnd')}}<input type="range" :min="1" :max="selected.duration" step="0.5" :value="selected.trimEnd" data-trim-end @input="run({kind:'trim',clipId:selected!.id,trimStart:selected!.trimStart,trimEnd:Number(($event.target as HTMLInputElement).value)})"/></label>
      <div class="th-video-editor-row" data-testid="video-editor-nudge">
       <component :is="'button'" type="button" data-trim-end-dec @click="run({kind:'trim',clipId:selected!.id,trimStart:selected!.trimStart,trimEnd:selected!.trimEnd-0.5})">−0.5</component>
       <component :is="'button'" type="button" data-trim-end-inc @click="run({kind:'trim',clipId:selected!.id,trimStart:selected!.trimStart,trimEnd:selected!.trimEnd+0.5})">+0.5</component>
      </div>
      <div class="th-video-editor-row">
       <component :is="'button'" type="button" data-clip-split @click="run({kind:'split',clipId:selected!.id,at:(selected!.trimStart+selected!.trimEnd)/2})">{{t('videoEditorSplit')}}</component>
       <component :is="'button'" type="button" data-clip-left @click="run({kind:'move',clipId:selected!.id,direction:'left'})">{{t('videoEditorMoveLeft')}}</component>
       <component :is="'button'" type="button" data-clip-right @click="run({kind:'move',clipId:selected!.id,direction:'right'})">{{t('videoEditorMoveRight')}}</component>
       <component :is="'button'" type="button" data-clip-mute :aria-pressed="!!selected!.muted" @click="run({kind:'mute',clipId:selected!.id,muted:!selected!.muted})">{{selected!.muted?t('videoEditorUnmute'):t('videoEditorMute')}}</component>
       <component :is="'button'" type="button" data-clip-remove :disabled="project.clips.length<=1" @click="run({kind:'remove-clip',clipId:selected!.id})">{{t('videoEditorRemove')}}</component>
       <component :is="'button'" type="button" data-testid="video-editor-export" :disabled="project.export.status==='running'" @click="run({kind:'export-start'})">{{t('videoEditorExport')}}</component>
      </div>
     </div>
    </section>
    <section class="th-video-editor-adjust" data-testid="video-editor-adjust">
     <label v-for="key in (['brightness','saturation','contrast'] as const)" :key="key">{{key==='brightness'?t('videoEditorBrightness'):key==='saturation'?t('videoEditorSaturation'):t('videoEditorContrast')}}<input type="range" min="-100" max="100" step="5" :value="project.adjustments[key]" :data-adjust="key" @input="run({kind:'adjust',key,value:Number(($event.target as HTMLInputElement).value)})"/><component :is="'button'" type="button" :data-adjust-inc="key" @click="run({kind:'adjust',key,value:project.adjustments[key]+20})">+20</component></label>
     <div class="th-video-editor-row"><component :is="'button'" type="button" v-for="preset in (['title','headline','paragraph'] as const)" :key="preset" :data-text-preset="preset" @click="run({kind:'text',preset,value:(preset==='title'?t('videoEditorPresetTitle'):preset==='headline'?t('videoEditorPresetHeadline'):t('videoEditorPresetParagraph'))+' '+String(project.texts.length+1)})">{{preset}}</component></div>
    </section>
   </main>
  </div>
  <div v-if="project.export.status!=='idle'" class="th-video-editor-export" data-testid="video-editor-export-dialog" :data-export-status="project.export.status">
   <h3>{{project.export.status==='running'?t('videoEditorExporting'):project.export.status==='done'?t('videoEditorExportDone'):t('videoEditorExportCancelled')}}</h3>
   <progress max="100" :value="project.export.progress" data-export-progress/>
   <component :is="'button'" v-if="project.export.status==='running'" type="button" data-export-cancel @click="run({kind:'export-cancel'})">{{t('videoEditorExportCancel')}}</component>
   <component :is="'button'" v-else type="button" data-export-dismiss @click="reset()">{{t('videoEditorExportDismiss')}}</component>
  </div>
 </section>
</template>
<script setup lang="ts">
import {computed,onBeforeUnmount,onMounted,ref,watch} from 'vue'
import {ASPECT_PRESETS,applyVideoEditorCommand,clipDuration,createVideoEditorProject,editorDuration,exportProgress,validVideoEditorProject,VIDEO_LIBRARY,type VideoAspect,type VideoEditorCommand,type VideoEditorProject} from '../../../../packages/demo/conversation/video-editor'
import {text as t} from '../../../../packages/demo/i18n'
import Icon from '../Icon.uvue'
const props=defineProps<{id:string;title:string;onClose:()=>void}>()
const key='team-harness.video-editor.v1:'+props.id
function load():VideoEditorProject{
 const fallback=createVideoEditorProject(props.id,props.title)
 try{
  const saved:unknown=JSON.parse(sessionStorage.getItem(key)||'null')
  if(!saved||!validVideoEditorProject(saved as VideoEditorProject))return fallback
  const project=saved as VideoEditorProject
  return {...project,
   export:project.export.status==='idle'?project.export:{status:'idle',progress:0,quality:project.aspect},
   generation:project.generation.status==='running'?{...project.generation,status:'idle'}:project.generation}
 }catch{return fallback}
}
const project=ref<VideoEditorProject>(load())
const duration=computed(()=>editorDuration(project.value))
const selected=computed(()=>project.value.clips.find(clip=>clip.id===project.value.selectedId))
const stageFilter=computed(()=>`brightness(${1+project.value.adjustments.brightness/200}) saturate(${1+project.value.adjustments.saturation/100}) contrast(${1+project.value.adjustments.contrast/200})`)
const aspectRatio=computed(()=>project.value.aspect==='16:9'?'16 / 9':project.value.aspect==='9:16'?'9 / 16':project.value.aspect==='1:1'?'1 / 1':'4 / 5')
let tick:ReturnType<typeof setInterval>|undefined,generate:ReturnType<typeof setTimeout>|undefined
function run(command:VideoEditorCommand){const next=applyVideoEditorCommand(project.value,command);if(next!==project.value)project.value=next}
function reset(){project.value={...project.value,export:{status:'idle',progress:0,quality:project.value.aspect}}}
watch(project,value=>{try{sessionStorage.setItem(key,JSON.stringify(value))}catch{/* local editing still works */}},{deep:true})
watch(()=>project.value.export.status,status=>{
 clearInterval(tick)
 if(status!=='running')return
 tick=setInterval(()=>{project.value=exportProgress(project.value,project.value.export.progress+20)},240)
})
watch(()=>project.value.generation.status,status=>{
 clearTimeout(generate)
 if(status!=='running')return
 generate=setTimeout(()=>run({kind:'generation-done'}),700)
})
onMounted(()=>{if(project.value.generation.status==='running')project.value={...project.value,generation:{...project.value.generation,status:'idle'}}})
onBeforeUnmount(()=>{clearInterval(tick);clearTimeout(generate)})
defineExpose({project,run})
</script>
<style scoped>
.th-video-editor{position:relative;display:flex;flex-direction:column;height:100%;min-height:0;background:var(--surface);color:var(--text);overflow:hidden}
.th-video-editor-bar{display:flex;align-items:center;gap:6px;min-height:48px;padding:0 10px;border-bottom:1px solid var(--line)}
.th-video-editor-bar button{min-height:32px;padding:6px 8px;border:0;border-radius:8px;background:transparent;color:var(--secondary);font:inherit;font-size:12px}
.th-video-editor-bar select{max-width:88px;min-height:28px;border:1px solid var(--line);border-radius:8px;background:var(--surface);color:var(--text);font:inherit;font-size:11px}
.th-video-editor-bar button[aria-pressed=true]{background:var(--surface3);color:var(--text)}
.th-video-editor-heading{display:flex;flex-direction:column;min-width:0;margin-right:auto}
.th-video-editor-heading strong{font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.th-video-editor-heading small{font-size:10px;color:var(--muted)}
.th-video-editor-body{display:flex;flex-direction:column;min-height:0;flex:1;overflow:auto}
.th-video-editor-body aside{display:flex;flex-direction:column;gap:8px;padding:10px;border-bottom:1px solid var(--line);background:var(--surface2)}
.th-video-editor-body aside h3{margin:0;font-size:12px}
.th-video-editor-body aside p{margin:0;font-size:11px;color:var(--muted)}
.th-video-editor-body aside button{display:flex;align-items:center;gap:6px;min-height:34px;padding:6px 8px;border:1px solid var(--line);border-radius:8px;background:var(--surface);color:var(--text);font:inherit;font-size:12px;text-align:left}
.th-video-editor-body aside small{color:var(--muted);font-size:10px}
.th-video-editor-body aside textarea{box-sizing:border-box;width:100%;min-height:74px;padding:8px;border:1px solid var(--line);border-radius:8px;background:var(--surface);color:var(--text);font:inherit;font-size:12px}
.th-video-editor-body main{display:flex;flex-direction:column;gap:10px;padding:10px;min-height:0}
.th-video-editor-stage{position:relative;display:flex;flex-direction:column;justify-content:flex-end;gap:4px;width:100%;max-height:220px;padding:10px;box-sizing:border-box;border:1px solid var(--line);border-radius:10px;background:linear-gradient(160deg,#e9eaec,#cfd3d8);overflow:hidden}
.th-video-editor-clip{position:absolute;top:8px;left:10px;font-size:10px;color:#3b3f45}
.th-video-editor-title{font-size:16px;font-weight:600;color:#1a1a19}
.th-video-editor-headline{font-size:13px;font-weight:600;color:#2a2c30}
.th-video-editor-paragraph{font-size:11px;color:#3b3f45}
.th-video-editor-timeline{display:flex;flex-direction:column;gap:6px;padding:8px;border:1px solid var(--line);border-radius:10px}
.th-video-editor-timeline header{display:flex;justify-content:space-between;font-size:11px;color:var(--muted)}
.th-video-editor-timeline header strong{color:var(--text)}
.th-video-editor-clips{display:flex;gap:6px;overflow-x:auto}
.th-video-editor-clips button{display:flex;flex-direction:column;gap:2px;min-width:104px;padding:6px;border:1px solid var(--line);border-radius:8px;background:var(--surface2);color:var(--text);font:inherit;font-size:11px;text-align:left}
.th-video-editor-clips button[data-clip-selected=true]{border-color:var(--accent);background:var(--surface3)}
.th-video-editor-clips small{color:var(--muted);font-size:10px}
.th-video-editor-trim{display:flex;flex-direction:column;gap:6px;padding-top:6px;border-top:1px solid var(--line)}
.th-video-editor-trim label{display:flex;flex-direction:column;gap:2px;font-size:10px;color:var(--muted)}
.th-video-editor-row{display:flex;flex-wrap:wrap;gap:6px}
.th-video-editor-row button{min-height:30px;padding:5px 8px;border:1px solid var(--line);border-radius:8px;background:var(--surface);color:var(--text);font:inherit;font-size:11px}
.th-video-editor-adjust{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;padding:8px;border:1px solid var(--line);border-radius:10px}
.th-video-editor-adjust label{display:flex;flex-direction:column;gap:2px;font-size:10px;color:var(--muted)}
.th-video-editor-adjust label button{min-height:24px;border:1px solid var(--line);border-radius:6px;background:var(--surface);color:var(--text);font-size:10px}
.th-video-editor-export{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:16px;background:var(--dialog-mask)}
.th-video-editor-export h3{margin:0;font-size:14px}
.th-video-editor-export progress{width:min(240px,80%)}
.th-video-editor-export button{min-height:32px;padding:6px 12px;border:1px solid var(--line);border-radius:8px;background:var(--surface);color:var(--text);font:inherit;font-size:12px}
</style>
