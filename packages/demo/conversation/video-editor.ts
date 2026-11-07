/**
 * Local video workspace modelled on the recovered Manus video module.
 *
 * The reference editor is a thin chrome around a third-party creative SDK; the SDK, the
 * export pipeline and every remote capability stay out of this demo. What is reproduced
 * here is the part the reference owns itself: a 48px toolbar, an asset library, a
 * generate panel with mode/quality, a clip timeline with trim/split/reorder, aspect
 * presets, text presets, image adjustments and an export progress dialog. All commands
 * are pure and record local state only.
 */
export type VideoAspect='16:9'|'9:16'|'1:1'|'4:5'
export type VideoClipKind='video'|'image'|'audio'
export interface VideoEditorClip {
 id:string;name:string;kind:VideoClipKind;duration:number;trimStart:number;trimEnd:number;
 muted?:boolean;transition?:'none'|'fade'|'wipe'|'slide'|'zoom'
}
export interface VideoEditorText {id:string;preset:'title'|'headline'|'paragraph';value:string}
export interface VideoEditorAdjustments {brightness:number;saturation:number;contrast:number}
export interface VideoEditorExport {status:'idle'|'running'|'done'|'cancelled'|'failed';progress:number;quality:VideoAspect}
export interface VideoEditorGeneration {media:'image'|'video';prompt:string;quality:'fast'|'quality';status:'idle'|'running'|'done';added?:number}
export interface VideoEditorProject {
 schema:1;id:string;title:string;aspect:VideoAspect;clips:VideoEditorClip[];texts:VideoEditorText[];
 adjustments:VideoEditorAdjustments;selectedId?:string;panel:'library'|'generate'|'none';fullscreen:boolean;
 export:VideoEditorExport;generation:VideoEditorGeneration;
}
export type VideoEditorCommand =
 |{kind:'select';clipId:string}
 |{kind:'add-clip';clip:VideoEditorClip}
 |{kind:'remove-clip';clipId:string}
 |{kind:'trim';clipId:string;trimStart:number;trimEnd:number}
 |{kind:'split';clipId:string;at:number}
 |{kind:'move';clipId:string;direction:'left'|'right'}
 |{kind:'mute';clipId:string;muted:boolean}
 |{kind:'aspect';aspect:VideoAspect}
 |{kind:'text';preset:'title'|'headline'|'paragraph';value:string}
 |{kind:'adjust';key:keyof VideoEditorAdjustments;value:number}
 |{kind:'panel';panel:'library'|'generate'|'none'}
 |{kind:'fullscreen';fullscreen:boolean}
 |{kind:'prompt';value:string}
 |{kind:'generate';media:'image'|'video';prompt:string;quality:'fast'|'quality'}
 |{kind:'generation-done'}
 |{kind:'export-start'}
 |{kind:'export-cancel'}
 |{kind:'export-failed'}

export const ASPECT_PRESETS:VideoAspect[]=['16:9','9:16','1:1','4:5']
export const ASPECT_LABEL:Record<VideoAspect,string>={
 '16:9':'Full HD (16:9)','9:16':'Full HD vertical (9:16)','1:1':'Square (1:1)','4:5':'Instagram vertical (4:5)',
}
/** Recorded library entries; the demo never fetches stock footage. */
export const VIDEO_LIBRARY:{id:string;name:string;kind:VideoClipKind;duration:number}[]=[
 {id:'library-forest',name:'森林晨雾',kind:'video',duration:8},
 {id:'library-city',name:'夜间街景',kind:'video',duration:6},
 {id:'library-poster',name:'海报静帧',kind:'image',duration:4},
 {id:'library-score',name:'轻弦乐',kind:'audio',duration:20},
]
const MIN_CLIP=1
const clamp=(value:number,min:number,max:number)=>Math.min(max,Math.max(min,value))
export function editorDuration(project:VideoEditorProject):number {
 return project.clips.reduce((total,clip)=>total+Math.max(0,clip.trimEnd-clip.trimStart),0)
}
export function clipDuration(clip:VideoEditorClip):number{return Math.max(0,clip.trimEnd-clip.trimStart)}
export function totalFrames(project:VideoEditorProject,fps=30):number{return Math.round(editorDuration(project)*fps)}

export function createVideoEditorProject(id:string,title:string):VideoEditorProject {
 return {schema:1,id,title,aspect:'16:9',
  clips:[{id:id+':clip-1',name:'开场镜头',kind:'video',duration:8,trimStart:0,trimEnd:8,transition:'fade'},
         {id:id+':clip-2',name:'产品特写',kind:'image',duration:4,trimStart:0,trimEnd:4,transition:'none'}],
  texts:[{id:id+':text-1',preset:'title',value:title}],
  adjustments:{brightness:0,saturation:0,contrast:0},
  selectedId:id+':clip-1',panel:'none',fullscreen:false,
  export:{status:'idle',progress:0,quality:'16:9'},
  generation:{media:'video',prompt:'',quality:'fast',status:'idle'}}
}

/** Pure command application; a rejected command returns the same object so callers can ignore it. */
export function applyVideoEditorCommand(project:VideoEditorProject,command:VideoEditorCommand):VideoEditorProject {
 const next=structuredCloneProject(project)
 const selected=next.clips.find(clip=>clip.id===next.selectedId)
 const target=(id:string)=>next.clips.find(clip=>clip.id===id)
 switch(command.kind){
  case 'select':{if(!next.clips.some(clip=>clip.id===command.clipId))return project;next.selectedId=command.clipId;return next}
  case 'add-clip':{
   if(next.clips.length>=12||!command.clip.id||next.clips.some(clip=>clip.id===command.clip.id))return project
   const clip={...command.clip,trimStart:0,trimEnd:clamp(command.clip.duration,MIN_CLIP,command.clip.duration),duration:command.clip.duration}
   next.clips.push(clip);next.selectedId=clip.id;return next}
  case 'remove-clip':{
   if(next.clips.length<=1)return project
   const index=next.clips.findIndex(clip=>clip.id===command.clipId)
   if(index<0)return project
   next.clips.splice(index,1)
   if(next.selectedId===command.clipId)next.selectedId=next.clips[Math.min(index,next.clips.length-1)]!.id
   return next}
  case 'trim':{
   const clip=target(command.clipId)
   if(!clip)return project
   const start=clamp(command.trimStart,0,clip.duration-MIN_CLIP)
   const end=clamp(command.trimEnd,start+MIN_CLIP,clip.duration)
   if(start===clip.trimStart&&end===clip.trimEnd)return project
   clip.trimStart=start;clip.trimEnd=end;return next}
  case 'split':{
   const clip=target(command.clipId)
   if(!clip||next.clips.length>=12)return project
   if(command.at<=clip.trimStart+MIN_CLIP||command.at>=clip.trimEnd-MIN_CLIP)return project
   const index=next.clips.indexOf(clip)
   const tail:VideoEditorClip={...clip,id:clip.id+':b'+String(next.clips.length),trimStart:command.at,trimEnd:clip.trimEnd,transition:'none'}
   clip.trimEnd=command.at
   next.clips.splice(index+1,0,tail)
   return next}
  case 'move':{
   const clip=target(command.clipId)
   if(!clip)return project
   const index=next.clips.indexOf(clip),slot=command.direction==='left'?index-1:index+1
   if(slot<0||slot>=next.clips.length)return project
   next.clips[index]=next.clips[slot]!;next.clips[slot]=clip
   return next}
  case 'mute':{
   const clip=target(command.clipId)
   if(!clip)return project
   clip.muted=command.muted;return next}
  case 'aspect':{
   if(!ASPECT_PRESETS.includes(command.aspect)||next.aspect===command.aspect)return project
   next.aspect=command.aspect;next.export.quality=command.aspect;return next}
  case 'text':{
   if(!command.value.trim())return project
   const presetId=next.id+':text-'+command.preset
   const existing=next.texts.find(item=>item.id===presetId)
   if(existing)existing.value=command.value.slice(0,200)
   else next.texts.push({id:presetId,preset:command.preset,value:command.value.slice(0,200)})
   return next}
  case 'adjust':{
   const value=clamp(Math.round(command.value),-100,100)
   if(next.adjustments[command.key]===value)return project
   next.adjustments[command.key]=value;return next}
  case 'panel':{
   next.panel=command.panel;return next}
  case 'fullscreen':{
   next.fullscreen=command.fullscreen;return next}
  case 'prompt':{
   next.generation={...next.generation,prompt:command.value.slice(0,2000)};return next}
  case 'generate':{
   if(!command.prompt.trim())return project
   next.generation={media:command.media,prompt:command.prompt.slice(0,2000),quality:command.quality,status:'running'}
   next.panel='generate'
   return next}
  case 'generation-done':{
   if(next.generation.status!=='running')return project
   next.generation.status='done'
   next.generation.added=(next.generation.added??0)+1
   const ordinal=next.clips.length+1
   next.clips.push({id:next.id+':generated-'+String(ordinal),name:(next.generation.media==='image'?'生成图像 ':'生成片段 ')+String(ordinal),kind:next.generation.media==='image'?'image':'video',duration:5,trimStart:0,trimEnd:5,transition:'fade'})
   next.selectedId=next.clips.at(-1)!.id
   return next}
  case 'export-start':{
   if(!next.clips.length||next.export.status==='running')return project
   next.export={status:'running',progress:0,quality:next.aspect};return next}
  case 'export-cancel':{
   if(next.export.status!=='running')return project
   next.export={...next.export,status:'cancelled',progress:0};return next}
  case 'export-failed':{
   if(next.export.status!=='running')return project
   next.export={...next.export,status:'failed',progress:0};return next}
 }
 return project
}

/** Export progress is time-driven in the UI; the model only records the bounded value. */
export function exportProgress(project:VideoEditorProject,progress:number):VideoEditorProject {
 if(project.export.status!=='running')return project
 const next=structuredCloneProject(project),value=clamp(Math.round(progress),0,100)
 next.export.progress=value
 if(value>=100)next.export.status='done'
 return next
}

export function validVideoEditorProject(project:VideoEditorProject):boolean {
 const named=(value:unknown,max:number)=>typeof value==='string'&&!!value.trim()&&value.length<=max
 if(!project||typeof project!=='object'||project.schema!==1||!named(project.id,200)||!named(project.title,200))return false
 if(!ASPECT_PRESETS.includes(project.aspect)||!Array.isArray(project.clips)||!project.clips.length||project.clips.length>12)return false
 const ids=new Set<string>()
 for(const clip of project.clips){
  if(!named(clip.id,300)||ids.has(clip.id)||!named(clip.name,200)||!['video','image','audio'].includes(clip.kind))return false
  if(!Number.isFinite(clip.duration)||clip.duration<=0||!Number.isFinite(clip.trimStart)||!Number.isFinite(clip.trimEnd))return false
  if(clip.trimStart<0||clip.trimEnd>clip.duration||clip.trimEnd-clip.trimStart<MIN_CLIP)return false
  ids.add(clip.id)
 }
 if(project.selectedId!==undefined&&!ids.has(project.selectedId))return false
 if(!Array.isArray(project.texts)||project.texts.length>12||project.texts.some(item=>!named(item.id,300)||!['title','headline','paragraph'].includes(item.preset)||!named(item.value,200)))return false
 const bounded=(value:number)=>Number.isFinite(value)&&value>=-100&&value<=100
 if(!bounded(project.adjustments.brightness)||!bounded(project.adjustments.saturation)||!bounded(project.adjustments.contrast))return false
 if(!['library','generate','none'].includes(project.panel)||typeof project.fullscreen!=='boolean')return false
 if(!['idle','running','done','cancelled','failed'].includes(project.export.status)||project.export.progress<0||project.export.progress>100||!ASPECT_PRESETS.includes(project.export.quality))return false
 if(!['image','video'].includes(project.generation.media)||typeof project.generation.prompt!=='string'||project.generation.prompt.length>2000||!['fast','quality'].includes(project.generation.quality)||!['idle','running','done'].includes(project.generation.status))return false
 return true
}

function structuredCloneProject(project:VideoEditorProject):VideoEditorProject {
 return {schema:1,id:project.id,title:project.title,aspect:project.aspect,clips:project.clips.map(clip=>({...clip})),
  texts:project.texts.map(item=>({...item})),adjustments:{...project.adjustments},selectedId:project.selectedId,
  panel:project.panel,fullscreen:project.fullscreen,export:{...project.export},generation:{...project.generation}}
}
