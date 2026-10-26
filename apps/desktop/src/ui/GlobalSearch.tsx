import {conversationSearchDocuments,findConversationMatches} from '../../../../packages/demo/conversation/search'
import {presentConversation} from '../../../../packages/demo/conversation/presentation'
import {requestConversationLocate} from '../../../../packages/demo/browser/conversation-tools'
import {Fragment,useEffect,useRef,useState} from 'react'
import {Modal,Button} from '@deepseek-ai/dsh-client-ui-primitives'
import type {UIProps} from '../framework/ui-face'
import {conversationList,recentConversations} from '../../../../packages/demo/workspace-navigation'
import {visibleArtifacts} from '../../../../packages/demo/showcase-visibility'
import {latestArtifactFamilies} from '../../../../packages/demo/artifacts/queries'
import {retainedComposerScopes} from '../../../../packages/demo/browser/showcase-drafts'
import type {IconName} from '../../../../packages/demo/icons'
import {Icon} from './Icon'
import css from './GlobalSearch.module.css'

interface SearchResult {id:string;kind:'new'|'task'|'artifact'|'bot'|'machine';title:string;summary:string;icon:IconName;archived?:boolean;run:()=>void}

/** Global navigation search; it reads projections and never mutates business data. */
export function GlobalSearch(props:UIProps&{open:boolean;onClose:()=>void}){
 const data=props.useData(s=>s),view=props.useStore(s=>s),input=useRef<HTMLInputElement>(null)
 const [query,setQuery]=useState(''),[active,setActive]=useState(0),[includeArchived,setIncludeArchived]=useState(false)
 const preserved=retainedComposerScopes(localStorage,view.composers)
 const conversations=recentConversations(conversationList(data,preserved),includeArchived)
 const artifacts=latestArtifactFamilies(visibleArtifacts(data,preserved))
 const q=query.trim().toLocaleLowerCase()
 const taskResults=conversations.map(item=>({item,match:q?findConversationMatches(conversationSearchDocuments(presentConversation(data,item.latestId).timeline),query)[0]:undefined})).filter(({item,match})=>!!match||[item.title,item.summary,item.search].join(' ').toLocaleLowerCase().includes(q)).slice(0,q?6:3).map(({item,match}):SearchResult=>({id:'task:'+item.id,kind:'task',title:item.title,summary:match?match.document.text.slice(Math.max(0,match.start-35),match.end+80):item.summary,icon:'tasks',archived:item.archived,run:()=>{if(match)requestConversationLocate({scope:item.id,turnId:match.document.turnId,role:match.document.role,attempt:match.document.attempt,start:match.start,end:match.end});props.go({page:'task',id:item.latestId})}}))
 const artifactResults=artifacts.filter(({artifact:item})=>[item.title,item.content].join(' ').toLocaleLowerCase().includes(q)).slice(0,6).map(({artifact:item,versions}):SearchResult=>({id:'artifact:'+item.id,kind:'artifact',title:item.title,summary:'v'+item.version+' · '+versions.length+' '+props.t('versions')+' · '+props.t(item.kind==='website'?'website':'document'),icon:'artifacts',run:()=>{props.go({page:'task',id:item.taskId});requestAnimationFrame(()=>props.actions.selected(item.id,item.taskId))}}))
 const botResults=data.bots.filter(bot=>[bot.name,bot.role,bot.provider,bot.responsibility].join(' ').toLocaleLowerCase().includes(q)).slice(0,4).map((bot):SearchResult=>({id:'bot:'+bot.id,kind:'bot',title:bot.name,summary:bot.role+' · '+bot.provider,icon:'team',run:()=>props.go({page:'team',id:bot.id})}))
 const machineResults=data.machines.filter(machine=>[machine.name,machine.host,machine.path,machine.system].join(' ').toLocaleLowerCase().includes(q)).slice(0,4).map((machine):SearchResult=>({id:'machine:'+machine.id,kind:'machine',title:machine.name,summary:machine.host+' · '+machine.path,icon:'machines',run:()=>props.go({page:'machines',id:machine.id})}))
 const results:SearchResult[]=q?[...taskResults,...artifactResults,...botResults,...machineResults]:[{id:'new',kind:'new',title:props.t('newTask'),summary:'',icon:'squarePlus',run:()=>{props.actions.preview(false);props.actions.context(false);props.go({page:'overview'})}},...taskResults,...artifactResults.slice(0,2)]
 const kindLabel:Record<SearchResult['kind'],string>={new:'',task:props.t(q?'tasks':'recent'),artifact:props.t('artifacts'),bot:props.t('botsLabel'),machine:props.t('machines')}
 useEffect(()=>{if(props.open){setQuery('');setActive(0);setIncludeArchived(false);requestAnimationFrame(()=>input.current?.focus())}},[props.open])
 useEffect(()=>{document.getElementById('global-search-result-'+active)?.scrollIntoView({block:'nearest'})},[active,query])
 const choose=(result?:SearchResult)=>{if(!result)return;props.onClose();requestAnimationFrame(result.run)}
 const keydown=(event:React.KeyboardEvent<HTMLInputElement>)=>{
  if(event.nativeEvent.isComposing||event.keyCode===229)return
  if(!results.length&&event.key!=='Escape')return
  if(event.key==='ArrowDown'){event.preventDefault();setActive(value=>Math.min(results.length-1,value+1))}
  else if(event.key==='ArrowUp'){event.preventDefault();setActive(value=>Math.max(0,value-1))}
  else if(event.key==='Enter'){event.preventDefault();choose(results[active])}
  else if(event.key==='Escape'){event.preventDefault();props.onClose()}
 }
 return <Modal open={props.open} onClose={props.onClose} title={props.t('globalSearch')} headless backdrop="transparent" backdropBlur={false} className={css.globalSearchDialog}>
  <header className={css.searchHeader}><Icon name="search" size={20}/><input ref={input} data-modal-autofocus type="search" role="combobox" aria-expanded="true" aria-autocomplete="list" aria-label={props.t('globalSearch')} placeholder={props.t('globalSearchPlaceholder')} value={query} onChange={event=>{setQuery(event.target.value);setActive(0)}} onKeyDown={keydown} aria-controls="global-search-results" aria-activedescendant={results[active]?'global-search-result-'+active:undefined}/><Button className={css.close} aria-label={props.t('close')} onClick={props.onClose}><Icon name="close" size={18}/></Button></header>
  <div id="global-search-results" className={css.globalSearchList} role="listbox" aria-label={props.t('globalSearchResults')}>
   {results.map((result,index)=><Fragment key={result.id}>
    {result.kind!=='new'&&(index===0||results[index-1].kind!==result.kind)&&<div role="presentation" className={css.group}>{kindLabel[result.kind]}</div>}
    <button type="button" role="option" id={'global-search-result-'+index} aria-setsize={results.length} aria-posinset={index+1} aria-selected={index===active} data-global-result data-global-kind={result.kind} data-global-index={index} onMouseEnter={()=>setActive(index)} onClick={()=>choose(result)}><span className={css.resultIcon}><Icon name={result.icon} size={18}/></span><span className={css.copy}><strong>{result.title}</strong>{q&&result.kind==='task'&&!result.title.toLocaleLowerCase().includes(q)&&<small>{result.summary}</small>}</span>{result.kind!=='task'&&result.kind!=='new'&&<span className={css.meta}>{result.summary}</span>}{result.archived&&<span className={css.meta}>{props.t('archivedTasks')}</span>}</button>
   </Fragment>)}
   {!results.length&&<div className={css.empty}><Icon name="search" size={24}/><span>{props.t('globalSearchEmpty')}</span></div>}
  </div>
  <footer className={css.footer}><label><input type="checkbox" checked={includeArchived} onChange={event=>{setIncludeArchived(event.target.checked);setActive(0)}}/>{props.t('archivedTasks')}</label><span className={css.keys}><kbd>↑</kbd><kbd>↓</kbd>{props.t('searchNavigate')}<kbd>↵</kbd>{props.t('searchOpen')}</span></footer>
 </Modal>
}
