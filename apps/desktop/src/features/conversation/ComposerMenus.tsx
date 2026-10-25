import {useState,type Ref} from 'react'
import {Button,Menu,Modal} from '@deepseek-ai/dsh-client-ui-primitives'
import type {Artifact} from '../../../../../packages/demo/model'
import type {ConversationSummary} from '../../../../../packages/demo/workspace-navigation'
import {text as t} from '../../../../../packages/demo/i18n'
import {Icon} from '../../ui/Icon'
import css from './Composer.module.css'

export function ComposerAddMenu({triggerRef,onAttach,onRecentTask,onRecentArtifact,home,onBuild,onChat}:{
  triggerRef?:Ref<HTMLButtonElement>
  onAttach:()=>void
  onRecentTask:()=>void
  onRecentArtifact:()=>void
  home:boolean
  onBuild:()=>void
  onChat:()=>void
}){
  const [open,setOpen]=useState(false)
  const close=()=>setOpen(false)
  return <Menu
    open={open}
    onClose={close}
    portal
    side="top"
    align="start"
    autoFocus
    className={css.menuAnchor}
    listClassName={css.composerAddMenu}
    anchor={<Button ref={triggerRef} className={css.footerRoundButton} aria-label={t('addContext')} title={t('addContext')} aria-haspopup="menu" aria-expanded={open} onClick={()=>setOpen(value=>!value)}><Icon name="plus" size={18}/></Button>}
  >
    <button type="button" role="menuitem" aria-label={t('attachFile')} className={css.menuRow} onClick={()=>{close();onAttach()}}>
      <span className={css.menuRowIcon}><Icon name="paperclip" size={16}/></span>
      <span className={css.menuRowLabel}>{t('attachFile')}</span>
    </button>
    <hr className={css.menuDivider} role="separator"/>
    <button type="button" role="menuitem" aria-label={t('recentTasks')} className={css.menuRow} onClick={()=>{close();requestAnimationFrame(onRecentTask)}}>
      <span className={css.menuRowIcon}><Icon name="tasks" size={16}/></span>
      <span className={css.menuRowLabel}>{t('recentTasks')}</span>
      <span className={css.menuRowTrailing} data-menu-chevron="true" aria-hidden="true"><Icon name="chevron" size={14}/></span>
    </button>
    <button type="button" role="menuitem" aria-label={t('recentArtifacts')} className={css.menuRow} onClick={()=>{close();requestAnimationFrame(onRecentArtifact)}}>
      <span className={css.menuRowIcon}><Icon name="artifacts" size={16}/></span>
      <span className={css.menuRowLabel}>{t('recentArtifacts')}</span>
      <span className={css.menuRowTrailing} data-menu-chevron="true" aria-hidden="true"><Icon name="chevron" size={14}/></span>
    </button>
    {home&&<><hr className={css.menuDivider} role="separator"/><button type="button" role="menuitem" className={css.menuRow} data-testid="build-trigger" aria-label={t('buildTypeChoose')} onClick={()=>{close();requestAnimationFrame(onBuild)}}><span className={css.menuRowIcon}><Icon name="sparkles" size={16}/></span><span className={css.menuRowLabel}>{t('buildTypeChoose')}</span></button><button type="button" role="menuitem" className={css.menuRow} onClick={()=>{close();requestAnimationFrame(onChat)}}><span className={css.menuRowIcon}><Icon name="activity" size={16}/></span><span className={css.menuRowLabel}>{t('chatMode')}</span></button></>}
  </Menu>
}

export function ComposerSourceDialog({kind,tasks,artifacts,onClose,onTask,onArtifact}:{
  kind:'tasks'|'artifacts'|null
  tasks:ConversationSummary[]
  artifacts:Artifact[]
  onClose:()=>void
  onTask:(task:NonNullable<ConversationSummary['task']>)=>void
  onArtifact:(artifact:Artifact)=>void
}){
  const [query,setQuery]=useState('')
  const visibleTasks=tasks.filter(item=>[item.title,item.summary].join(' ').toLocaleLowerCase().includes(query.toLocaleLowerCase()))
  const visibleArtifacts=artifacts.filter(item=>[item.title,item.kind??'',String(item.version)].join(' ').toLocaleLowerCase().includes(query.toLocaleLowerCase()))
  return <Modal open={kind!==null} onClose={onClose} title={kind==='tasks'?t('recentTasks'):t('recentArtifacts')} headless backdropBlur={false} className={css.sourceDialog}>
    <header><h2>{kind==='tasks'?t('recentTasks'):t('recentArtifacts')}</h2><Button aria-label={t('close')} onClick={onClose}><Icon name="close" size={18}/></Button></header>
    <p>{t('sourceDialogHint')}</p>
    <label className={css.sourceSearch}><Icon name="search" size={16}/><input type="search" aria-label={t('search')} placeholder={t('search')} value={query} onChange={event=>setQuery(event.target.value)}/></label>
    <div className={css.sourceList}>
      {kind==='tasks'?visibleTasks.map(item=><button type="button" key={item.id} className={css.sourceRow} disabled={!item.task} onClick={()=>{if(item.task)onTask(item.task)}}><span className={css.sourceIcon}><Icon name="tasks" size={17}/></span><span className={css.sourceCopy}><strong>{item.title}</strong><small>{item.summary}</small></span><Icon name="chevron" size={14}/></button>):visibleArtifacts.map(item=><button type="button" key={item.id} className={css.sourceRow} onClick={()=>onArtifact(item)}><span className={css.sourceIcon}><Icon name="artifacts" size={17}/></span><span className={css.sourceCopy}><strong>{item.title}</strong><small>v{item.version} · {t(item.kind==='website'?'website':'document')}</small></span><Icon name="chevron" size={14}/></button>)}
      {kind==='tasks'&&!visibleTasks.length&&<div className={css.sourceEmpty}>{t('noRecentTasks')}</div>}
      {kind==='artifacts'&&!visibleArtifacts.length&&<div className={css.sourceEmpty}>{t('noRecentArtifacts')}</div>}
    </div>
  </Modal>
}
