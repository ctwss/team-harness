import {Modal} from '@deepseek-ai/dsh-client-ui-primitives'
import {useState} from 'react'
import type {Artifact} from '../../../../../packages/demo/model'
import {text as t} from '../../../../../packages/demo/i18n'
import {Icon} from '../../ui/Icon'
import {ExpenseDemo} from './ExpenseDemo'
import css from './ProjectVersionHistory.module.css'

export function ProjectVersionHistory({versions,currentId,onClose,onOpen}:{versions:Artifact[];currentId:string;onClose:()=>void;onOpen:(id:string)=>void}){
 const [selected,setSelected]=useState(currentId)
 const version=versions.find(item=>item.id===selected)
 return <Modal open onClose={onClose} title={t('projectVersionHistory')} headless backdropBlur={false} className={css.dialog}>
  <header className={css.header}><h2>{t('projectVersionHistory')}</h2><button type="button" aria-label={t('close')} onClick={onClose}><Icon name="close" size={18}/></button></header>
  <p className={css.hint}>{t('projectVersionHint')}</p>
  <div className={css.body}>
   <div className={css.list} aria-label={t('projectVersionHistory')}>{versions.map(item=><button type="button" key={item.id} className={css.version} aria-pressed={selected===item.id} data-version-id={item.id} onClick={()=>setSelected(item.id)}><strong>v{item.version} · {item.title}</strong>{item.created>0&&<small>{new Date(item.created).toLocaleString()}</small>}{item.id===currentId&&<small>{t('projectVersionCurrent')}</small>}</button>)}</div>
   {version&&<section className={css.details} aria-label={t('projectVersionDetails')}><h3>v{version.version} · {version.title}</h3>{version.development?.expenseRelease&&<div className={css.thumbnail} data-testid="version-expense-thumbnail" data-artifact-id={version.id} aria-hidden="true" {...{inert:''}}><ExpenseDemo key={version.id} scope={'version-history:'+version.id} release={version.development.expenseRelease} mini staticPreview/></div>}<strong>{t('projectVersionSummary')}</strong><p>{version.content}</p><button type="button" disabled={version.id===currentId} onClick={()=>onOpen(version.id)}>{t(version.id===currentId?'projectVersionCurrent':'projectVersionView')}</button></section>}
  </div>
 </Modal>
}
