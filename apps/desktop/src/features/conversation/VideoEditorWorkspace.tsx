import {useEffect,useMemo,useReducer,useRef} from 'react'
import {
 ASPECT_LABEL,ASPECT_PRESETS,VIDEO_LIBRARY,applyVideoEditorCommand,clipDuration,createVideoEditorProject,
 editorDuration,exportProgress,totalFrames,validVideoEditorProject,
 type VideoEditorClip,type VideoEditorCommand,type VideoEditorProject,
} from '../../../../../packages/demo/conversation/video-editor'
import {text as t} from '../../../../../packages/demo/i18n'
import {Icon} from '../../ui/Icon'
import css from './VideoEditorWorkspace.module.css'

type Action={kind:'command';command:VideoEditorCommand}|{kind:'progress';progress:number}|{kind:'replace';project:VideoEditorProject}
function reduce(project:VideoEditorProject,action:Action):VideoEditorProject {
 if(action.kind==='progress')return exportProgress(project,action.progress)
 if(action.kind==='replace')return validVideoEditorProject(action.project)?action.project:project
 const next=applyVideoEditorCommand(project,action.command)
 return next===project?project:next
}
function storageKey(id:string){return 'team-harness.video-editor.v1:'+id}
function loadProject(id:string,title:string):VideoEditorProject {
 const fallback=createVideoEditorProject(id,title)
 try{
  const saved:unknown=JSON.parse(sessionStorage.getItem(storageKey(id))??'null')
  if(!saved||!validVideoEditorProject(saved as VideoEditorProject))return fallback
  const project=saved as VideoEditorProject
  // A running export or generation cannot survive a reload: the page that owned the
  // timers is gone, so reopen in a stable state instead of replaying a stale dialog.
  return {...project,
    export:project.export.status==='idle'?project.export:{status:'idle',progress:0,quality:project.aspect},
    generation:project.generation.status==='running'?{...project.generation,status:'idle'}:project.generation}
 }catch{return fallback}
}
/** Reference chrome only: SDK rendering, real export and remote assets stay out of the demo. */
export function VideoEditorWorkspace({id,title,onClose}:{id:string;title:string;onClose:()=>void}){
 const [project,dispatch]=useReducer(reduce,undefined,()=>loadProject(id,title))
 const root=useRef<HTMLElement>(null),timer=useRef<ReturnType<typeof setInterval>>()
 const selected=project.clips.find(clip=>clip.id===project.selectedId)
 const duration=useMemo(()=>editorDuration(project),[project])
 const filter=useMemo(()=>`brightness(${1+project.adjustments.brightness/200}) saturate(${1+project.adjustments.saturation/100}) contrast(${1+project.adjustments.contrast/200})`,[project.adjustments])
 const run=(command:VideoEditorCommand)=>dispatch({kind:'command',command})
 useEffect(()=>{try{sessionStorage.setItem(storageKey(id),JSON.stringify(project))}catch{/* Local editing still works without storage. */}},[id,project])
 useEffect(()=>{if(project.generation.status!=='running')return;const timer2=setTimeout(()=>dispatch({kind:'command',command:{kind:'generation-done'}}),700);return()=>clearTimeout(timer2)},[project.generation])
 useEffect(()=>{
  if(project.export.status!=='running'){clearInterval(timer.current);return}
  timer.current=setInterval(()=>dispatch({kind:'progress',progress:(project.export.progress+20)}),240)
  return()=>clearInterval(timer.current)
 },[project.export.status,project.export.progress])
 useEffect(()=>{root.current?.focus({preventScroll:true})},[])
 if(!validVideoEditorProject(project))return null
 const stage=`${project.aspect==='16:9'?'16 / 9':project.aspect==='9:16'?'9 / 16':project.aspect==='1:1'?'1 / 1':'4 / 5'}`
 return <section ref={root} tabIndex={-1} className={css.workspace} data-testid="video-editor" data-video-editor="open" data-aspect={project.aspect} data-fullscreen={project.fullscreen} data-export={project.export.status}>
  <header className={css.bar}>
   <button type="button" className={css.icon} data-testid="video-editor-close" aria-label={t('videoEditorClose')} onClick={onClose}><Icon name="back" size={18}/></button>
   <div className={css.heading}><strong>{project.title}</strong><small>{t('videoEditorTimeline')} · {duration.toFixed(1)}s · {totalFrames(project)}f</small></div>
   <button type="button" className={css.text} data-testid="video-editor-library" aria-pressed={project.panel==='library'} onClick={()=>run({kind:'panel',panel:project.panel==='library'?'none':'library'})}>{t('videoEditorLibrary')}</button>
   <button type="button" className={css.text} data-testid="video-editor-generate" aria-pressed={project.panel==='generate'} onClick={()=>run({kind:'panel',panel:project.panel==='generate'?'none':'generate'})}>{t('videoEditorGenerate')}</button>
   <details className={css.menu}>
    <summary data-testid="video-editor-size" aria-label={t('videoEditorSize')}><span data-aspect-label>{ASPECT_LABEL[project.aspect]}</span><Icon name="down" size={14}/></summary>
    <div role="menu">{ASPECT_PRESETS.map(aspect=><button type="button" role="menuitemradio" aria-checked={project.aspect===aspect} key={aspect} data-video-aspect={aspect} onClick={()=>run({kind:'aspect',aspect})}>{ASPECT_LABEL[aspect]}</button>)}</div>
   </details>
   <button type="button" className={css.text} data-testid="video-editor-fullscreen" aria-pressed={project.fullscreen} onClick={()=>run({kind:'fullscreen',fullscreen:!project.fullscreen})}>{project.fullscreen?t('videoEditorExitFullscreen'):t('videoEditorFullscreen')}</button>
   <button type="button" className={css.primary} data-testid="video-editor-export" disabled={project.export.status==='running'} onClick={()=>run({kind:'export-start'})}>{t('videoEditorExport')}</button>
  </header>
  <div className={css.body} data-panel={project.panel}>
   {project.panel==='library'&&<aside className={css.side} data-testid="video-editor-assets"><h3>{t('videoEditorAssets')}</h3>
    <p>{t('videoEditorLibraryHint')}</p>
    <ul>{VIDEO_LIBRARY.map(item=><li key={item.id}><button type="button" data-library-id={item.id} onClick={()=>run({kind:'add-clip',clip:{id:id+':'+item.id,name:item.name,kind:item.kind,duration:item.duration,trimStart:0,trimEnd:item.duration,transition:'fade'}})}><Icon name={item.kind==='audio'?'microphone':item.kind==='image'?'image':'play'} size={16}/><span>{item.name}</span><small>{item.kind} · {item.duration}s</small></button></li>)}</ul>
   </aside>}
   {project.panel==='generate'&&<aside className={css.side} data-testid="video-editor-generator"><h3>{t('videoEditorGenerate')}</h3>
    <label>{t('videoEditorPrompt')}<textarea data-testid="video-editor-prompt" value={project.generation.prompt} maxLength={2000} rows={4} placeholder={t('videoEditorPromptHint')} onChange={event=>run({kind:'prompt',value:event.currentTarget.value})}/></label>
    <button type="button" data-prompt-sample onClick={()=>run({kind:'prompt',value:'森林晨雾中的长镜头，缓慢推进'})}>{t('videoEditorPromptSample')}</button>
    <div className={css.row}>{(['image','video'] as const).map(media=><button type="button" key={media} data-video-media={media} aria-pressed={project.generation.media===media} onClick={()=>run({kind:'generate',media,prompt:project.generation.prompt||'示例提示词',quality:project.generation.quality})}>{media==='image'?t('videoEditorImage'):t('videoEditorClip')}</button>)}</div>
    <label>{t('videoEditorQuality')}<select data-testid="video-editor-quality" value={project.generation.quality} onChange={event=>run({kind:'generate',media:project.generation.media,prompt:project.generation.prompt||'示例提示词',quality:event.currentTarget.value as 'fast'|'quality'})}><option value="fast">Fast</option><option value="quality">Quality</option></select></label>
    <button type="button" className={css.primary} data-testid="video-editor-generate-run" disabled={!project.generation.prompt.trim()||project.generation.status==='running'} onClick={()=>run({kind:'generate',media:project.generation.media,prompt:project.generation.prompt,quality:project.generation.quality})}>{project.generation.status==='running'?t('videoEditorGenerating'):t('videoEditorGenerateRun')}</button>
    <small data-testid="video-editor-generator-state">{project.generation.status==='done'?t('videoEditorGenerated').replace('{count}',String(project.generation.added??0)):t('videoEditorMock')}</small>
   </aside>}
   <main className={css.main}>
    <div className={css.stage} data-testid="video-editor-stage" style={{aspectRatio:stage,filter}}>
     <div className={css.frame}>
      <span className={css.clip}>{selected?selected.name:t('videoEditorEmpty')}</span>
      {project.texts.map(text=><span key={text.id} className={css['preset'+text.preset.charAt(0).toUpperCase()+text.preset.slice(1)]} data-video-text={text.preset}>{text.value}</span>)}
     </div>
    </div>
    <section className={css.timeline} data-testid="video-editor-timeline">
     <header><strong>{t('videoEditorTimeline')}</strong><span>{project.clips.length} {t('videoEditorClips')}</span></header>
     <ol>{project.clips.map((clip,index)=><li key={clip.id} data-clip-id={clip.id} data-clip-selected={clip.id===project.selectedId} data-clip-kind={clip.kind}>
      <button type="button" className={css.clipButton} data-clip-select={clip.id} aria-pressed={clip.id===project.selectedId} onClick={()=>run({kind:'select',clipId:clip.id})}><span>{index+1}</span><strong>{clip.name}</strong><small>{clipDuration(clip).toFixed(1)}s{clip.muted?' · 静音':''}</small></button>
     </li>)}</ol>
     {selected&&<div className={css.trim} data-testid="video-editor-trim">
      <label>{t('videoEditorTrimStart')}<input type="range" min={0} max={Math.max(0,selected.duration-1)} step={0.5} value={selected.trimStart} data-trim-start onChange={event=>run({kind:'trim',clipId:selected.id,trimStart:Number(event.currentTarget.value),trimEnd:selected.trimEnd})}/></label>
      <label>{t('videoEditorTrimEnd')}<input type="range" min={1} max={selected.duration} step={0.5} value={selected.trimEnd} data-trim-end onChange={event=>run({kind:'trim',clipId:selected.id,trimStart:selected.trimStart,trimEnd:Number(event.currentTarget.value)})}/></label>
      <div className={css.row} data-testid="video-editor-nudge">
       <button type="button" data-trim-start-dec aria-label={t('videoEditorTrimEarlier')} onClick={()=>run({kind:'trim',clipId:selected.id,trimStart:selected.trimStart-0.5,trimEnd:selected.trimEnd})}>−0.5</button>
       <button type="button" data-trim-start-inc aria-label={t('videoEditorTrimLater')} onClick={()=>run({kind:'trim',clipId:selected.id,trimStart:selected.trimStart+0.5,trimEnd:selected.trimEnd})}>+0.5</button>
       <button type="button" data-trim-end-dec aria-label={t('videoEditorTrimShorter')} onClick={()=>run({kind:'trim',clipId:selected.id,trimStart:selected.trimStart,trimEnd:selected.trimEnd-0.5})}>−0.5</button>
       <button type="button" data-trim-end-inc aria-label={t('videoEditorTrimLonger')} onClick={()=>run({kind:'trim',clipId:selected.id,trimStart:selected.trimStart,trimEnd:selected.trimEnd+0.5})}>+0.5</button>
      </div>
      <div className={css.row}>
       <button type="button" data-clip-split onClick={()=>run({kind:'split',clipId:selected.id,at:(selected.trimStart+selected.trimEnd)/2})}>{t('videoEditorSplit')}</button>
       <button type="button" data-clip-left onClick={()=>run({kind:'move',clipId:selected.id,direction:'left'})}>{t('videoEditorMoveLeft')}</button>
       <button type="button" data-clip-right onClick={()=>run({kind:'move',clipId:selected.id,direction:'right'})}>{t('videoEditorMoveRight')}</button>
       <button type="button" data-clip-mute aria-pressed={!!selected.muted} onClick={()=>run({kind:'mute',clipId:selected.id,muted:!selected.muted})}>{selected.muted?t('videoEditorUnmute'):t('videoEditorMute')}</button>
       <button type="button" data-clip-remove disabled={project.clips.length<=1} onClick={()=>run({kind:'remove-clip',clipId:selected.id})}>{t('videoEditorRemove')}</button>
      </div>
     </div>}
    </section>
    <section className={css.adjust} data-testid="video-editor-adjust">
     {(['brightness','saturation','contrast'] as const).map(key=><label key={key}>{t(key==='brightness'?'videoEditorBrightness':key==='saturation'?'videoEditorSaturation':'videoEditorContrast')}<input type="range" min={-100} max={100} step={5} value={project.adjustments[key]} data-adjust={key} onChange={event=>run({kind:'adjust',key,value:Number(event.currentTarget.value)})}/><button type="button" className={css.nudge} data-adjust-inc={key} aria-label={t('videoEditorAdjustMore')} onClick={()=>run({kind:'adjust',key,value:project.adjustments[key]+20})}>+20</button></label>)}
     <div className={css.row}>{(['title','headline','paragraph'] as const).map(preset=><button type="button" key={preset} data-text-preset={preset} onClick={()=>run({kind:'text',preset,value:(preset==='title'?t('videoEditorPresetTitle'):preset==='headline'?t('videoEditorPresetHeadline'):t('videoEditorPresetParagraph'))+' '+String(project.texts.length+1)})}>{preset==='title'?'Title':preset==='headline'?'Headline':'Paragraph'}</button>)}</div>
    </section>
   </main>
  </div>
  {project.export.status!=='idle'&&<div className={css.export} role="dialog" aria-modal="true" aria-label={t('videoEditorExport')} data-testid="video-editor-export-dialog" data-export-status={project.export.status}>
   <div>
    <h3>{project.export.status==='running'?t('videoEditorExporting'):project.export.status==='done'?t('videoEditorExportDone'):project.export.status==='cancelled'?t('videoEditorExportCancelled'):t('videoEditorExportFailed')}</h3>
    <progress max={100} value={project.export.progress} data-export-progress/>
    <p>{project.export.status==='done'?t('videoEditorExportHint').replace('{size}',ASPECT_LABEL[project.export.quality]):t('videoEditorExportKeep').replace('{value}',String(project.export.progress))}</p>
    <div className={css.row}>
     {project.export.status==='running'&&<button type="button" data-export-cancel onClick={()=>run({kind:'export-cancel'})}>{t('videoEditorExportCancel')}</button>}
     {project.export.status==='done'&&<button type="button" data-export-close onClick={()=>run({kind:'panel',panel:'none'})}>{t('videoEditorExportDoneClose')}</button>}
     {project.export.status!=='running'&&<button type="button" data-export-dismiss onClick={()=>dispatch({kind:'replace',project:{...project,export:{status:'idle',progress:0,quality:project.aspect}}})}>{t('videoEditorExportDismiss')}</button>}
    </div>
   </div>
  </div>}
 </section>
}
