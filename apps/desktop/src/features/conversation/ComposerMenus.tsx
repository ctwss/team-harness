import {useState,type Ref} from 'react'
import {Button,Menu,Modal} from '@deepseek-ai/dsh-client-ui-primitives'
import type {AppConnection} from '../../../../../packages/demo/connectors'
import type {Artifact} from '../../../../../packages/demo/model'
import type {ConversationSummary} from '../../../../../packages/demo/workspace-navigation'
import type {MarkdownFormat} from '../../../../../packages/demo/browser/composers'
import {enabledConnections} from '../../../../../packages/demo/connectors'
import {text as t} from '../../../../../packages/demo/i18n'
import {Icon} from '../../ui/Icon'
import css from './Composer.module.css'

export function ComposerAddMenu({triggerRef,onAttach,onConnectors,onRecentTask,onRecentArtifact,onContext}:{
  triggerRef?:Ref<HTMLButtonElement>
  onAttach:()=>void
  onConnectors:()=>void
  onRecentTask:()=>void
  onRecentArtifact:()=>void
  onContext:()=>void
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
    <div className={css.menuIntro} role="presentation"><strong>{t('addContext')}</strong><span>{t('composerAddHint')}</span></div>
    <button type="button" role="menuitem" aria-label={t('attachFile')} className={css.menuRow} onClick={()=>{close();onAttach()}}>
      <span className={css.menuRowIcon}><Icon name="paperclip" size={17}/></span>
      <span className={css.menuRowCopy}><strong>{t('attachFile')}</strong><small>{t('composerFileHint')}</small></span>
    </button>
    <button type="button" role="menuitem" aria-label={t('connectorChoose')} className={css.menuRow} onClick={()=>{close();requestAnimationFrame(onConnectors)}}>
      <span className={css.menuRowIcon}><Icon name="cable" size={17}/></span>
      <span className={css.menuRowCopy}><strong>{t('connectorChoose')}</strong><small>{t('composerConnectorHint')}</small></span>
    </button>
    <button type="button" role="menuitem" aria-label={t('recentTasks')} className={css.menuRow} onClick={()=>{close();requestAnimationFrame(onRecentTask)}}>
      <span className={css.menuRowIcon}><Icon name="tasks" size={17}/></span>
      <span className={css.menuRowCopy}><strong>{t('recentTasks')}</strong><small>{t('referenceTaskHint')}</small></span>
    </button>
    <button type="button" role="menuitem" aria-label={t('recentArtifacts')} className={css.menuRow} onClick={()=>{close();requestAnimationFrame(onRecentArtifact)}}>
      <span className={css.menuRowIcon}><Icon name="artifacts" size={17}/></span>
      <span className={css.menuRowCopy}><strong>{t('recentArtifacts')}</strong><small>{t('referenceArtifactHint')}</small></span>
    </button>
    <button type="button" role="menuitem" aria-label={t('inputSettings')} className={css.menuRow} onClick={()=>{close();onContext()}}>
      <span className={css.menuRowIcon}><Icon name="sliders" size={17}/></span>
      <span className={css.menuRowCopy}><strong>{t('inputSettings')}</strong><small>{t('composerSettingsHint')}</small></span>
    </button>
    <div className={css.menuFoot} role="presentation">{t('composerDropFiles')} · {t('composerFileHint')}</div>
  </Menu>
}

export function ConnectorMenu({triggerRef,connections,selected,onChange,onManage}:{
  triggerRef?:Ref<HTMLButtonElement>
  connections:AppConnection[]
  selected:string[]
  onChange:(ids:string[])=>void
  onManage:()=>void
}){
  const [open,setOpen]=useState(false),[query,setQuery]=useState('')
  const active=enabledConnections(connections,selected).map(item=>item.id)
  const selectedSet=new Set(active)
  const visibleConnections=connections.filter(item=>item.name.toLocaleLowerCase().includes(query.toLocaleLowerCase()))
  const toggle=(id:string)=>onChange(selectedSet.has(id)?active.filter(item=>item!==id):[...active,id])
  return <Menu
    open={open}
    onClose={()=>setOpen(false)}
    portal
    side="top"
    align="start"
    autoFocus
    listClassName={css.connectorMenu}
    className={css.menuAnchor}
    anchor={<Button ref={triggerRef} className={css.footerRoundButton} aria-label={t('connectorChoose')} title={t('connectorChoose')} aria-haspopup="menu" aria-expanded={open} onClick={()=>{if(!open)setQuery('');setOpen(value=>!value)}}><Icon name="cable" size={16}/>{active.length>0&&<span className={css.toolBadge}>{active.length}</span>}</Button>}
  >
    <div className={css.connectorMenuHead} role="presentation"><strong>{t('connectorSelection')}</strong><span>{active.length} / {connections.length}</span></div>
    {connections.length>0&&<label className={css.connectorMenuSearch}><Icon name="search" size={14}/><input type="search" aria-label={t('connectorSearchLabel')} placeholder={t('connectorSearchLabel')} value={query} onChange={event=>setQuery(event.target.value)}/></label>}
    {connections.length?<div className={css.connectorMenuList}>
      {visibleConnections.map(connection=><button type="button" role="menuitem" key={connection.id} aria-pressed={selectedSet.has(connection.id)} className={css.connectorMenuRow} onClick={()=>toggle(connection.id)}>
        <span className={css.connectorMenuMark}>{connection.name.slice(0,1).toUpperCase()}</span>
        <span className={css.connectorMenuCopy}><strong>{connection.name}</strong><small>{t(selectedSet.has(connection.id)?'connectorSelected':'connectorNotSelected')}</small></span>
        <span className={css.connectorMenuCheck} data-selected={selectedSet.has(connection.id)}><Icon name={selectedSet.has(connection.id)?'check':'plus'} size={14}/></span>
      </button>)}
    </div>:<div className={css.connectorMenuEmpty}><Icon name="cable" size={24}/><span>{t('connectorNoConnections')}</span><small>{t('connectorSelectionHint')}</small></div>}
    {connections.length>0&&!visibleConnections.length&&<div className={css.connectorMenuEmpty}><span>{t('connectorSearchEmpty')}</span></div>}
    <div className={css.connectorMenuDivider} role="separator"/>
    <button type="button" role="menuitem" aria-label={t('connectorManage')} className={css.connectorMenuManage} onClick={()=>{setOpen(false);onManage()}}><Icon name="plus" size={15}/><span>{t('connectorManage')}</span></button>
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

export function ComposerFormatMenu({onFormat}:{onFormat:(kind:MarkdownFormat)=>void}){
  const [open,setOpen]=useState(false)
  const items:[MarkdownFormat,string,string][]=[['bold',t('bold'),'Ctrl+B'],['italic',t('italic'),'Ctrl+I'],['inlineCode',t('inlineCode'),'`'],['link',t('link'),'Ctrl+K'],['bulletList',t('bulletList'),'']]
  return <Menu open={open} onClose={()=>setOpen(false)} portal side="top" align="start" autoFocus listClassName={css.connectorMenu} className={css.menuAnchor} anchor={<Button className={css.footerRoundButton} aria-label={t('format')} title={t('format')} aria-haspopup="menu" aria-expanded={open} onClick={()=>setOpen(value=>!value)}><Icon name="type" size={16}/></Button>}>
    <div className={css.connectorMenuHead} role="presentation"><strong>{t('format')}</strong></div>
    <div className={css.formatMenuList}>{items.map(([id,label,shortcut])=><button type="button" role="menuitem" key={id} aria-label={label} className={css.formatMenuRow} onClick={()=>{setOpen(false);onFormat(id)}}><span>{label}</span>{shortcut&&<kbd>{shortcut}</kbd>}</button>)}</div>
    <div className={css.connectorMenuDivider} role="separator"/>
    <div className={css.menuFoot} role="presentation">{t('formatHint')}</div>
  </Menu>
}
