import {useEffect,useRef,useState} from 'react'
import {Modal,Button} from '@deepseek-ai/dsh-client-ui-primitives'
import type {UIProps} from '../framework/ui-face'
import {conversationList,recentConversations} from '../../../../packages/demo/workspace-navigation'
import {visibleArtifacts} from '../../../../packages/demo/showcase-visibility'
import {latestArtifactFamilies} from '../../../../packages/demo/artifacts/queries'
import {retainedComposerScopes} from '../../../../packages/demo/browser/showcase-drafts'
import type {IconName} from '../../../../packages/demo/icons'
import {Icon} from './Icon'
import css from './Workspace.module.css'

interface SearchResult {id:string;kind:'task'|'artifact'|'bot'|'machine';title:string;summary:string;icon:IconName;archived?:boolean;run:()=>void}

/** Global navigation search; it reads projections and never mutates business data. */
export function GlobalSearch(props:UIProps&{open:boolean;onClose:()=>void}){
 const data=props.useData(s=>s),view=props.useStore(s=>s),input=useRef<HTMLInputElement>(null)
 const [query,setQuery]=useState(''),[active,setActive]=useState(0),[includeArchived,setIncludeArchived]=useState(false)
 const preserved=retainedComposerScopes(localStorage,view.composers)
 const conversations=recentConversations(conversationList(data,preserved),includeArchived)
 const artifacts=latestArtifactFamilies(visibleArtifacts(data,preserved))
 const q=query.trim().toLocaleLowerCase()
 const taskResults=conversations.filter(item=>[item.title,item.summary,item.search].join(' ').toLocaleLowerCase().includes(q)).slice(0,6).map((item):SearchResult=>({id:'task:'+item.id,kind:'task',title:item.title,summary:item.summary,icon:'tasks',archived:item.archived,run:()=>props.go({page:'task',id:item.latestId})}))
 const artifactResults=artifacts.filter(({artifact:item})=>[item.title,item.content].join(' ').toLocaleLowerCase().includes(q)).slice(0,6).map(({artifact:item,versions}):SearchResult=>({id:'artifact:'+item.id,kind:'artifact',title:item.title,summary:'v'+item.version+' · '+versions.length+' '+props.t('versions')+' · '+props.t(item.kind==='website'?'website':'document'),icon:'artifacts',run:()=>{props.go({page:'task',id:item.taskId});requestAnimationFrame(()=>props.actions.selected(item.id,item.taskId))}}))
 const botResults=data.bots.filter(bot=>[bot.name,bot.role,bot.provider,bot.responsibility].join(' ').toLocaleLowerCase().includes(q)).slice(0,4).map((bot):SearchResult=>({id:'bot:'+bot.id,kind:'bot',title:bot.name,summary:bot.role+' · '+bot.provider,icon:'team',run:()=>props.go({page:'team',id:bot.id})}))
 const machineResults=data.machines.filter(machine=>[machine.name,machine.host,machine.path,machine.system].join(' ').toLocaleLowerCase().includes(q)).slice(0,4).map((machine):SearchResult=>({id:'machine:'+machine.id,kind:'machine',title:machine.name,summary:machine.host+' · '+machine.path,icon:'machines',run:()=>props.go({page:'machines',id:machine.id})}))
 const results=q?[...taskResults,...artifactResults,...botResults,...machineResults]:[...taskResults.slice(0,3),...artifactResults.slice(0,2)]
 const kindLabel:Record<SearchResult['kind'],string>={task:props.t('tasks'),artifact:props.t('artifacts'),bot:props.t('botsLabel'),machine:props.t('machines')}
 useEffect(()=>{if(props.open){setQuery('');setActive(0);setIncludeArchived(false);requestAnimationFrame(()=>input.current?.focus())}},[props.open])
 useEffect(()=>{setActive(0)},[query,includeArchived])
 useEffect(()=>{document.getElementById('global-search-result-'+active)?.scrollIntoView({block:'nearest'})},[active,query])
 const choose=(result?:SearchResult)=>{if(!result)return;props.onClose();requestAnimationFrame(result.run)}
 const keydown=(event:React.KeyboardEvent<HTMLInputElement>)=>{
  if(event.key==='ArrowDown'){event.preventDefault();setActive(value=>Math.min(results.length-1,value+1))}
  else if(event.key==='ArrowUp'){event.preventDefault();setActive(value=>Math.max(0,value-1))}
  else if(event.key==='Enter'){event.preventDefault();choose(results[active])}
  else if(event.key==='Escape'){event.preventDefault();props.onClose()}
 }
 return <Modal open={props.open} onClose={props.onClose} title={props.t('globalSearch')} headless backdropBlur={false} className={css.globalSearchDialog}>
  <header><div><h2>{props.t('globalSearch')}</h2><p>{props.t('globalSearchHint')}</p></div><Button aria-label={props.t('close')} onClick={props.onClose}><Icon name="close" size={18}/></Button></header>
  <label className={css.globalSearchInput}><Icon name="search" size={17}/><input ref={input} type="search" aria-label={props.t('globalSearch')} placeholder={props.t('globalSearchPlaceholder')} value={query} onChange={event=>setQuery(event.target.value)} onKeyDown={keydown} aria-controls="global-search-results" aria-activedescendant={results[active]?'global-search-result-'+active:undefined}/><kbd>Esc</kbd></label>
  <div className={css.globalSearchFilters}><button type="button" aria-pressed={includeArchived} onClick={()=>setIncludeArchived(value=>!value)}><Icon name="archive" size={14}/>{props.t('archivedTasks')}</button></div>
  <div id="global-search-results" className={css.globalSearchList} role="listbox" aria-label={props.t('globalSearchResults')}>
   {results.map((result,index)=><button type="button" role="option" id={'global-search-result-'+index} aria-setsize={results.length} aria-posinset={index+1} aria-selected={index===active} key={result.id} data-global-result data-global-kind={result.kind} data-global-index={index} onMouseEnter={()=>setActive(index)} onClick={()=>choose(result)}><span className={css.globalSearchIcon}><Icon name={result.icon} size={17}/></span><span className={css.globalSearchCopy}><strong>{result.title}</strong><small>{result.summary}</small></span><span className={css.globalSearchKind}>{kindLabel[result.kind]}{result.archived?' · '+props.t('archivedTasks'):''}</span><Icon name="chevron" size={14}/></button>)}
   {!results.length&&<div className={css.globalSearchEmpty}>{props.t('globalSearchEmpty')}</div>}
  </div>
 </Modal>
}
