import {WorkspaceResources} from '../features/conversation/WorkspaceResources'
import {ConversationActions} from './ConversationActions'
import {appendComposerPrompt} from '../../../../packages/demo/browser/composers'
import {assistantExamples} from '../../../../packages/demo/assistant-home'
import {retainedComposerScopes} from '../../../../packages/demo/browser/showcase-drafts'
import {visibleArtifacts} from '../../../../packages/demo/showcase-visibility'
import {rememberResourceScroll} from '../../../../packages/demo/browser/resource-scroll'
import {conversationInfo,conversationTask} from '../../../../packages/demo/collaboration'
import {taskStatusLabel} from '../../../../packages/demo/conversation/presentation'
import {artifactKind,artifactLibrarySummary,artifactStatusLabel} from '../../../../packages/demo/artifacts/presentation'
import {latestArtifactFamilies} from '../../../../packages/demo/artifacts/queries'
import { useEffect,useState,useRef,useLayoutEffect,useCallback } from 'react'
import { Button,Modal } from '@deepseek-ai/dsh-client-ui-primitives'
import type { PropsRenderSlots } from '@deepseek-ai/dsh-client-ui-slots'
import {composerFor,DEFAULT_PREVIEW_WIDTH,type UIProps } from '../framework/ui-face'
import { readPortableArtifact } from '../../../../packages/demo/model'
import {type Word} from '../../../../packages/demo/i18n'
import {taskCategories,showcaseCapabilities,filterConversations} from '../../../../packages/demo/showcase-catalog'
import {conversationList,customizeSection,navigationTitle} from '../../../../packages/demo/workspace-navigation'
export {Sidebar} from './WorkspaceNavigation'
import css from './Workspace.module.css'
import { Icon } from './Icon'
import { HomeArt } from './HomeArt'
import { Inbox } from './Experience'

import { Select } from './Select'
import {WorkspaceSettings} from './WorkspaceSettings'
import {ReferenceList} from '../features/conversation/ReferenceList'
import {Composer} from '../features/conversation/Composer'
import {conversationArtifact,conversationKey} from '../../../../packages/demo/conversation/queries'
import {toolDetail} from '../../../../packages/demo/conversation/tool-detail'
import { clampSizes } from '@deepseek-ai/dsh-client-ui-dockkit'
import {ConversationPage} from '../features/conversation/ConversationPage'
import {ConversationParticipants} from '../features/conversation/ConversationParticipants'
import {RelatedContent} from '../features/conversation/RelatedContent'
import {ResultPreview} from '../features/artifacts/ResultPreview'
import {StatusTag} from './StatusTag'
import {GlobalSearch} from './GlobalSearch'
import {copyBrowserText} from '../../../../packages/demo/web-ui'
import {projectFileCopies} from '../../../../packages/demo/conversation/project-files'

function TaskHeaderActions(props:UIProps){
 const data=props.useData(s=>s),route=props.useRoute(s=>s),view=props.useStore(s=>s),task=conversationTask(data,route.id??'')
 if(route.page!=='task')return null
 const key=conversationKey(data,route.id??'')
 return <div className={css.taskHeader}>
  <ConversationParticipants data={data} scope={key} task={task} onCoordinator={id=>void props.coordinator(route.id!,id)} onMention={name=>{props.actions.draft('@'+name+' '+composerFor(view.composers,key).draft,key);requestAnimationFrame(()=>document.querySelector<HTMLElement>('[data-primary-editor=true]')?.focus())}}/>
  <RelatedContent {...props}/>
  {task&&(['queued','running','failed','cancelled'].includes(task.status)||task.pausedAt!==undefined)&&<StatusTag status={task.status} label={taskStatusLabel(task)}/>}
  <ConversationActions {...props} id={route.id!} onOpenProjectFiles={projectFileCopies(data,route.id!).length?()=>props.actions.taskFiles(key):undefined}/>
 </div>
}

export function Shell(props:UIProps&PropsRenderSlots<'team.sidebar'|'team.main'|'team.preview'>){
 const {useData,useRoute,useStore,actions,renderSlot,t,go}=props
 const route=useRoute(s=>s);const state=useStore(s=>s)
 const persistedComposers=useRef(state.composers)
 useEffect(()=>{if(persistedComposers.current===state.composers)return;persistedComposers.current=state.composers;try{localStorage.setItem('team-harness.composers.desktop.v1',JSON.stringify(state.composers))}catch{props.notify(t('composerStorageError'))}},[state.composers,props.notify,t])
 const workspace=useRef<HTMLDivElement>(null),resizeStart=useRef<number>()
 const cancelResize=useCallback(()=>{if(resizeStart.current!==undefined){actions.previewWidth(resizeStart.current);resizeStart.current=undefined;setDragging(false)}},[actions])
 const [viewportWidth,setViewportWidth]=useState(window.innerWidth),[available,setAvailable]=useState(960),[dragging,setDragging]=useState(false)
 useLayoutEffect(()=>{const node=workspace.current;if(!node)return;const observer=new ResizeObserver(()=>{setAvailable(node.clientWidth);setViewportWidth(window.innerWidth)});observer.observe(node);setAvailable(node.clientWidth);return()=>observer.disconnect()},[])
 const fractions=clampSizes([1-state.previewWidth,state.previewWidth],320/Math.max(640,available-6))
 const previewPixels=fractions[1]*(available-6)
 const resize=(pixels:number)=>actions.previewWidth(clampSizes([available-6-pixels,pixels],320/Math.max(640,available-6))[1])
 const notice=useData(s=>s.notice)
 useEffect(()=>{if(!notice)return;const timer=setTimeout(()=>props.notify(''),4000);return()=>clearTimeout(timer)},[notice,props.notify])
 const activeCount=useData(s=>s.tasks.filter(task=>task.status==='queued'||task.status==='running').length)
 const conversation=useData(s=>route.page==='task'?conversationTask(s,route.id!):undefined)
 const conversationRecord=useData(s=>route.page==='task'?conversationInfo(s,route.id!):undefined),readConversation=useRef('')
 useEffect(()=>{if(route.page!=='task'||!route.id){readConversation.current='';return}if(readConversation.current===route.id)return;readConversation.current=route.id;if(conversationRecord?.unread)void props.setConversationUnread(route.id,false,true)},[route.page,route.id,conversationRecord?.unread,props.setConversationUnread])
 const artifact=useData(s=>{if(route.page==='task'){const key=conversationKey(s,route.id!),selected=s.artifacts.find(item=>item.id===state.selected);return selected&&conversationKey(s,selected.taskId)===key?selected:conversationArtifact(s,route.id!)}return s.artifacts.find(a=>a.id===state.selected)})
 const previewScope=useData(s=>route.page==='task'?'task:'+conversationKey(s,route.id):route.page)
 const previousScope=useRef(previewScope)
 useLayoutEffect(()=>{if(previousScope.current!==previewScope){const keep=route.page==='task'&&state.preview&&state.selectedForTask===route.id;previousScope.current=previewScope;if(!keep)actions.preview(false);actions.context(false)}},[previewScope,route.page,route.id,state.preview,state.selectedForTask,actions])
 const preview=!!artifact&&(route.page==='task'&&!!conversation||route.page==='artifacts')
 const resourcePositions=useRef(new Map<string,number>())
 useEffect(()=>{if(workspace.current)return rememberResourceScroll(workspace.current,resourcePositions.current)},[])
 const panelOpen=!!(state.contextOpen&&route.page==='task'||preview&&state.preview)
 const canvasActive=useData(s=>route.page==='task'&&state.contextOpen&&state.workPanel==='tool'&&!!toolDetail(s,route.id??'',state.toolSelection)?.imageGeneration)
 const canExpandReader=state.workPanel==='attachment'||canvasActive
 const expandedReader=state.contextOpen&&canExpandReader&&state.readerExpanded
 const previewOnly=panelOpen&&(available<760||expandedReader)
 useLayoutEffect(()=>{if(state.readerExpanded&&(!state.contextOpen||!canExpandReader))actions.readerExpanded(false)},[state.readerExpanded,state.contextOpen,canExpandReader,actions])
 const panel=useRef<HTMLElement>(null),returnFocus=useRef<HTMLElement|null>(null),wasOpen=useRef(false)
 const previousContext=useRef(state.contextOpen),previousSource=useRef(state.documentSource?.request)
 useLayoutEffect(()=>{
  if(panelOpen){
   // A narrow preview makes main inert during commit, which can already move focus to body.
   if(!wasOpen.current&&document.activeElement instanceof HTMLElement&&document.activeElement!==document.body)returnFocus.current=document.activeElement
   if(!wasOpen.current||previousContext.current!==state.contextOpen||state.documentSource?.request!==undefined&&previousSource.current!==state.documentSource.request)panel.current?.focus()
  }
  else if(wasOpen.current&&returnFocus.current?.isConnected)returnFocus.current.focus()
  wasOpen.current=panelOpen;previousContext.current=state.contextOpen;previousSource.current=state.documentSource?.request
 },[panelOpen,state.contextOpen,state.documentSource?.request])
 useLayoutEffect(()=>{if(panelOpen&&available<760&&workspace.current?.querySelector('main')?.contains(document.activeElement))panel.current?.focus({preventScroll:true})},[panelOpen,available])
 useEffect(()=>{
  const handler=(event:KeyboardEvent)=>{
   if(event.defaultPrevented||[...document.querySelectorAll<HTMLElement>('[role=dialog]')].some(dialog=>!dialog.closest('[hidden],[inert],[aria-hidden="true"]')&&dialog.getClientRects().length>0))return
   if(event.key==='Escape'){
    if(resizeStart.current!==undefined){event.preventDefault();cancelResize();return}
    const surface=panel.current
    if(!panelOpen)return
    if(!state.contextOpen&&artifact?.development){const current=state.artifactViews[artifact.id];if(current?.anchor||current?.annotating||current?.referencing){event.preventDefault();actions.artifactView(artifact,{anchor:undefined,annotating:false,referencing:false});surface?.focus();return}}
    if(expandedReader){event.preventDefault();actions.readerExpanded(false);return}
    if(state.contextOpen&&state.workPanel==='attachment'){event.preventDefault();actions.context(false);return}
    if(surface?.contains(document.activeElement)&&document.activeElement!==surface){event.preventDefault();surface.focus();return}
    event.preventDefault();if(state.contextOpen)actions.context(false);else actions.preview(false)
   }
   if((event.metaKey||event.ctrlKey)&&event.key.toLowerCase()==='k'){
    event.preventDefault();actions.search(true)
   }
  }
  window.addEventListener('keydown',handler);return()=>window.removeEventListener('keydown',handler)
 },[actions,go,artifact,cancelResize,panelOpen,state.contextOpen,state.workPanel,state.artifactViews,expandedReader])
 const search=()=>actions.search(true)
 const section=customizeSection(route.page,route.section)
 const pageLabel=route.page==='overview'||route.page==='task'?'Team Harness 2.0':route.page==='customize'?(section==='connectors'?t('connectors'):section==='bots'?t('botsLabel'):t('runtimeEnvironment')):route.page==='team'?t('botsLabel'):route.page==='machines'||route.page==='infrastructure'?t('runtimeEnvironment'):t(navigationTitle(route.page))
 return <div className={css.appFrame} data-conversation-shell>
  <div className={css.windowBar}>
   <div className={css.windowTools}>
    <button className={css.windowButton} aria-label={t('toggleNav')} title={t('toggleNav')} onClick={actions.nav}><Icon name="panel" size={18}/></button>
    <button className={css.windowButton} aria-label={t('back')} title={t('back')} disabled={route.page==='overview'} onClick={()=>window.history.back()}><Icon name="back" size={16}/></button>
    <button className={css.windowButton} aria-label={t('forward')} title={t('forward')} disabled={route.page==='overview'} onClick={()=>window.history.forward()}><Icon name="forward" size={16}/></button>
    <button className={css.windowButton} data-global-search-trigger aria-label={t('globalSearch')} title={t('globalSearch')+' · Ctrl+K'} onClick={search}><Icon name="search" size={16}/></button>
   </div>
   <span className={css.visuallyHidden}>{t('noBackend')}</span>
   <div className={css.windowControls} aria-hidden="true"><span><Icon name="menu" size={16}/></span><span><i className={css.windowMinus}/></span><span><i className={css.windowSquare}/></span><span><Icon name="close" size={16}/></span></div>
  </div>
  <div className={css.shell} data-compact={!state.nav||viewportWidth<1100||panelOpen&&viewportWidth<1280||undefined}>
  {renderSlot('team.sidebar',{})}
  <div className={css.content}><header className={css.topbar} data-task={route.page==='task'||undefined} data-panel={panelOpen&&!previewOnly||undefined} style={panelOpen&&!previewOnly?{paddingRight:previewPixels+16}:undefined}>
   <div className={css.row}>{route.page==='overview'||route.page==='task'?<span className={css.workspaceTitle}>{pageLabel}</span>:<button className={css.modelSwitch} aria-label={pageLabel} title={pageLabel} onClick={()=>go({page:'overview'})}><span>{pageLabel}</span><Icon name="down" size={16}/></button>}{route.page==='task'&&<details className={css.demoBadge} data-testid="demo-boundary"><summary data-testid="persistent-demo-label">{t('demoLabel')}</summary><p>{t('deliveryBoundary')}</p></details>}</div>
   <div className={css.row}>{route.page==='task'?<><div data-conversation-tools/><TaskHeaderActions {...props}/></>:<span className={css.usagePill} title={t('noBackend')}><Icon name="sparkles" size={16}/><span>{activeCount}</span></span>}<a className={css.panelLink} href="../mobile/" aria-label={t('mobile')} title={t('mobile')}><Icon name="panel" size={16}/></a></div>
  </header><div ref={workspace} className={css.workspace} onFocusCapture={event=>{if(!panelOpen&&event.target instanceof HTMLElement)returnFocus.current=event.target}} data-dragging={dragging} data-has-panel={panelOpen&&available>=760||undefined} data-reader-expanded={expandedReader||undefined} data-preview-only={previewOnly||undefined}><main className={css.main} {...(previewOnly?{inert:''}:{})}>{renderSlot('team.main',{},{entryKey:route.page})}</main>
   {panelOpen&&!previewOnly&&<div className={css.resizeHandle} role="separator" tabIndex={0} aria-orientation="vertical" aria-label={t('resizePreview')} aria-valuemin={320} aria-valuemax={Math.floor(available-326)} aria-valuenow={Math.round(previewPixels)} onKeyDown={event=>{if(event.key==='ArrowLeft'||event.key==='ArrowRight'){event.preventDefault();resize(previewPixels+(event.key==='ArrowLeft'?24:-24))}else if(event.key==='Home'){event.preventDefault();resize(320)}else if(event.key==='End'){event.preventDefault();resize(available-326)}}} onDoubleClick={()=>actions.previewWidth(DEFAULT_PREVIEW_WIDTH)} onPointerDown={event=>{resizeStart.current=state.previewWidth;event.currentTarget.focus();event.currentTarget.setPointerCapture(event.pointerId);setDragging(true)}} onPointerMove={event=>{if(resizeStart.current!==undefined)resize(workspace.current!.getBoundingClientRect().right-event.clientX)}} onPointerUp={event=>{resizeStart.current=undefined;event.currentTarget.releasePointerCapture(event.pointerId);setDragging(false)}} onPointerCancel={cancelResize} onLostPointerCapture={cancelResize}/>}
   {(preview||state.contextOpen)&&<aside ref={panel} tabIndex={-1} aria-label={t(state.contextOpen?'chatContext':'implementation')} className={css.preview} style={{width:panelOpen?(previewOnly?available:previewPixels):0}} data-open={panelOpen} aria-hidden={!panelOpen} {...(panelOpen?{}:{inert:''})} onKeyDown={event=>{if(event.key==='Escape'&&event.target===event.currentTarget){event.preventDefault();event.stopPropagation();if(expandedReader)actions.readerExpanded(false);else if(state.contextOpen)actions.context(false);else actions.preview(false)}}}>{panelOpen&&route.page==='task'&&conversation&&<WorkspaceResources key={previewScope} {...props} scope={route.id!} taskId={route.id!} artifactId={artifact?.id}/>}{renderSlot('team.preview',{})}</aside>}
  </div></div>{notice&&<div className={css.toast} role="status" data-testid="toast" data-timeout="4000"><span>{notice}</span><Button aria-label={t('close')} onClick={()=>props.notify('')}><Icon name="close" size={16}/></Button></div>}
 <GlobalSearch {...props} open={state.searchOpen} onClose={()=>actions.search(false)}/>
 <WorkspaceSettings {...props}/></div></div>
}
function Empty({missing=false,go,t}:Pick<UIProps,'go'|'t'>&{missing?:boolean}){return <div className={css.empty}><Icon name="empty" size={42}/><h2>{t(missing?'missing':'empty')}</h2><Button variant="outline" onClick={()=>go({page:'overview'})}>{t('returnHome')}</Button></div>}
const conversationDate=new Intl.DateTimeFormat('zh-CN',{month:'numeric',day:'numeric'})
function ConversationList(props:UIProps&{items:ReturnType<typeof conversationList>}){
 return <div className={css.taskList}>{props.items.map(item=>{
  const active=item.task&&['queued','running','failed','cancelled'].includes(item.task.status)
  const label=item.unread?'unreadTask':item.archived?'archivedTasks':item.done?'doneTask':undefined
  return <button key={item.id} data-conversation-id={item.id} data-unread={item.unread||undefined} onClick={()=>props.go({page:'task',id:item.latestId})} className={css.taskRow}><div className={css.taskIcon}><Icon name="tasks" size={19}/></div><div className={css.grow}><strong>{item.title}</strong><small>{item.summary}</small></div><span className={css.listMeta}>{active&&item.task?<StatusTag status={item.task.status} label={taskStatusLabel(item.task)}/>:label?<span className={css.categoryLabel}>{props.t(label)}</span>:null}{item.updated>0&&<time dateTime={new Date(item.updated).toISOString()}>{conversationDate.format(item.updated)}</time>}</span><Icon name="chevron" size={16}/></button>
 })}</div>
}
function Heading({page,t,subtitle}:{page:Word;subtitle?:Word;t:UIProps['t']}){return <div className={css.heading}><h1>{t(page)}</h1>{subtitle&&<p>{t(subtitle)}</p>}</div>}
function OverviewPage(props:UIProps){
 const composers=props.useStore(s=>s.composers)
 const dark=props.useData(s=>s.theme==='dark')
 const [homeShellActive,setHomeShellActive]=useState(false)
 useEffect(()=>{
  const handler=(event:Event)=>setHomeShellActive(!!(event as CustomEvent<{active?:boolean}>).detail?.active)
  window.addEventListener('dsh-home-shell-state',handler)
  return()=>window.removeEventListener('dsh-home-shell-state',handler)
 },[])
 const prepare=(prompt:Word)=>{try{props.actions.draft(appendComposerPrompt(composerFor(composers,'new').draft,props.t(prompt)),'new')}catch(error){props.notify(error instanceof Error?error.message:String(error));return};document.querySelector<HTMLElement>('[data-testid="task-composer-editor"] [data-primary-editor=true]')?.focus()}
 return <div className={css.homePage} data-testid="assistant-home" data-feature-open={homeShellActive||undefined}>
  {!homeShellActive&&<div className={css.homeCenter}><div className={css.homeStack}>
   <header className={css.studioHeading}>
    <h1><Icon name="mark" size={44}/><span className={css.homeWordmark}>team harness <em>studio</em></span></h1>
    <button className={css.homeTeamLink} onClick={()=>props.go({page:'team'})}><Icon name="team" size={20}/><span><strong>{props.t('promoTitle')}</strong><small>{props.t('promoHint')}</small></span><Icon name="forward" size={16}/></button>
   </header>
   <div className={css.heroGrid}>
    <button className={css.buildCard} data-home-template-trigger="build" aria-label={props.t('build')} onClick={()=>window.dispatchEvent(new CustomEvent('dsh-home-open-build'))}>
     <span className={css.heroCopy}><Icon name="build" size={24}/><span><strong>{props.t('build')}<Icon name="chevron" size={18}/></strong><small>{props.t('buildDesc')}</small></span></span><span className={css.heroArt}><HomeArt kind="build" dark={dark}/></span>
    </button>
    <button className={css.createCard} data-home-template-trigger="create" aria-label={props.t('create')} onClick={()=>prepare('designPrompt')}>
     <span className={css.heroCopy}><Icon name="palette" size={24}/><span><strong>{props.t('create')}<Icon name="chevron" size={18}/></strong><small>{props.t('createDesc')}</small></span></span><span className={css.heroArt}><HomeArt kind="create" dark={dark}/></span>
    </button>
    <button className={css.fileCard} aria-label={props.t('localFile')} onClick={()=>document.querySelector<HTMLInputElement>('[data-testid=composer-file-input]')?.click()}>
     <span className={css.fileArt}><HomeArt kind="folder" dark={dark}/></span><span className={css.fileCopy}><strong>{props.t('localFile')}</strong><small>{props.t('attachFile')}</small></span>
    </button>
   </div>
   <details className={css.homeExamples}><summary>{props.t('assistantExamples')}</summary><div>{assistantExamples.map(example=><button key={example.id} data-testid={'assistant-example-'+example.id} onClick={()=>prepare(example.prompt)}><Icon name={example.icon} size={18}/><span><strong>{props.t(example.title)}</strong><small>{props.t(example.hint)}</small></span></button>)}</div></details>
  </div></div>}
  <div className={css.homeInput}><Composer {...props}/></div>
 </div>
}

function TasksPage(props:UIProps){
 const view=props.useStore(s=>s),data=props.useData(s=>s)
 const [category,setCategory]=useState(''),[capability,setCapability]=useState(''),[archived,setArchived]=useState(false),[filtersOpen,setFiltersOpen]=useState(false)
 const filterCount=Number(!!category)+Number(!!capability)+Number(archived)
 const items=filterConversations(conversationList(data,retainedComposerScopes(localStorage,view.composers)),{query:view.query,category,capability,archived})
 const clear=()=>{setCategory('');setCapability('');setArchived(false);props.actions.query('')}
 return <div className={css.page}><Heading page="tasks" t={props.t}/>
  <div className={css.libraryToolbar}><div className={css.searchRow}><input id="team-search" placeholder={props.t('searchConversations')} aria-label={props.t('searchConversations')} value={view.query} onChange={e=>props.actions.query(e.target.value)}/></div><button className={css.filterTrigger} aria-label={props.t('filters')} aria-expanded={filtersOpen} aria-controls="conversation-filters" onClick={()=>setFiltersOpen(value=>!value)}><Icon name="sliders" size={16}/>{props.t('filters')}{filterCount>0&&<span>{filterCount}</span>}</button><span className={css.filterCount} role="status">{items.length} {props.t('conversationResults')}</span>{(filterCount>0||view.query)&&<button className={css.clearFilters} onClick={clear}>{props.t('clearConversationFilters')}</button>}</div>
  <div id="conversation-filters" className={css.conversationFilters} hidden={!filtersOpen}>
   <Select label={props.t('taskCategory')} value={category} options={[{id:'',label:props.t('allCategories')},...taskCategories.map(c=>({id:c.id,label:props.t(c.label)})),{id:'uncategorized',label:props.t('uncategorized')}]} onChange={setCategory}/>
   <Select label={props.t('demonstratedCapability')} value={capability} options={[{id:'',label:props.t('allCapabilities')},...showcaseCapabilities.map(c=>({id:c.id,label:props.t(c.label)}))]} onChange={setCapability}/>
   <button className={css.clearFilters} aria-label={props.t('archivedTasks')} aria-pressed={archived} onClick={()=>setArchived(value=>!value)}><Icon name="archive" size={14}/>{props.t('archivedTasks')}</button>
  </div>
  {items.length?<ConversationList {...props} items={items}/>:<div className={css.empty}><Icon name="search" size={32}/><p>{props.t('noMatchingConversations')}</p>{(category||capability||view.query||archived)&&<Button variant="outline" onClick={clear}>{props.t('clearConversationFilters')}</Button>}</div>}
 </div>
}
export function TaskMain(props:UIProps&PropsRenderSlots<'team.conversation.extension'>){
 const data=props.useData(s=>s),route=props.useRoute(s=>s)
 const id=route.id??'',task=conversationTask(data,id)
 return <div key={conversationKey(data,id)} className={css.pageEnter} data-page="task" data-object-id={route.id}>{conversationInfo(data,id)?<ConversationPage {...props} id={id} task={task} data={data}/>:<Empty {...props} missing/>}</div>
}
function ArtifactsPage(props:UIProps){
 const {useData,actions,t,go}=props,data=useData(s=>s)
 const [query,setQuery]=useState(''),[kind,setKind]=useState('')
 const artifacts=latestArtifactFamilies(visibleArtifacts(data,retainedComposerScopes(localStorage))).filter(({artifact})=>(!kind||artifactKind(artifact)===kind)&&artifact.title.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()))
 return <div className={css.page}><Heading page="artifacts" subtitle="artifactsDesc" t={t}/><div className={css.libraryToolbar}><div className={css.searchRow}><input aria-label={t('searchArtifacts')} placeholder={t('searchArtifacts')} value={query} onChange={event=>setQuery(event.target.value)}/></div><Select label={t('artifactType')} value={kind} options={[{id:'',label:t('allArtifacts')},{id:'document',label:t('document')},{id:'website',label:t('website')}]} onChange={setKind}/></div>{artifacts.length?<div className={css.grid}>{artifacts.map(({artifact,versions})=><article className={css.libraryCard} key={artifact.id} data-artifact-family={versions.at(-1)?.id??artifact.id} data-artifact-version-count={versions.length}><div className={css.artThumb} aria-hidden="true">{artifactKind(artifact)==='document'?<div className={css.documentCover} data-artifact-cover="document"><span><Icon name="tasks" size={16}/>{t('document')}</span><strong>{artifact.title}</strong><p>{artifactLibrarySummary(artifact)}</p></div>:<div className={css.webThumb} {...{inert:''}}><ResultPreview artifact={artifact}/></div>}</div><h2 className={css.libraryTitle}><button className={css.artifactOpen} aria-label={t('open')+' '+artifact.title} data-preview-open={artifact.id} onClick={()=>actions.selected(artifact.id)}>{artifact.title}</button></h2><div className={css.artifactMeta}><span>v{artifact.version}{versions.length>1?' · '+versions.length+' '+t('versions'):''}</span>{artifact.approved||artifact.reviewRequired?<StatusTag status={artifact.approved?'approved':'succeeded'} label={artifactStatusLabel(artifact)}/>:<span>{t(artifactKind(artifact))}</span>}</div><div className={css.libraryActions}><Select label={t('moreActions')+' · '+artifact.title} value="" icon="more" iconOnly options={[{id:'origin',label:t('sourceConversation')}]} onChange={()=>go({page:'task',id:artifact.taskId})}/></div></article>)}</div>:<div className={css.empty}><Icon name="search" size={32}/><p>{t(query||kind?'noMatchingArtifacts':'empty')}</p>{(query||kind)&&<Button variant="outline" onClick={()=>{setQuery('');setKind('')}}>{t('clearConversationFilters')}</Button>}</div>}</div>
}
function SettingsPage(){return null}
function SharePage(props:UIProps){
 const {useData,useRoute,useStore,actions,t,go}=props
 const data=useData(s=>s)
 const route=useRoute(s=>s)
 const local=data.shares.find(share=>share.id===route.id)
 const portable=readPortableArtifact(route.snapshot)
 const share=local??(portable?{id:route.id??'portable',artifact:portable,revoked:false}:undefined)
 const opened=useRef('')
 const [revokeOpen,setRevokeOpen]=useState(false)
 useEffect(()=>{if(local&&!local.revoked&&opened.current!==local.id){opened.current=local.id;void props.openShare(local.id)}},[local?.id,local?.revoked,props.openShare])
 if(!share||share.revoked)return <Empty {...props} missing/>
 return <><div className={css.page}><Heading page="shareTitle" subtitle="shareDesc" t={t}/><h2>{share.artifact.title}</h2>{local&&<div className={css.shareMeta} data-testid="share-access"><span>{t('localShare')}</span><span>{t('shareViews')} {local.views??0}</span>{local.lastOpenedAt&&<time dateTime={new Date(local.lastOpenedAt).toISOString()}>{conversationDate.format(local.lastOpenedAt)}</time>}</div>}<div className={css.shareActions}><label>{t('copy')}<input className={css.shareInput} readOnly value={location.href} onFocus={e=>e.target.select()}/></label><Button variant="outline" onClick={()=>void copyBrowserText(location.href).then(ok=>props.notify(props.t(ok?'shareLinkCopied':'copyFailed')))}>{t('copyShareLink')}</Button>{local&&<Button variant="outline" onClick={()=>setRevokeOpen(true)}>{t('revoke')}</Button>}</div><ReferenceList references={share.artifact.references??[]}/><div className={css.sharedCanvas}><ResultPreview artifact={share.artifact}/></div><p className={css.muted}>{t('shareLimit')}</p></div>
 <Modal open={revokeOpen} onClose={()=>setRevokeOpen(false)} title={t('revoke')} headless className={css.confirmation} backdropBlur={false}><header><h2>{t('revoke')}</h2><Button aria-label={t('close')} onClick={()=>setRevokeOpen(false)}><Icon name="close" size={18}/></Button></header><p>{t('revokeShareConfirm')}</p><footer><Button variant="outline" data-modal-autofocus onClick={()=>setRevokeOpen(false)}>{t('cancel')}</Button><Button variant="primary" onClick={async()=>{if(local)await props.revoke(local.id);setRevokeOpen(false)}}>{t('revokeConfirm')}</Button></footer></Modal></>
}
const pageComponents={inbox:Inbox,overview:OverviewPage,tasks:TasksPage,task:Empty,team:Empty,machines:Empty,infrastructure:Empty,customize:Empty,artifacts:ArtifactsPage,activity:Empty,settings:SettingsPage,share:SharePage}
export function Main(props:UIProps){
 const route=props.useRoute(s=>s)
 const PageComponent=pageComponents[route.page]
 return <div key={route.page+':'+(route.id??'')+':'+(route.section??'')} className={css.pageEnter} data-page={route.page} data-object-id={route.id}><PageComponent {...props}/></div>
}
