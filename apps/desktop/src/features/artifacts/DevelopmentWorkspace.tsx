import {useState,useRef} from 'react'
import {Button} from '@deepseek-ai/dsh-client-ui-primitives'
import type {Artifact,Task,Snapshot} from '../../../../../packages/demo/model'
import {developmentWorkspaceView} from '../../../../../packages/demo/artifacts/presentation'
import {directions,stageLabel,developmentPages,pageLabel,anchorLabel,developmentChanges,developmentSource,type DevelopmentAnchor,type DevelopmentCommand} from '../../../../../packages/demo/development'
import {text as t} from '../../../../../packages/demo/i18n'
import {DevelopmentApp} from './DevelopmentApp'
import {Icon} from '../../ui/Icon'
import css from './Development.module.css'

export function DevelopmentWorkspace({artifact,task,data,pinned,onDevelop,onFeedback,onRevise}:{
 artifact:Artifact;task?:Task;data:Snapshot;pinned:boolean;onDevelop:(id:string,command:DevelopmentCommand)=>void
 onFeedback:(anchor:DevelopmentAnchor,content:string)=>Promise<boolean|undefined>;onRevise:()=>void
}){
 const dev=artifact.development!
 const [direction,setDirection]=useState(dev.direction),[mode,setMode]=useState<'preview'|'code'>('preview'),[device,setDevice]=useState<'mobile'|'desktop'>('mobile'),[overview,setOverview]=useState(dev.stage==='prototype'),[annotating,setAnnotating]=useState(false),[anchor,setAnchor]=useState<DevelopmentAnchor>(),[draft,setDraft]=useState(''),[saving,setSaving]=useState(false)
 const {busy,generating,live,display:projected,feedback,pending,canAdvance:editable,canAnnotate:canModify,failed}=developmentWorkspaceView(data,artifact,task,pinned)
 const display=projected!
 const feedbackInput=useRef<HTMLTextAreaElement>(null)
 const pick=(value:DevelopmentAnchor)=>{setAnchor(value);setDraft('');requestAnimationFrame(()=>feedbackInput.current?.focus())}
 const stage=live?'build':dev.stage
 return <div className={css.workspace} data-testid="development-workspace" data-stage={stage}>
  <div className={css.toolbar}><div className={css.viewTabs}><button aria-pressed={mode==='preview'} onClick={()=>setMode('preview')}><Icon name="external" size={14}/>{t(stageLabel(stage))}</button><button aria-pressed={mode==='code'} onClick={()=>setMode('code')}><Icon name="build" size={14}/>{t('devCode')}</button></div>{mode==='preview'&&(stage==='prototype'||stage==='build')&&<><div className={css.viewTabs}><button aria-pressed={!overview} onClick={()=>setOverview(false)}>{t('devInteract')}</button><button aria-pressed={overview} onClick={()=>{setOverview(true);setAnnotating(false);setAnchor(undefined)}}>{t('devAllPages')}</button></div><div className={css.deviceButtons}>{(['mobile','desktop'] as const).map(d=><button key={d} aria-label={t(d==='mobile'?'devMobile':'devDesktop')} aria-pressed={device===d} onClick={()=>setDevice(d)}><Icon name={d==='mobile'?'panel':'machines'} size={16}/></button>)}</div>{!overview&&canModify&&<button aria-pressed={annotating} onClick={()=>{setAnnotating(v=>!v);setAnchor(undefined)}}><Icon name="activity" size={14}/>{t(annotating?'devExitAnnotate':'devAnnotate')}</button>}</>}</div>
  {generating&&<div className={css.liveStatus} role="status"><span className={css.pulse}/>{t(task?.pausedAt!==undefined?'waitingControl':live?'devLiveHint':'devGenerating')}<small>{t('devPartial')}</small></div>}
  {failed&&<p className={css.statusNote}>{t('devFailedHint')}</p>}
  <div className={css.scroll} data-testid="development-scroll">
   <p className={css.disclosure}>{t(live?'devLiveHint':stage==='prototype'?'devPrototypeHint':'devFixtureHint')}</p>
   {mode==='code'?<pre className={css.source}><code>{developmentSource(display)}</code></pre>:stage==='brief'?<section className={css.brief}><span className={css.briefIcon}><Icon name="sparkles" size={24}/></span><small>{t('devScopeTitle')}</small><h2>{dev.name}</h2><p>{t('devScopeDescription')}</p><dl><dt>{t('files')}</dt><dd>{t('devScopePages')}</dd><dt>{t('devInteract')}</dt><dd>{t('devScopeFlow')}</dd></dl><p>{t('devScopeNote')}</p><div className={css.briefActions}>{(['design','prototype','build'] as const).map(s=><Button key={s} variant={s==='design'?'primary':'outline'} disabled={!editable} onClick={()=>onDevelop(task?.id??artifact.taskId,{stage:s})}>{t(s==='design'?'devStartDesign':s==='prototype'?'devStartPrototype':'devStartBuild')}</Button>)}</div></section>:stage==='design'?<>
    <div className={css.sectionHeading}><div><h2>{t('devCompare')}</h2><p>{t('devDirectionReady')}</p></div><span>{directions.length} {t('devDesign')}</span></div>
    <div className={css.designGrid}>{directions.map(d=><section key={d.id} className={css.designTile} data-selected={direction===d.id}><div className={css.designCanvas}><DevelopmentApp development={{...dev,direction:d.id}} mini/></div><button className={css.designCaption} aria-pressed={direction===d.id} onClick={()=>setDirection(d.id)}><span>{d.number}</span><strong>{t(d.title)}</strong><Icon name={direction===d.id?'check':'plus'} size={16}/><small>{t(d.description)}</small></button></section>)}</div>
   </>:<>
    {overview?<div className={css.pagesGrid}>{developmentPages.map(page=><div key={page}><div className={css.pageLabel}>{t(pageLabel(page))}</div><DevelopmentApp development={display} initialPage={page} mini/></div>)}</div>:<div className={css.previewCanvas} data-device={device}><DevelopmentApp key={artifact.id+':'+(live?'live':'ready')} development={display} annotating={annotating&&canModify} onPick={pick}/></div>}
    {anchor&&canModify&&<section className={css.commentEditor} data-testid="development-comment"><div><Icon name="activity" size={15}/><strong>{anchorLabel(anchor)}</strong><span>v{artifact.version}</span><button aria-label={t('close')} onClick={()=>setAnchor(undefined)}><Icon name="close" size={15}/></button></div><textarea ref={feedbackInput} aria-label={t('devFeedback')} placeholder={t('devFeedbackPlaceholder')} maxLength={2000} value={draft} onChange={e=>setDraft(e.target.value)}/><Button variant="primary" disabled={saving||!draft.trim()} onClick={async()=>{if(saving)return;setSaving(true);try{if(await onFeedback(anchor,draft)){setAnchor(undefined);setDraft('')}}finally{setSaving(false)}}}>{t('saveFeedback')}</Button></section>}
    {Object.keys(dev.changes).length>0&&<details className={css.changes}><summary>{t('devChanges')}</summary>{developmentChanges(dev).map(change=><p key={change.element}><strong>{change.label}</strong><span>{change.value}</span></p>)}</details>}
    {feedback.length>0&&<section className={css.feedback}><h3>{t('devFeedback')} <small>{feedback.length}</small></h3>{feedback.map(f=><article key={f.id}><small>{f.anchor?anchorLabel(f.anchor):t(f.target)} · {t(f.status==='open'?'openFeedback':f.status)}</small><p>{f.content}</p></article>)}{canModify&&pending.length>0&&<Button variant="primary" onClick={onRevise}>{t('devSubmitChanges')} · {pending.length}<Icon name="forward" size={14}/></Button>}</section>}
   </>}
  </div>
  {stage!=='build'&&<footer className={css.footer}><span>{!editable&&!busy?t('devVersionReadonly'):t('devStageHint')}</span>{stage==='design'&&<Button variant="primary" disabled={!editable} onClick={()=>onDevelop(task?.id??artifact.taskId,{stage:'prototype',direction})}>{t('devChoose')}<Icon name="forward" size={14}/></Button>}{stage==='prototype'&&<Button variant="primary" disabled={!editable} onClick={()=>onDevelop(task?.id??artifact.taskId,{stage:'build'})}>{t('devStartBuild')}<Icon name="forward" size={14}/></Button>}</footer>}
 </div>
}
