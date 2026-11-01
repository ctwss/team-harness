import {acceptedComment,type DevelopmentViewState} from '../../../../../packages/demo/artifacts/view-state'
import {useRef} from 'react'
import {Button} from '@deepseek-ai/dsh-client-ui-primitives'
import type {Artifact,Task,Snapshot} from '../../../../../packages/demo/model'
import {developmentWorkspaceView} from '../../../../../packages/demo/artifacts/presentation'
import {conversationScope} from '../../../../../packages/demo/collaboration'
import {developmentPages,pageLabel,anchorLabel,developmentChanges,developmentSource,type DevelopmentAnchor,type DevelopmentCommand} from '../../../../../packages/demo/development'
import {text as t} from '../../../../../packages/demo/i18n'
import {CodePreview} from './CodePreview'
import {artifactText,type DocumentRange} from '../../../../../packages/demo/artifacts/content'
import {DevelopmentApp} from './DevelopmentApp'
import {DevelopmentToolbar} from './DevelopmentToolbar'
import {DevelopmentBrief,DevelopmentGallery} from './DevelopmentStages'
import {DevelopmentComment} from './DevelopmentComment'
import {Icon} from '../../ui/Icon'
import {ExpenseCodeWorkspace} from '../conversation/ExpenseCodeWorkspace'
import {ProjectAdminWorkspace} from './ProjectAdminWorkspace'
import {ProjectDashboard} from './ProjectDashboard'
import {projectDeliveryView,projectPlatform} from '../../../../../packages/demo/conversation/project-delivery'
import {recordedExpensePolicy} from '../../../../../packages/demo/mock/recorded-expense-tool'
import css from './Development.module.css'

export function DevelopmentWorkspace({artifact,task,data,pinned,onDevelop,onFeedback,onRevise,onReference,onCodeReference,state,onState,source,onHistory}:{
 state:DevelopmentViewState;onState:(patch:Partial<DevelopmentViewState>)=>void
 onHistory?:()=>void
 source?:{range:DocumentRange;request:number};onReference:(anchor?:DevelopmentAnchor,request?:string)=>boolean;onCodeReference:(range:DocumentRange,request:string)=>void
 artifact:Artifact;task?:Task;data:Snapshot;pinned:boolean;onDevelop:(id:string,command:DevelopmentCommand)=>void
 onFeedback:(anchor:DevelopmentAnchor,content:string)=>Promise<boolean|undefined>;onRevise:()=>void
}){
 const dev=artifact.development!
 const {direction,mode,device,overview,referencing,annotating,anchor}=state
 const setReferencing=(referencing:boolean)=>onState({referencing})
 const setAnchor=(anchor:DevelopmentAnchor|undefined)=>onState({anchor})
 const {busy,generating,live,display:projected,feedback,pending,canAdvance:editable,canAnnotate:canModify,failed}=developmentWorkspaceView(data,artifact,task,pinned)
 const display=projected!,code=developmentSource(display),codeCanReference=code===artifactText(artifact)
 const feedbackInput=useRef<HTMLTextAreaElement>(null)
 const pick=(value:DevelopmentAnchor)=>{if(referencing){onReference(value);setReferencing(false);return}setAnchor(value);requestAnimationFrame(()=>feedbackInput.current?.focus())}
 const stage=live?'build':dev.stage
 const platform=projectPlatform(artifact),dashboardAvailable=platform==='web'||platform==='game',dashboard=dashboardAvailable&&mode==='dashboard'
 const admin=!!dev.expenseRelease&&(mode==='settings'||mode==='database')||platform==='web'&&mode==='settings'
 return <div className={css.workspace} data-testid="development-workspace" data-stage={stage}>
  <DevelopmentToolbar stage={stage} state={state} canModify={canModify} supportsPageTools={!dev.expenseRelease} dashboardAvailable={dashboardAvailable} websiteSettings={platform==='web'} previewLabel={dev.expenseRelease?'预览':undefined} codeLabel={dev.expenseRelease?'代码':undefined} onState={onState} onHistory={onHistory}/>
  {dev.expenseRelease&&mode==='preview'&&<div className={css.expensePreviewBar}><span aria-hidden="true">▣</span>{dev.name}</div>}
  {generating&&<div className={css.liveStatus} role="status"><span className={css.pulse}/>{t(task?.pausedAt!==undefined?'waitingControl':live?'devLiveHint':'devGenerating')}<small>{t('devPartial')}</small></div>}
  {failed&&<p className={css.statusNote}>{t('devFailedHint')}</p>}
  {(dev.expenseRelease||platform==='web')&&<div className={css.adminPane} hidden={!admin}><ProjectAdminWorkspace mode={mode==='database'?'database':'settings'} name={dev.name} website={platform==='web'}/></div>}
  {dashboard&&<div className={css.adminPane} data-resource-scroll={artifact.id+':dashboard'}><ProjectDashboard published={!!projectDeliveryView(data,artifact)?.published}/></div>}
  <div className={css.scroll} hidden={admin||dashboard} data-expense-code={mode==='code'&&!!dev.expenseRelease||undefined} data-resource-scroll={artifact.id+':'+mode+':'+overview} {...(source?{'data-resource-focus':true}:{})} data-testid="development-scroll">
   <p className={css.disclosure}>{t(live?'devLiveHint':stage==='prototype'?'devPrototypeHint':'devFixtureHint')}</p>
   {referencing&&<p className={css.statusNote} role="status">{t('referenceSelectHint')}</p>}
   {mode==='code'?dev.expenseRelease?<ExpenseCodeWorkspace recorded={recordedExpensePolicy} embedded release={dev.expenseRelease} view={state.expenseCode} onView={expenseCode=>onState({expenseCode})}/>:<CodePreview content={code} source={source} onSelection={codeCanReference?onCodeReference:undefined}/>:stage==='brief'?<DevelopmentBrief dev={dev} editable={editable} onDevelop={command=>onDevelop(task?.id??artifact.taskId,command)}/>:stage==='design'?<DevelopmentGallery dev={dev} direction={direction} onDirection={direction=>onState({direction})}/>:<>
    {overview&&!dev.expenseRelease?<div className={css.pagesGrid}>{developmentPages.map(page=><div key={page}><div className={css.pageLabel}>{t(pageLabel(page,display))}</div><DevelopmentApp development={display} focusKey={conversationScope(data,artifact.taskId)} initialPage={page} mini/></div>)}</div>:<div className={css.previewCanvas} data-device={device} data-expense={!!dev.expenseRelease||undefined}><DevelopmentApp key={artifact.id+':'+(live?'live':'ready')} development={display} focusKey={conversationScope(data,artifact.taskId)} state={state.app} onState={app=>onState({app})} annotating={referencing||annotating&&canModify} onPick={pick} reveal={state.reveal}/></div>}
    {anchor&&<DevelopmentComment editable={canModify} artifact={artifact} anchor={anchor} state={state} inputRef={feedbackInput} onState={onState} onFeedback={onFeedback} onQueue={request=>{if(onReference(anchor,request))onState(acceptedComment(state,anchor,request))}}/>}
    {Object.keys(dev.changes).length>0&&<details className={css.changes}><summary>{t('devChanges')}</summary>{developmentChanges(dev).map(change=><p key={change.element}><strong>{change.label}</strong><span>{change.value}</span></p>)}</details>}
    {feedback.length>0&&<section className={css.feedback}><h3>{t('savedComment')} <small>{feedback.length}</small></h3>{feedback.map(f=><article key={f.id}><small>{f.anchor?anchorLabel(f.anchor):t(f.target)} · {t(f.status==='open'?'openFeedback':f.status)}</small><p>{f.content}</p>{canModify&&<Button onClick={()=>onReference(f.anchor,f.content)}>{t('queueChange')}</Button>}</article>)}</section>}
   </>}
  </div>
  {(stage!=='build'||canModify&&pending.length>0)&&<footer className={css.footer}><span>{pending.length>0?t('savedComment')+' · '+pending.length:!editable&&!busy?t('devVersionReadonly'):t('devStageHint')}</span>{stage==='design'&&pending.length===0&&<Button variant="primary" disabled={!editable} onClick={()=>onDevelop(task?.id??artifact.taskId,{stage:'prototype',direction})}>{t('devChoose')}<Icon name="forward" size={14}/></Button>}{stage==='prototype'&&pending.length===0&&<Button variant="primary" disabled={!editable} onClick={()=>onDevelop(task?.id??artifact.taskId,{stage:'build'})}>{t('devStartBuild')}<Icon name="forward" size={14}/></Button>}{canModify&&pending.length>0&&<Button variant="primary" onClick={onRevise}>{t('devSubmitChanges')} · {pending.length}<Icon name="forward" size={14}/></Button>}</footer>}
 </div>
}
