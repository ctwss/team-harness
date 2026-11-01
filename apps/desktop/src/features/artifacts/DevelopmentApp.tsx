import {advanceFamilyGame,familyRoundEntries} from '../../../../../packages/demo/artifacts/family-game'
import {DevelopmentHome} from './DevelopmentHome'
import {FocusList} from './FocusList'
import {ExpenseDemo} from './ExpenseDemo'
import {revealArtifactElement} from '../../../../../packages/demo/browser/artifact-focus'
import type {DevelopmentAppState,DevelopmentReveal} from '../../../../../packages/demo/artifacts/view-state'
import {useState,useLayoutEffect,useRef} from 'react'
import {developmentItems,developmentValue,pageLabel,developmentPages,type DevelopmentTurn,type DevelopmentPage,type DevelopmentAnchor,type DevelopmentElement} from '../../../../../packages/demo/development'
import {text as t} from '../../../../../packages/demo/i18n'
import {Icon} from '../../ui/Icon'
import css from './Development.module.css'

export function DevelopmentApp({development,initialPage='home',mini=false,annotating=false,onPick,state,onState,reveal,focusKey}:{
 reveal?:DevelopmentReveal;state?:DevelopmentAppState;onState?:(state:DevelopmentAppState)=>void
 focusKey?:string
 development:DevelopmentTurn;initialPage?:DevelopmentPage;mini?:boolean;annotating?:boolean;onPick?:(anchor:DevelopmentAnchor)=>void
}){
 const root=useRef<HTMLDivElement>(null)
 const [local,setLocal]=useState<DevelopmentAppState>({page:initialPage,index:0,history:[]})
 const current=state??local,{page,index,history}=current
 const update=(patch:Partial<DevelopmentAppState>)=>{const next={...current,...patch};if(onState)onState(next);else setLocal(next)}
 const revealPage=reveal?.anchor.page,revealElement=reveal?.anchor.element,revealRequest=reveal?.request
 useLayoutEffect(()=>{if(root.current&&revealElement&&revealPage===page)return revealArtifactElement(root.current,{page:revealPage,element:revealElement})},[revealPage,revealElement,revealRequest,page])
 const items=developmentItems(development),item=items[index%items.length]
 const family=development.name===t('devFamilyName'),extended=family&&development.familyRelease===3
 const rounds=familyRoundEntries(development,current)
 const pick=(element:DevelopmentElement)=>onPick?.({page,element})
 const title=page==='home'?developmentValue(development,'home.title'):developmentValue(development,page==='topics'?'topics.title':'history.title')
 const element:DevelopmentElement=page==='home'?'home.title':page==='topics'?'topics.title':'history.title'
 if(development.focusRelease)return <FocusList key={focusKey} scope={focusKey??development.name} release={development.focusRelease} recordedCounts={development.focusRecordedCounts} mini={mini}/>
 if(development.expenseRelease)return <ExpenseDemo key={focusKey} scope={focusKey??development.name} release={development.expenseRelease} mini={mini}/>
 return <div ref={root} className={css.app} data-kind={family?'family':development.name===t('devSiteName')?'site':'notes'} data-direction={development.direction} data-mini={mini} aria-hidden={mini||undefined} data-annotating={annotating} data-testid={mini?undefined:'development-app'}>
  <div className={css.appBrand}><span className={css.brandMark}><Icon name="sparkles" size={17}/></span><strong>{development.name}</strong><span className={css.appBadge}>{t(pageLabel(page,development))}</span></div>
  <div className={css.appBody}>
   <small className={css.appEyebrow}>{family?'PLAY · DISCOVER · GROW':'A LITTLE SPACE FOR YOUR IDEAS'}</small>
   {annotating?<button className={css.pick} onClick={()=>pick(element)} data-element={element}>{title}</button>:<h2 data-element={element}>{title}</h2>}
   <p className={css.appSubtitle}>{t(page==='home'?family?'devFamilySub':'devBrowse':page==='topics'?'devTopicsSub':'devHistorySub')}</p>
   {page==='home'?<>
    <DevelopmentHome development={development} index={index} mini={mini||annotating} onSelect={index=>update({index})}/>
    <button disabled={mini} className={css.appAction} data-element="home.action" onClick={()=>{if(annotating){pick('home.action');return}update(development.name===t('devSiteName')?{page:'topics'}:family?advanceFamilyGame(development,current,'guessed'):{history:[item.id,...history.filter(id=>id!==item.id)],index:index+1})}}>{developmentValue(development,'home.action')}<Icon name="forward" size={16}/></button>
    {extended&&<div className={css.roundActions}><button disabled={mini||annotating} onClick={()=>update(advanceFamilyGame(development,current,'skipped'))}>{t('familySkip')}</button><button disabled={mini||annotating} onClick={()=>update({page:'history'})}>{t('familyFinish')}</button></div>}
    <div className={css.appFoot}><span>{t('devHistory')}</span><span data-testid="app-record-count" aria-live={mini?'off':'polite'}>{rounds.length?t('devSaved')+' · '+rounds.length:'✧'}</span></div>
   </>:page==='topics'?<div className={css.topicList}>{items.map((entry,i)=><button disabled={mini||annotating} key={entry.id} onClick={()=>{update({index:i,page:'home'})}}><span>{entry.symbol}</span><div><strong>{entry.title}</strong><small>{entry.detail}</small></div><Icon name="chevron" size={15}/></button>)}</div>:<div className={css.historyList}>{extended&&<div className={css.roundSummary} data-testid="round-summary"><strong>{t('familyReview')}</strong><span>{t('familyGuessed')} {rounds.filter(entry=>entry.outcome==='guessed').length} · {t('familySkipped')} {rounds.filter(entry=>entry.outcome==='skipped').length}</span></div>}{rounds.length?rounds.map(({item:entry,outcome,index})=><div key={index} data-round-outcome={outcome}><span>{entry.symbol}</span><strong>{entry.title}</strong>{extended?<small>{t(outcome==='guessed'?'familyGuessed':'familySkipped')}</small>:<Icon name="check" size={15}/>}</div>):<div className={css.emptyHistory}><Icon name="activity" size={30}/><p>{t('devNoHistory')}</p></div>}{extended&&<button disabled={mini||annotating} className={css.appAction} onClick={()=>update({page:'home',index:0,history:[],rounds:[]})}>{t('familyRestart')}</button>}</div>}
  </div>
  <nav className={css.appNav} aria-label={t('devInteract')}>{developmentPages.map(id=><button disabled={mini||annotating} key={id} aria-current={page===id?'page':undefined} onClick={()=>update({page:id})}><Icon name={id==='home'?'overview':id==='topics'?'tasks':'activity'} size={17}/><span>{t(pageLabel(id,development))}</span></button>)}</nav>
 </div>
}
