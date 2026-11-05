import {Modal} from '@deepseek-ai/dsh-client-ui-primitives'
import {useState} from 'react'
import type {Artifact} from '../../../../../packages/demo/model'
import type {ProjectCommit} from '../../../../../packages/demo/conversation/project-code'
import {text as t} from '../../../../../packages/demo/i18n'
import {Icon} from '../../ui/Icon'
import {ExpenseDemo} from './ExpenseDemo'
import css from './ProjectVersionHistory.module.css'

export function ProjectVersionHistory({versions,currentId,onClose,onOpen,commits,allVersions}:{versions:Artifact[];currentId:string;onClose:()=>void;onOpen:(id:string)=>void;commits?:ProjectCommit[];allVersions?:Artifact[]}){
 const currentVersion=versions.find(item=>item.id===currentId)
 const lookupVersion=(value:number)=>versions.find(item=>item.version===value)??(allVersions??[]).find(item=>item.version===value)
 const [selected,setSelected]=useState(currentId),[selectedCommit,setSelectedCommit]=useState<string|undefined>(commits?.find(item=>item.artifactVersion===currentVersion?.version)?.hash)
 const version=versions.find(item=>item.id===selected)??(allVersions??[]).find(item=>item.id===selected)
 const commit=commits?.find(item=>item.hash===selectedCommit)??commits?.find(item=>item.artifactVersion===version?.version)
 const chooseCommit=(value:ProjectCommit)=>{setSelectedCommit(value.hash);const target=value.artifactVersion===undefined?undefined:lookupVersion(value.artifactVersion);if(target)setSelected(target.id)}
 const chooseVersion=(id:string)=>{setSelected(id);const target=versions.find(item=>item.id===id)??(allVersions??[]).find(item=>item.id===id);setSelectedCommit(commits?.find(item=>item.artifactVersion===target?.version)?.hash)}
 return <Modal open onClose={onClose} title={t('projectVersionHistory')} headless backdropBlur={false} className={css.dialog}>
  <header className={css.header}><h2>{t('projectVersionHistory')}</h2><button type="button" aria-label={t('close')} onClick={onClose}><Icon name="close" size={18}/></button></header>
  <p className={css.hint}>{t('projectVersionHint')}</p>
  <div className={css.body}>
   <div className={css.list} aria-label={t('projectVersionHistory')}>{commits?.length?commits.map(item=>{const target=item.artifactVersion===undefined?undefined:lookupVersion(item.artifactVersion);return <button type="button" key={item.hash} className={css.version} aria-pressed={selectedCommit===item.hash} data-commit-hash={item.hash} data-version-id={target?.id} onClick={()=>chooseCommit(item)}><strong>{item.message??item.hash}</strong><small>{item.author} 提交于 {new Date(item.created).toLocaleString()} · {item.hash}</small>{target?.id===currentId&&<small>{t('projectVersionCurrent')}</small>}</button>}):versions.map(item=><button type="button" key={item.id} className={css.version} aria-pressed={selected===item.id} data-version-id={item.id} onClick={()=>chooseVersion(item.id)}><strong>v{item.version} · {item.title}</strong>{item.created>0&&<small>{new Date(item.created).toLocaleString()}</small>}{item.id===currentId&&<small>{t('projectVersionCurrent')}</small>}</button>)}</div>
   {version&&<section className={css.details} aria-label={t('projectVersionDetails')}><h3>{commit?.message??('v'+version.version+' · '+version.title)}</h3>{commit&&<small data-commit-meta>{commit.hash} · {commit.author} · {new Date(commit.created).toLocaleString()}</small>}<small data-version-number>v{version.version}</small>{version.development?.expenseRelease&&<div className={css.thumbnail} data-testid="version-expense-thumbnail" data-artifact-id={version.id} aria-hidden="true" {...{inert:''}}><ExpenseDemo key={version.id} scope={'version-history:'+version.id} release={version.development.expenseRelease} mini staticPreview/></div>}<strong>{t('projectVersionSummary')}</strong><p>{version.content}</p><button type="button" data-version-view disabled={version.id===currentId} onClick={()=>onOpen(version.id)}>{t(version.id===currentId?'projectVersionCurrent':'projectVersionView')}</button></section>}
  </div>
 </Modal>
}
