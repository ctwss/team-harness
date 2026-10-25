import {useLayoutEffect,useRef,useState,type ReactNode} from 'react'
import {Button,Modal} from '@deepseek-ai/dsh-client-ui-primitives'
import type {Word} from '../../../../packages/demo/i18n'
import {type CapabilitySection} from '../../../../packages/demo/capabilities'
import {settingsPages,settingsGroups,searchSettings,capabilitySettingsKey,resolveSettingsView} from '../../../../packages/demo/settings'
import {revealSetting} from '../../../../packages/demo/browser/settings-navigation'
import {SettingsContent} from './SettingsContent'
import {Icon} from './Icon'
import css from './Settings.module.css'

export function Settings({open,theme,t,onTheme,onReset,onFailure,onClose,capabilities,capabilitySection,onCapabilitySelect,selected,onSelect,demoConnections}:{open:boolean;theme:'light'|'dark';t:(key:Word)=>string;onTheme:(theme:'light'|'dark')=>void;onReset:(empty:boolean)=>void;onFailure:()=>void;onClose:()=>void;capabilities:ReactNode;capabilitySection:CapabilitySection;onCapabilitySelect:(section:CapabilitySection)=>void;selected:Word;onSelect:(key:Word)=>void;demoConnections?:ReactNode}){
 const [query,setQuery]=useState(''),[searchTarget,setSearchTarget]=useState<{key:Word;target:Word;focus:boolean}>()
 useLayoutEffect(()=>{if(!open){setQuery('');setSearchTarget(undefined)}},[open])
 const viewport=useRef<HTMLDivElement>(null)
 const selectedKey=selected==='assistantCapabilities'?capabilitySettingsKey(capabilitySection):selected
 const setSelected=(key:Word)=>{const section=settingsPages.find(item=>item.key===key);if(section?.capability)onCapabilitySelect(section.capability);else onSelect(key)}
 const activeView=resolveSettingsView(selectedKey)
 const results=searchSettings(query,t),searching=!!query.trim()
 const visible=searching?settingsPages.filter(page=>results.some(result=>result.page.key===page.key)):settingsPages
 const changeQuery=(value:string)=>{
  setQuery(value)
  const found=searchSettings(value,t),pages=new Set(found.map(result=>result.page.key))
  if(pages.size===1){setSelected(found[0].page.key);setSearchTarget({key:found[0].page.key,target:found[0].target,focus:false})}
 }
 useLayoutEffect(()=>{if(selected!=='assistantCapabilities'&&viewport.current)viewport.current.scrollTop=0},[selectedKey,selected])
 useLayoutEffect(()=>{if(searchTarget?.key===selectedKey&&viewport.current)return revealSetting(viewport.current,searchTarget.target,searchTarget.focus)},[searchTarget,selectedKey])

 return <Modal open={open} onClose={onClose} title={t('settings')} headless className={css.settingsDialog}>
  <div className={css.dialogLayout} data-settings-dialog data-searching={searching||undefined} data-capabilities-open={selected==='assistantCapabilities'||undefined}>
   <aside className={css.sidebar}>
    <div className={css.identity}><span className={css.avatar}>L</span><div><strong>{t('account')}</strong><small>{t('workspaceName')}</small></div></div>
    <label className={css.search}><Icon name="search" size={15}/><input data-modal-autofocus aria-label={t('settingsSearch')} placeholder={t('settingsSearch')} value={query} onChange={event=>changeQuery(event.target.value)}/></label>
    <nav className={css.navigation} aria-label={t('settings')}>
     {searching?<div className={css.searchResults} aria-label={t('settingsSearch')}>{results.map(result=><button key={result.page.key+':'+result.target} type="button" className={css.searchResult} onClick={()=>{setSelected(result.page.key);setSearchTarget({key:result.page.key,target:result.target,focus:true});setQuery('')}}><Icon name={result.page.icon} size={16}/><span>{result.title}<small>{t(result.page.key)}</small></span><Icon name="chevron" size={14}/></button>)}</div>:null}
     {settingsGroups.map(label=>{const items=visible.filter(section=>section.group===label);return items.length?<div className={css.group} key={label} data-settings-group={label}><p>{t(label)}</p>{items.map(section=><button type="button" key={section.key} aria-current={selectedKey===section.key?'page':undefined} className={selectedKey===section.key?css.navSelected:css.navItem} onClick={()=>{setSelected(section.key);setQuery('')}}><Icon name={section.icon} size={16}/>{t(section.key)}</button>)}</div>:null})}
     {!visible.length&&<p className={css.noResults} data-settings-empty>{t('empty')}</p>}
    </nav>
   </aside>
    <Button className={css.close} aria-label={t('close')} onClick={onClose}><Icon name="close" size={18}/></Button>
   <section className={css.main}>
    <div className={css.content}>
     <header className={css.header}><h1 tabIndex={-1} data-settings-heading>{t(selectedKey)}</h1></header>
     <div ref={viewport} className={css.scroll} data-capability-scroll>{visible.length?<div className={css.panel} data-panel={selected} data-section={selectedKey}>{<SettingsContent view={activeView.page.view} theme={theme} t={t} onTheme={onTheme} onReset={onReset} onFailure={onFailure} capabilities={capabilities} demoConnections={demoConnections}/>}</div>:<p className={css.noResults} data-settings-empty>{t('empty')}</p>}</div>
    </div>
   </section>
  </div>
 </Modal>
}
