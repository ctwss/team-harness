import {Button} from '@deepseek-ai/dsh-client-ui-primitives'
import type {DevelopmentTurn,DevelopmentCommand,DirectionId} from '../../../../../packages/demo/development'
import {directions} from '../../../../../packages/demo/development'
import {text as t} from '../../../../../packages/demo/i18n'
import {DevelopmentApp} from './DevelopmentApp'
import {Icon} from '../../ui/Icon'
import css from './Development.module.css'

export function DevelopmentBrief({dev,editable,onDevelop}:{dev:DevelopmentTurn;editable:boolean;onDevelop:(command:DevelopmentCommand)=>void}){
 return <section className={css.brief}><span className={css.briefIcon}><Icon name="sparkles" size={24}/></span><small>{t('devScopeTitle')}</small><h2>{dev.name}</h2><p>{t('devScopeDescription')}</p><dl><dt>{t('files')}</dt><dd>{t('devScopePages')}</dd><dt>{t('devInteract')}</dt><dd>{t('devScopeFlow')}</dd></dl><p>{t('devScopeNote')}</p><div className={css.briefActions}>{(['design','prototype','build'] as const).map(s=><Button key={s} variant={s==='design'?'primary':'outline'} disabled={!editable} onClick={()=>onDevelop({stage:s})}>{t(s==='design'?'devStartDesign':s==='prototype'?'devStartPrototype':'devStartBuild')}</Button>)}</div></section>
}
export function DevelopmentGallery({dev,direction,onDirection}:{dev:DevelopmentTurn;direction:DirectionId;onDirection:(direction:DirectionId)=>void}){
 return <>
    <div className={css.sectionHeading}><div><h2>{t('devCompare')}</h2><p>{t('devDirectionReady')}</p></div><span>{directions.length} {t('devDesign')}</span></div>
    <div className={css.designGrid}>{directions.map(d=><section key={d.id} className={css.designTile} data-selected={direction===d.id}><div className={css.designCanvas}><DevelopmentApp development={{...dev,direction:d.id}} mini/></div><button className={css.designCaption} aria-pressed={direction===d.id} onClick={()=>onDirection(d.id)}><span>{d.number}</span><strong>{t(d.title)}</strong><Icon name={direction===d.id?'check':'plus'} size={16}/><small>{t(d.description)}</small></button></section>)}</div>
   </>
}
