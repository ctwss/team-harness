import type {DevelopmentViewState} from '../../../../../packages/demo/artifacts/view-state'
import {stageLabel,type DevelopmentStage} from '../../../../../packages/demo/development'
import {text as t} from '../../../../../packages/demo/i18n'
import {Icon} from '../../ui/Icon'
import {Select} from '../../ui/Select'
import css from './Development.module.css'

export function DevelopmentToolbar({stage,state,canModify,supportsPageTools=true,dashboardAvailable=false,websiteSettings=false,codeLabel=t('devCode'),previewLabel=t(stageLabel(stage)),onState,onHistory}:{stage:DevelopmentStage;state:DevelopmentViewState;canModify:boolean;supportsPageTools?:boolean;dashboardAvailable?:boolean;websiteSettings?:boolean;codeLabel?:string;previewLabel?:string;onState:(patch:Partial<DevelopmentViewState>)=>void;onHistory?:()=>void}){
 const {mode,overview,referencing,annotating}=state
 const pages=supportsPageTools&&mode==='preview'&&(stage==='prototype'||stage==='build')
 const showPages=(overview:boolean)=>onState({overview,annotating:false,referencing:false})
 return <div className={css.toolbarHost} data-expense={!supportsPageTools||undefined}><div className={css.toolbar} data-testid="development-toolbar">
  <div className={css.viewTabs} aria-label={t('devPreview')}><button title={previewLabel} aria-label={previewLabel} aria-pressed={mode==='preview'} onClick={()=>onState({mode:'preview'})}><Icon name="external" size={14}/><span className={css.tabLabel}>{previewLabel}</span></button><button title={codeLabel} aria-label={codeLabel} aria-pressed={mode==='code'} onClick={()=>onState({mode:'code'})}><Icon name="build" size={14}/><span className={css.tabLabel}>{codeLabel}</span></button></div>
  {!supportsPageTools&&<div className={css.viewTabs}><button type="button" aria-label={t('projectSettings')} title={t('projectSettings')} aria-pressed={mode==='settings'} onClick={()=>onState({mode:'settings'})}><Icon name="settings" size={14}/><span className={css.tabLabel}>{t('projectSettings')}</span></button><button type="button" aria-label={t('projectDatabase')} title={t('projectDatabase')} aria-pressed={mode==='database'} onClick={()=>onState({mode:'database'})}><Icon name="infrastructure" size={14}/><span className={css.tabLabel}>{t('projectDatabase')}</span></button></div>}
  {supportsPageTools&&websiteSettings&&<div className={css.viewTabs}><button type="button" aria-label={t('projectSettings')} title={t('projectSettings')} aria-pressed={mode==='settings'} onClick={()=>onState({mode:'settings'})}><Icon name="settings" size={14}/><span className={css.tabLabel}>{t('projectSettings')}</span></button></div>}
  {dashboardAvailable&&<div className={css.viewTabs}><button type="button" aria-label={t('webProjectDashboard')} title={t('webProjectDashboard')} aria-pressed={mode==='dashboard'} onClick={()=>onState({mode:'dashboard'})}><Icon name="overview" size={14}/><span className={css.tabLabel}>{t('webProjectDashboard')}</span></button></div>}
  {pages&&<>
   <div className={css.pageTabs}><button aria-pressed={!overview} onClick={()=>showPages(false)}>{t('devInteract')}</button><button aria-pressed={overview} onClick={()=>showPages(true)}>{t('devAllPages')}</button></div>
   <div className={css.deviceButtons}>{(['mobile','desktop'] as const).map(device=><button key={device} title={t(device==='mobile'?'devMobile':'devDesktop')} aria-label={t(device==='mobile'?'devMobile':'devDesktop')} aria-pressed={state.device===device} onClick={()=>onState({device})}><Icon name={device==='mobile'?'panel':'machines'} size={16}/></button>)}</div>
   <div className={css.toolbarActions}>
    {!overview&&<button title={t('referenceSelect')} aria-label={t('referenceSelect')} aria-pressed={referencing} onClick={()=>onState({referencing:!referencing,annotating:false})}><Icon name="tasks" size={16}/><span className={css.actionLabel}>{t('referenceSelect')}</span></button>}
    {!overview&&canModify&&<button title={t(annotating?'devExitAnnotate':'devAnnotate')} aria-label={t(annotating?'devExitAnnotate':'devAnnotate')} aria-pressed={annotating} onClick={()=>onState({annotating:!annotating,referencing:false})}><Icon name="activity" size={16}/><span className={css.actionLabel}>{t(annotating?'devExitAnnotate':'devAnnotate')}</span></button>}
   </div>
   <div className={css.compactViewOptions}><Select label={t('devViewOptions')} icon="settings" iconOnly value="" options={[{id:'page',label:t('devInteract')},{id:'overview',label:t('devAllPages')},{id:'mobile',label:t('devMobile')},{id:'desktop',label:t('devDesktop')}]} onChange={id=>id==='mobile'||id==='desktop'?onState({device:id}):showPages(id==='overview')}/></div>
  </>}
  {onHistory&&<button type="button" className={css.projectHistory} aria-label={t('projectVersionHistory')} title={t('projectVersionHistory')} onClick={onHistory}><Icon name="retry" size={16}/></button>}
 </div></div>
}
