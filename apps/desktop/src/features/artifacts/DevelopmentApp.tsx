import {useState} from 'react'
import {developmentItems,developmentValue,pageLabel,developmentPages,type DevelopmentTurn,type DevelopmentPage,type DevelopmentAnchor,type DevelopmentElement} from '../../../../../packages/demo/development'
import {text as t} from '../../../../../packages/demo/i18n'
import {Icon} from '../../ui/Icon'
import css from './Development.module.css'

export function DevelopmentApp({development,initialPage='home',mini=false,annotating=false,onPick}:{
 development:DevelopmentTurn;initialPage?:DevelopmentPage;mini?:boolean;annotating?:boolean;onPick?:(anchor:DevelopmentAnchor)=>void
}){
 const [page,setPage]=useState(initialPage),[index,setIndex]=useState(0),[history,setHistory]=useState<string[]>([])
 const items=developmentItems(development),item=items[index%items.length]
 const family=development.name===t('devFamilyName')
 const pick=(element:DevelopmentElement)=>onPick?.({page,element})
 const title=page==='home'?developmentValue(development,'home.title'):developmentValue(development,page==='topics'?'topics.title':'history.title')
 const element:DevelopmentElement=page==='home'?'home.title':page==='topics'?'topics.title':'history.title'
 return <div className={css.app} data-direction={development.direction} data-mini={mini} aria-hidden={mini||undefined} data-annotating={annotating} data-testid={mini?undefined:'development-app'}>
  <div className={css.appBrand}><span className={css.brandMark}><Icon name="sparkles" size={17}/></span><strong>{development.name}</strong><span className={css.appBadge}>{t(pageLabel(page))}</span></div>
  <div className={css.appBody}>
   <small className={css.appEyebrow}>{family?'PLAY · DISCOVER · GROW':'A LITTLE SPACE FOR YOUR IDEAS'}</small>
   {annotating?<button className={css.pick} onClick={()=>pick(element)} data-element={element}>{title}</button>:<h2>{title}</h2>}
   <p className={css.appSubtitle}>{t(page==='home'?family?'devFamilySub':'devBrowse':page==='topics'?'devTopicsSub':'devHistorySub')}</p>
   {page==='home'?<>
    <div className={css.appFeature}><span className={css.featureIndex}>0{index%items.length+1} / 0{items.length}</span><div className={css.featureSymbol}>{item.symbol}</div><small>{item.detail}</small><h3>{item.title}</h3>{!family&&<p>{item.detail}</p>}</div>
    <button disabled={mini} className={css.appAction} data-element="home.action" onClick={()=>{if(annotating){pick('home.action');return}setHistory(previous=>[item.id,...previous.filter(id=>id!==item.id)]);setIndex(value=>value+1)}}>{developmentValue(development,'home.action')}<Icon name="forward" size={16}/></button>
    <div className={css.appFoot}><span>{t('devHistory')}</span><span aria-live={mini?'off':'polite'}>{history.length?t('devSaved')+' · '+history.length:'✧'}</span></div>
   </>:page==='topics'?<div className={css.topicList}>{items.map((entry,i)=><button disabled={mini||annotating} key={entry.id} onClick={()=>{setIndex(i);setPage('home')}}><span>{entry.symbol}</span><div><strong>{entry.title}</strong><small>{entry.detail}</small></div><Icon name="chevron" size={15}/></button>)}</div>:<div className={css.historyList}>{history.length?history.map(id=>{const entry=items.find(i=>i.id===id)!;return <div key={id}><span>{entry.symbol}</span><strong>{entry.title}</strong><Icon name="check" size={15}/></div>}):<div className={css.emptyHistory}><Icon name="activity" size={30}/><p>{t('devNoHistory')}</p></div>}</div>}
  </div>
  <nav className={css.appNav} aria-label={t('devInteract')}>{developmentPages.map(id=><button disabled={mini||annotating} key={id} aria-current={page===id?'page':undefined} onClick={()=>setPage(id)}><Icon name={id==='home'?'overview':id==='topics'?'tasks':'activity'} size={17}/><span>{t(pageLabel(id))}</span></button>)}</nav>
 </div>
}
