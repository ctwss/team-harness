import type {DevelopmentViewState} from '../../../../../packages/demo/artifacts/view-state'
import {stageLabel,type DevelopmentStage} from '../../../../../packages/demo/development'
import {text as t} from '../../../../../packages/demo/i18n'
import {Icon} from '../../ui/Icon'
import {Select} from '../../ui/Select'
import css from './Development.module.css'

export function DevelopmentToolbar({stage,state,canModify,onState}:{stage:DevelopmentStage;state:DevelopmentViewState;canModify:boolean;onState:(patch:Partial<DevelopmentViewState>)=>void}){
 const {mode,overview,referencing,annotating}=state
 const pages=mode==='preview'&&(stage==='prototype'||stage==='build')
 const showPages=(overview:boolean)=>onState({overview,annotating:false,referencing:false})
 return <div className={css.toolbarHost}><div className={css.toolbar} data-testid="development-toolbar">
  <div className={css.viewTabs} aria-label={t('devPreview')}><button title={t(stageLabel(stage))} aria-label={t(stageLabel(stage))} aria-pressed={mode==='preview'} onClick={()=>onState({mode:'preview'})}><Icon name="external" size={14}/><span className={css.tabLabel}>{t(stageLabel(stage))}</span></button><button title={t('devCode')} aria-label={t('devCode')} aria-pressed={mode==='code'} onClick={()=>onState({mode:'code'})}><Icon name="build" size={14}/><span className={css.tabLabel}>{t('devCode')}</span></button></div>
  {pages&&<>
   <div className={css.pageTabs}><button aria-pressed={!overview} onClick={()=>showPages(false)}>{t('devInteract')}</button><button aria-pressed={overview} onClick={()=>showPages(true)}>{t('devAllPages')}</button></div>
   <div className={css.deviceButtons}>{(['mobile','desktop'] as const).map(device=><button key={device} title={t(device==='mobile'?'devMobile':'devDesktop')} aria-label={t(device==='mobile'?'devMobile':'devDesktop')} aria-pressed={state.device===device} onClick={()=>onState({device})}><Icon name={device==='mobile'?'panel':'machines'} size={16}/></button>)}</div>
   <div className={css.toolbarActions}>
    {!overview&&<button title={t('referenceSelect')} aria-label={t('referenceSelect')} aria-pressed={referencing} onClick={()=>onState({referencing:!referencing,annotating:false})}><Icon name="tasks" size={16}/><span className={css.actionLabel}>{t('referenceSelect')}</span></button>}
    {!overview&&canModify&&<button title={t(annotating?'devExitAnnotate':'devAnnotate')} aria-label={t(annotating?'devExitAnnotate':'devAnnotate')} aria-pressed={annotating} onClick={()=>onState({annotating:!annotating,referencing:false})}><Icon name="activity" size={16}/><span className={css.actionLabel}>{t(annotating?'devExitAnnotate':'devAnnotate')}</span></button>}
   </div>
   <div className={css.compactViewOptions}><Select label={t('devViewOptions')} icon="settings" iconOnly value="" options={[{id:'page',label:t('devInteract')},{id:'overview',label:t('devAllPages')},{id:'mobile',label:t('devMobile')},{id:'desktop',label:t('devDesktop')}]} onChange={id=>id==='mobile'||id==='desktop'?onState({device:id}):showPages(id==='overview')}/></div>
  </>}
 </div></div>
}
