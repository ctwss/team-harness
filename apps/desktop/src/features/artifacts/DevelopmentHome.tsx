import type {DevelopmentTurn} from '../../../../../packages/demo/development'
import {developmentKind,developmentItems} from '../../../../../packages/demo/development'
import {text as t} from '../../../../../packages/demo/i18n'
import css from './Development.module.css'
export function DevelopmentHome({development,index,mini,onSelect}:{development:DevelopmentTurn;index:number;mini:boolean;onSelect:(index:number)=>void}){
 const kind=developmentKind(development),items=developmentItems(development),item=items[index%items.length]
 if(kind==='site')return <section className={css.siteHome}><p>{t('devSiteIntro')}</p><h3>{t('devSiteServices')}</h3><div>{items.map((entry,i)=><button key={entry.id} disabled={mini} onClick={()=>onSelect(i)} aria-pressed={index%items.length===i}><small>{entry.symbol}</small><strong>{entry.title}</strong><span>{entry.detail}</span></button>)}</div></section>
 if(kind==='notes')return <section className={css.notesHome}><small>{t('devNotesRecent')}</small>{items.map((entry,i)=><button key={entry.id} disabled={mini} aria-pressed={index%items.length===i} onClick={()=>onSelect(i)}><span>{entry.symbol}</span><strong>{entry.title}</strong><small>{entry.detail}</small></button>)}<article><small>{t('devNotesSelected')}</small><h3>{item.title}</h3><p>{item.detail}</p></article></section>
 return <div className={css.appFeature}><span className={css.featureIndex}>0{index%items.length+1} / 0{items.length}</span><div className={css.featureSymbol}>{item.symbol}</div><small>{item.detail}</small><h3>{item.title}</h3></div>
}
