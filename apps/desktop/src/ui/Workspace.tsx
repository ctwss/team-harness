import {retainedComposerScopes} from '../../../../packages/demo/browser/showcase-drafts'
import {visibleArtifacts} from '../../../../packages/demo/showcase-visibility'
import {rememberResourceScroll} from '../../../../packages/demo/browser/resource-scroll'
import {conversationInfo,conversationTask} from '../../../../packages/demo/collaboration'
import {taskStatusLabel} from '../../../../packages/demo/conversation/presentation'
import {artifactStatusLabel} from '../../../../packages/demo/artifacts/presentation'
import {latestArtifactFamilies} from '../../../../packages/demo/artifacts/queries'
import { useEffect,useState,useRef,useLayoutEffect,useCallback } from 'react'
import { Button,Menu,Modal } from '@deepseek-ai/dsh-client-ui-primitives'
import type { PropsRenderSlots } from '@deepseek-ai/dsh-client-ui-slots'
import type {Route} from '../plugins/navigation'
import {composerFor,type UIProps } from '../framework/ui-face'
import type { Page,Task,Artifact,ConversationMode } from '../../../../packages/demo/model'
import { readPortableArtifact,runtimeFor,preferredMachine } from '../../../../packages/demo/model'
import { text,type Word } from '../../../../packages/demo/i18n'
import {taskCategories,showcaseCapabilities,filterConversations} from '../../../../packages/demo/showcase-catalog'
import {conversationList,customizeSection,customizeSections,navigationTitle} from '../../../../packages/demo/workspace-navigation'
export {Sidebar} from './WorkspaceNavigation'
import css from './Workspace.module.css'
import { Icon } from './Icon'
import { Inbox,BotDetail,MachineDetail } from './Experience'
import {ConnectorDirectory} from './ConnectorDirectory'
import { Connections } from './Connections'
import { Select } from './Select'
import {Settings} from './Settings'
import {ReferenceList} from '../features/conversation/ReferenceList'
import {Composer} from '../features/conversation/Composer'
import {conversationArtifact,conversationKey} from '../../../../packages/demo/conversation/queries'
import { clampSizes } from '@deepseek-ai/dsh-client-ui-dockkit'
import {ConversationPage} from '../features/conversation/ConversationPage'
import {ConversationParticipants} from '../features/conversation/ConversationParticipants'
import {RelatedContent} from '../features/conversation/RelatedContent'
import {ResultPreview} from '../features/artifacts/ResultPreview'
import {focusPreviewTrigger} from './preview-focus'
import {StatusTag} from './StatusTag'
import {HomeArt} from './HomeArt'
import {GlobalSearch} from './GlobalSearch'
import {copyBrowserText} from '../../../../packages/demo/web-ui'

function TaskHeaderActions(props:UIProps){
 const data=props.useData(s=>s),route=props.useRoute(s=>s),view=props.useStore(s=>s),task=conversationTask(data,route.id??'')
 const [menuOpen,setMenuOpen]=useState(false),[renameOpen,setRenameOpen]=useState(false),[titleDraft,setTitleDraft]=useState('')
 if(route.page!=='task')return null
 const key=conversationKey(data,route.id??''),info=conversationInfo(data,key),record=data.conversations.find(item=>item.id===key)
 const items=[
  {id:'rename',label:props.t('renameTask')},
  {id:record?.pinned?'unpin':'pin',label:props.t(record?.pinned?'unpinTask':'pinTask')},
  {id:record?.favorite?'unfavorite':'favorite',label:props.t(record?.favorite?'unfavoriteTask':'favoriteTask')},
  {id:record?.archived?'unarchive':'archive',label:props.t(record?.archived?'unarchiveTask':'archiveTask'),separatorBefore:true},
  {id:record?.done?'active':'done',label:props.t(record?.done?'markActive':'markDone')},
  {id:record?.unread?'read':'unread',label:props.t(record?.unread?'markRead':'markUnread')},
  {id:'copy-link',label:props.t('copyTaskLink')},
 ]
 return <div className={css.taskHeader}>
  <ConversationParticipants data={data} scope={key} task={task} onMention={name=>{props.actions.draft('@'+name+' '+composerFor(view.composers,key).draft,key);requestAnimationFrame(()=>document.querySelector<HTMLTextAreaElement>('textarea')?.focus())}}/>
  <RelatedContent {...props}/>
  {task&&(['queued','running','failed','cancelled'].includes(task.status)||task.pausedAt!==undefined)&&<StatusTag status={task.status} label={taskStatusLabel(task)}/>}
  <Menu open={menuOpen} onClose={()=>setMenuOpen(false)} portal side="bottom" align="end" dense items={items} listClassName={css.taskMenu} onSelect={id=>{setMenuOpen(false);if(id==='rename'){setTitleDraft(info?.title??task?.title??'');setRenameOpen(true)}else if(id==='pin')void props.pinConversation(route.id!);else if(id==='unpin')void props.pinConversation(route.id!);else if(id==='favorite')void props.favoriteConversation(route.id!);else if(id==='unfavorite')void props.favoriteConversation(route.id!);else if(id==='archive')void props.archiveConversation(route.id!,true);else if(id==='unarchive')void props.archiveConversation(route.id!,false);else if(id==='done')void props.setConversationDone(route.id!,true);else if(id==='active')void props.setConversationDone(route.id!,false);else if(id==='unread')void props.setConversationUnread(route.id!,true);else if(id==='read')void props.setConversationUnread(route.id!,false);else if(id==='copy-link')void copyBrowserText(location.href).then(ok=>props.notify(props.t(ok?'taskLinkCopied':'copyFailed')))}} anchor={<Button className={css.headerIcon} aria-label={props.t('taskActions')} title={props.t('taskActions')} aria-haspopup="menu" aria-expanded={menuOpen} onClick={()=>setMenuOpen(value=>!value)}><Icon name="more" size={16}/></Button>}/>
  <Modal open={renameOpen} onClose={()=>setRenameOpen(false)} title={props.t('renameTask')} headless backdropBlur={false} className={css.renameDialog}>
   <header><h2>{props.t('renameTask')}</h2><Button aria-label={props.t('close')} onClick={()=>setRenameOpen(false)}><Icon name="close" size={18}/></Button></header>
   <label>{props.t('taskTitle')}<input autoFocus maxLength={60} value={titleDraft} onChange={event=>setTitleDraft(event.target.value)} onKeyDown={event=>{if(event.key==='Enter'&&titleDraft.trim()){void props.renameConversation(route.id!,titleDraft);setRenameOpen(false)}}}/></label>
   <footer><Button variant="outline" onClick={()=>setRenameOpen(false)}>{props.t('cancel')}</Button><Button disabled={!titleDraft.trim()} onClick={()=>{void props.renameConversation(route.id!,titleDraft);setRenameOpen(false)}}>{props.t('save')}</Button></footer>
  </Modal>
 </div>
}

export function Shell(props:UIProps&PropsRenderSlots<'team.sidebar'|'team.main'|'team.preview'>){
 const {useData,useRoute,useStore,actions,renderSlot,t,go}=props
 const route=useRoute(s=>s);const state=useStore(s=>s)
 const persistedComposers=useRef(state.composers)
 useEffect(()=>{if(persistedComposers.current===state.composers)return;persistedComposers.current=state.composers;try{localStorage.setItem('team-harness.composers.desktop.v1',JSON.stringify(state.composers))}catch{props.notify(t('composerStorageError'))}},[state.composers,props.notify,t])
 const workspace=useRef<HTMLDivElement>(null),resizeStart=useRef<number>()
 const cancelResize=useCallback(()=>{if(resizeStart.current!==undefined){actions.previewWidth(resizeStart.current);resizeStart.current=undefined;setDragging(false)}},[actions])
 const [available,setAvailable]=useState(960),[dragging,setDragging]=useState(false),[modeOpen,setModeOpen]=useState(false),[globalSearch,setGlobalSearch]=useState(false)
 useLayoutEffect(()=>{const node=workspace.current;if(!node)return;const observer=new ResizeObserver(()=>setAvailable(node.clientWidth));observer.observe(node);setAvailable(node.clientWidth);return()=>observer.disconnect()},[])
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
 const panel=useRef<HTMLElement>(null),returnFocus=useRef<HTMLElement|null>(null),wasOpen=useRef(false)
 const previousContext=useRef(state.contextOpen),previousSource=useRef(state.documentSource?.request)
 useLayoutEffect(()=>{
  if(panelOpen){
   if(!wasOpen.current)returnFocus.current=document.activeElement instanceof HTMLElement?document.activeElement:null
   if(!wasOpen.current||previousContext.current!==state.contextOpen||state.documentSource?.request!==undefined&&previousSource.current!==state.documentSource.request)panel.current?.focus()
  }
  else if(wasOpen.current&&returnFocus.current?.isConnected)returnFocus.current.focus()
  wasOpen.current=panelOpen;previousContext.current=state.contextOpen;previousSource.current=state.documentSource?.request
 },[panelOpen,state.contextOpen,state.documentSource?.request])
 useEffect(()=>{
  const handler=(event:KeyboardEvent)=>{
   if(event.defaultPrevented||document.querySelector('[role=dialog]'))return
   if(event.key==='Escape'){
    if(resizeStart.current!==undefined){event.preventDefault();cancelResize();return}
    const surface=panel.current
    if(!panelOpen)return
    if(!state.contextOpen&&artifact?.development){const current=state.artifactViews[artifact.id];if(current?.anchor||current?.annotating||current?.referencing){event.preventDefault();actions.artifactView(artifact,{anchor:undefined,annotating:false,referencing:false});surface?.focus();return}}
    if(surface?.contains(document.activeElement)&&document.activeElement!==surface){event.preventDefault();surface.focus();return}
    event.preventDefault();if(state.contextOpen)actions.context(false);else actions.preview(false)
   }
   if((event.metaKey||event.ctrlKey)&&event.key.toLowerCase()==='k'){
    event.preventDefault();setGlobalSearch(true)
   }
  }
  window.addEventListener('keydown',handler);return()=>window.removeEventListener('keydown',handler)
 },[actions,go,artifact,cancelResize,panelOpen,state.contextOpen,state.artifactViews])
 useEffect(()=>{if(route.page==='tasks'&&state.searchRequested){document.getElementById('team-search')?.focus();actions.search(false)}},[route.page,state.searchRequested,actions])
 const search=()=>{actions.search(true);go({page:'tasks'})}
 const section=customizeSection(route.page,route.section)
 const pageLabel=route.page==='overview'||route.page==='task'?'Team Harness 2.0':route.page==='customize'?(section==='connectors'?t('connectors'):section==='bots'?t('botsLabel'):t('runtimeEnvironment')):route.page==='team'?t('botsLabel'):route.page==='machines'||route.page==='infrastructure'?t('runtimeEnvironment'):t(navigationTitle(route.page))
 const conversationPage=route.page==='overview'||route.page==='task',mode:ConversationMode=state.mode??'auto',modeLabel=t(mode==='auto'?'autoMode':mode==='agent'?'agentMode':'chatMode')
 const modeItems=[{id:'auto',label:t('autoMode')+' · '+t('autoModeHint')},{id:'agent',label:t('agentMode')+' · '+t('agentModeHint')},{id:'chat',label:t('chatMode')+' · '+t('chatModeHint')},{id:'overview',label:t('overview'),separatorBefore:true}]
 return <div className={css.appFrame}>
  <div className={css.windowBar}>
   <div className={css.windowTools}>
    <button className={css.windowButton} aria-label={t('toggleNav')} title={t('toggleNav')} onClick={actions.nav}><Icon name="panel" size={18}/></button>
    <button className={css.windowButton} aria-label={t('back')} title={t('back')} disabled={route.page==='overview'} onClick={()=>window.history.back()}><Icon name="back" size={16}/></button>
    <button className={css.windowButton} aria-label={t('forward')} title={t('forward')} disabled={route.page==='overview'} onClick={()=>window.history.forward()}><Icon name="forward" size={16}/></button>
    <button className={css.windowButton} aria-label={t('search')} title={t('search')} onClick={search}><Icon name="search" size={16}/></button>
   </div>
   <span className={css.visuallyHidden}>{t('noBackend')}</span>
   <div className={css.windowControls} aria-hidden="true"><span><Icon name="menu" size={16}/></span><span><i className={css.windowMinus}/></span><span><i className={css.windowSquare}/></span><span><Icon name="close" size={16}/></span></div>
  </div>
  <div className={css.shell} data-compact={!state.nav||undefined}>
  {renderSlot('team.sidebar',{})}
  <div className={css.content}><header className={css.topbar} data-task={route.page==='task'||undefined}>
   <div className={css.row}>{conversationPage?<Menu open={modeOpen} onClose={()=>setModeOpen(false)} portal side="bottom" dense selectedId={mode} items={modeItems} listClassName={css.modelMenu} onSelect={id=>{setModeOpen(false);if(id==='overview')go({page:'overview'});else actions.mode(id as ConversationMode)}} anchor={<button className={css.modelSwitch} aria-label={t('modelMode')} title={t('modelMode')} aria-haspopup="menu" aria-expanded={modeOpen} onClick={()=>setModeOpen(value=>!value)}><span>{pageLabel}</span><span className={css.modelModeTag}>{modeLabel}</span><Icon name="down" size={16}/></button>}/>:<button className={css.modelSwitch} aria-label={pageLabel} title={pageLabel} onClick={()=>go({page:'overview'})}><span>{pageLabel}</span><Icon name="down" size={16}/></button>}</div>
   <div className={css.row}>{route.page==='task'?<TaskHeaderActions {...props}/>:<span className={css.usagePill} title={t('noBackend')}><Icon name="sparkles" size={16}/><span>{activeCount}</span></span>}<a className={css.panelLink} href="../mobile/" aria-label={t('mobile')} title={t('mobile')}><Icon name="panel" size={16}/></a></div>
  </header><div ref={workspace} className={css.workspace} data-dragging={dragging}><main className={css.main}>{renderSlot('team.main',{},{entryKey:route.page})}</main>
   {panelOpen&&<div className={css.resizeHandle} role="separator" tabIndex={0} aria-orientation="vertical" aria-label={t('resizePreview')} aria-valuemin={320} aria-valuemax={Math.floor(available-326)} aria-valuenow={Math.round(previewPixels)} onKeyDown={event=>{if(event.key==='ArrowLeft'||event.key==='ArrowRight'){event.preventDefault();resize(previewPixels+(event.key==='ArrowLeft'?24:-24))}else if(event.key==='Home'){event.preventDefault();resize(320)}else if(event.key==='End'){event.preventDefault();resize(available-326)}}} onDoubleClick={()=>actions.previewWidth(.55)} onPointerDown={event=>{resizeStart.current=state.previewWidth;event.currentTarget.focus();event.currentTarget.setPointerCapture(event.pointerId);setDragging(true)}} onPointerMove={event=>{if(resizeStart.current!==undefined)resize(workspace.current!.getBoundingClientRect().right-event.clientX)}} onPointerUp={event=>{resizeStart.current=undefined;event.currentTarget.releasePointerCapture(event.pointerId);setDragging(false)}} onPointerCancel={cancelResize} onLostPointerCapture={cancelResize}/>}
   {(preview||state.contextOpen)&&<aside ref={panel} tabIndex={-1} aria-label={t(state.contextOpen?'chatContext':'implementation')} className={css.preview} style={{width:panelOpen?previewPixels:0}} data-open={panelOpen} aria-hidden={!panelOpen} {...(panelOpen?{}:{inert:''})} onKeyDown={event=>{if(event.key==='Escape'&&event.target===event.currentTarget){event.preventDefault();event.stopPropagation();if(state.contextOpen)actions.context(false);else actions.preview(false)}}}>{renderSlot('team.preview',{})}</aside>}
  </div></div>{notice&&<div className={css.toast} role="status" data-testid="toast" data-timeout="4000"><span>{notice}</span><Button aria-label={t('close')} onClick={()=>props.notify('')}><Icon name="close" size={16}/></Button></div>}
 <GlobalSearch {...props} open={globalSearch} onClose={()=>setGlobalSearch(false)}/>
 <Modal open={!!state.confirmation} onClose={()=>actions.confirmation(null)} title={t('reset')} headless className={css.confirmation} backdropBlur={false}>
  <header><h2>{t('reset')}</h2><Button aria-label={t('close')} onClick={()=>actions.confirmation(null)}><Icon name="close" size={18}/></Button></header><p>{t('resetConfirm')}</p><footer><Button variant="outline" data-modal-autofocus onClick={()=>actions.confirmation(null)}>{t('cancel')}</Button><Button variant="primary" onClick={async()=>{const ok=await props.reset(state.confirmation==='empty');if(ok){actions.resetComposers();actions.clear();actions.confirmation(null)}}}>{t('confirm')}</Button></footer>
 </Modal></div></div>
}
function Empty({missing=false,go,t}:Pick<UIProps,'go'|'t'>&{missing?:boolean}){return <div className={css.empty}><Icon name="empty" size={42}/><h2>{t(missing?'missing':'empty')}</h2><Button variant="outline" onClick={()=>go({page:'overview'})}>{t('returnHome')}</Button></div>}
const conversationDate=new Intl.DateTimeFormat('zh-CN',{month:'numeric',day:'numeric'})
function ConversationList(props:UIProps&{items:ReturnType<typeof conversationList>}){
 const {items}=props
 return <div className={css.taskList}>{items.map(item=><button key={item.id} data-conversation-id={item.id} onClick={()=>props.go({page:'task',id:item.latestId})} className={css.taskRow}><div className={css.taskIcon}><Icon name="tasks" size={19}/></div><div className={css.grow}><strong>{item.title}</strong><small>{item.summary}</small></div><span className={css.listMeta}>{item.example&&<span className={css.exampleTag}>{props.t('exampleRecord')}</span>}{item.done&&<span className={css.categoryLabel}>{props.t('doneTask')}</span>}{item.unread&&<span className={css.categoryLabel}>{props.t('unreadTask')}</span>}{item.archived&&<span className={css.categoryLabel}>{props.t('archivedTasks')}</span>}{item.category&&<span className={css.categoryLabel}>{props.t(taskCategories.find(c=>c.id===item.category)?.label??'uncategorized')}</span>}{item.members.length>1&&<span className={css.participantStack} aria-label={props.t('participants')+' '+item.members.length}>{item.members.slice(0,3).map(member=><i key={member.kind+member.id} title={member.name}>{member.name[0]}</i>)}</span>}{item.updated>0&&<time dateTime={new Date(item.updated).toISOString()}>{conversationDate.format(item.updated)}</time>}{item.task&&['queued','running','failed','cancelled'].includes(item.task.status)&&<StatusTag status={item.task.status} label={taskStatusLabel(item.task)}/>}</span><Icon name="chevron" size={16}/></button>)}</div>
}
function Heading({page,t,subtitle}:{page:Word;subtitle?:Word;t:UIProps['t']}){return <div className={css.heading}><h1>{t(page)}</h1>{subtitle&&<p>{t(subtitle)}</p>}</div>}
function OverviewPage(props:UIProps){
 const data=props.useData(s=>s)
 const dark=data.theme==='dark'
 const prepare=(prompt:Word,bot:string)=>{props.actions.bot(bot);props.actions.machine(preferredMachine(data,bot));props.actions.draft(props.t(prompt),'new');document.querySelector<HTMLTextAreaElement>('textarea')?.focus()}
 const chooseFile=()=>document.querySelector<HTMLInputElement>('[data-testid=composer-file-input]')?.click()
 return <div className={css.homePage}>
  <div className={css.homeCenter}><div className={css.homeStack}>
   <div className={css.studioHeading}>
    <h1><span className={css.visuallyHidden}>Team Harness Studio</span><img src="./visual/assets/manus-logo.svg" alt=""/><span className={css.homeWordmark} aria-hidden="true">team harness <em>studio</em></span></h1>
    <span className={css.promoWrap}>
     <button className={css.studioPromo} onClick={()=>props.go({page:'team'})}>
      <img className={css.promoEdge} src="./visual/assets/promo-edge.webp" alt=""/>
      <img className={css.promoDots} src="./visual/assets/promo-dots.svg" alt=""/>
      <span className={css.promoContent}><span className={css.promoThumb}><img src="./visual/assets/promo-preview.webp" alt=""/></span><span className={css.promoCopy}><strong>{props.t('promoTitle')}</strong><small>{props.t('promoHint')}</small></span></span>
     </button>
    </span>
   </div>
   <div className={css.heroGrid}>
    <button className={css.buildCard} data-home-template-trigger="build" aria-label={props.t('build')} onClick={()=>prepare('buildPrompt','developer')}>
     <span className={css.heroCopy}><img alt="" width="24" height="24" src={'./visual/art/buildMark'+(dark?'Dark':'Light')+'.svg'}/><span><strong>{props.t('build')}<Icon name="chevron" size={18}/></strong><small>{props.t('buildDesc')}</small></span></span>
     <span className={css.heroArt}><HomeArt kind="build" dark={dark}/></span>
    </button>
    <button className={css.fileCard} aria-label={props.t('localFile')} onClick={chooseFile}>
     <span className={css.fileArt}><HomeArt kind="folder" dark={dark}/></span>
     <span className={css.fileCopy}><strong>{props.t('localFile')}</strong><small>{props.t('dropFile')}</small></span>
    </button>
    <button className={css.createCard} data-home-template-trigger="create" aria-label={props.t('create')} onClick={()=>prepare('designPrompt','designer')}>
     <span className={css.heroCopy}><img alt="" width="24" height="24" src="./visual/art/createMark.svg"/><span><strong>{props.t('create')}<Icon name="chevron" size={18}/></strong><small>{props.t('createDesc')}</small></span></span>
     <span className={css.heroArt}><HomeArt kind="create" dark={dark}/></span>
    </button>
   </div>
  </div></div>
  <div className={css.homeInput}><Composer {...props}/></div>
 </div>
}

function TasksPage(props:UIProps){
 const view=props.useStore(s=>s),data=props.useData(s=>s)
 const [category,setCategory]=useState(''),[capability,setCapability]=useState(''),[archived,setArchived]=useState(false)
 const items=filterConversations(conversationList(data,retainedComposerScopes(localStorage,view.composers)),{query:view.query,category,capability,archived})
 const clear=()=>{setCategory('');setCapability('');setArchived(false);props.actions.query('')}
 return <div className={css.page}><Heading page="tasks" t={props.t}/>
  <div className={css.searchRow}><input id="team-search" placeholder={props.t('searchConversations')} aria-label={props.t('searchConversations')} value={view.query} onChange={e=>props.actions.query(e.target.value)}/></div>
  <div className={css.conversationFilters}>
   <Select label={props.t('taskCategory')} value={category} options={[{id:'',label:props.t('allCategories')},...taskCategories.map(c=>({id:c.id,label:props.t(c.label)})),{id:'uncategorized',label:props.t('uncategorized')}]} onChange={setCategory}/>
   <Select label={props.t('demonstratedCapability')} value={capability} options={[{id:'',label:props.t('allCapabilities')},...showcaseCapabilities.map(c=>({id:c.id,label:props.t(c.label)}))]} onChange={setCapability}/>
   <button className={css.clearFilters} aria-label={props.t('archivedTasks')} aria-pressed={archived} onClick={()=>setArchived(value=>!value)}><Icon name="archive" size={14}/>{props.t('archivedTasks')}</button>
   <span className={css.filterCount} role="status">{items.length} {props.t('conversationResults')}</span>
   {(category||capability||view.query||archived)&&<button className={css.clearFilters} onClick={clear}>{props.t('clearConversationFilters')}</button>}
  </div>
  {items.length?<ConversationList {...props} items={items}/>:<div className={css.empty}><Icon name="search" size={32}/><p>{props.t('noMatchingConversations')}</p>{(category||capability||view.query||archived)&&<Button variant="outline" onClick={clear}>{props.t('clearConversationFilters')}</Button>}</div>}
 </div>
}
export function TaskMain(props:UIProps&PropsRenderSlots<'team.conversation.extension'>){
 const data=props.useData(s=>s),route=props.useRoute(s=>s)
 const id=route.id??'',task=conversationTask(data,id)
 return <div key={id} className={css.pageEnter} data-page="task" data-object-id={route.id}>{conversationInfo(data,id)?<ConversationPage {...props} id={id} task={task} data={data}/>:<Empty {...props} missing/>}</div>
}
function TeamPage(props:UIProps){
 const {useData,useRoute,useStore,actions,t,go}=props
 const data=useData(s=>s)
 return <div className={css.page}><Heading page="botsLabel" subtitle="teamDesc" t={t}/><div className={css.grid}>{data.bots.map(bot=><article className={css.card} key={bot.id}><div className={css.row}><span className={css.avatar} style={{background:bot.color}}>{bot.name[0]}</span><div className={css.grow}><h2>{bot.name}</h2><small>{bot.role}</small></div><StatusTag status={bot.enabled?'ready':'offline'}/></div><p className={css.botDescription}>{bot.responsibility}</p><div className={css.field}><span>{t('provider')}</span><strong>{bot.provider}</strong></div><div className={css.tags}>{bot.capabilities.map(cap=><span key={cap}>{cap}</span>)}</div><div className={css.actions}><Button variant="outline" onClick={()=>go({page:'team',id:bot.id})}>{t('details')}</Button><Button variant="outline" onClick={()=>void props.bot(bot.id)}>{t(bot.enabled?'disable':'enable')}</Button><Button variant="primary" disabled={!bot.enabled} onClick={()=>{actions.bot(bot.id);actions.machine(preferredMachine(data,bot.id));go({page:'overview'})}}>{t('start')}<Icon name="forward" size={16}/></Button></div></article>)}</div></div>
}
function InfrastructurePage(props:UIProps){
 const {useData,useRoute,useStore,actions,t,go}=props
 const data=useData(s=>s)
 return <div className={css.page}><Heading page="workspaceResources" subtitle="workspaceResourcesHint" t={t}/><div className={css.grid}>{data.resources.map(resource=><article className={css.card} key={resource.id}><div className={css.row}><span className={css.resourceIcon}><Icon name="infrastructure" size={22}/></span><div className={css.grow}><h2>{resource.name}</h2><small>{resource.kind}</small></div><StatusTag status={resource.status}/></div><p className={css.muted}>{resource.region}</p><div className={css.field}><span>{t('usage')}</span><strong>{resource.load}%</strong></div><div className={css.meter}><span style={{width:resource.load+'%'}}/></div><Button variant="outline" disabled={resource.status==='preparing'} onClick={()=>void props.deploy(resource.id)}>{resource.status==='preparing'&&<span className="th-spinning"><Icon name="loader" size={14}/></span>}{t(resource.status==='preparing'?'preparing':'deploy')}</Button></article>)}</div></div>
}
function ArtifactsPage(props:UIProps){
 const {useData,useRoute,useStore,actions,t,go}=props
 const data=useData(s=>s)
 const [query,setQuery]=useState('')
 const artifacts=latestArtifactFamilies(visibleArtifacts(data,retainedComposerScopes(localStorage))).filter(({artifact})=>artifact.title.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()))
 return <div className={css.page}><Heading page="artifacts" subtitle="artifactsDesc" t={t}/><div className={css.searchRow}><input aria-label={t('searchArtifacts')} placeholder={t('searchArtifacts')} value={query} onChange={event=>setQuery(event.target.value)}/></div>{artifacts.length?<div className={css.grid}>{artifacts.map(({artifact,versions})=><article className={css.card} key={artifact.id} data-artifact-family={versions.at(-1)?.id??artifact.id} data-artifact-version-count={versions.length}><div className={css.artThumb} aria-label={artifact.title}><div {...{inert:''}}><ResultPreview artifact={artifact}/></div></div><h2>{artifact.title}</h2><div className={css.row}><span className={css.tag}>v{artifact.version}{versions.length>1?' · '+versions.length+' '+t('versions'):''}</span><StatusTag status={artifact.approved?'approved':'succeeded'} label={artifactStatusLabel(artifact)}/></div><div className={css.actions}><Button variant="outline" data-preview-open={artifact.id} onClick={()=>actions.selected(artifact.id)}>{t('open')}</Button><Button onClick={()=>go({page:'task',id:artifact.taskId})}>{t('sourceConversation')}</Button></div></article>)}</div>:<Empty {...props}/>}</div>
}
function SettingsPage(props:UIProps){
 const data=props.useData(s=>s)
 return <Settings theme={data.theme} t={props.t} onTheme={value=>void props.theme(value)} onReset={empty=>props.actions.confirmation(empty?'empty':'reset')} onFailure={()=>void props.create('演示：设计并实现团队首页','developer','workstation',true)} onClose={()=>props.go({page:'overview'})}/>
}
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
function customizeContent(route:Route){
 if(route.page==='infrastructure'||route.section==='resources')return InfrastructurePage
 const section=customizeSection(route.page,route.section)
 if(section==='connectors')return ConnectorDirectory
 if(route.page==='team'&&route.id)return BotDetail
 if(route.page==='machines'&&route.id)return MachineDetail
 return section==='bots'?TeamPage:Connections
}
function CustomizePage(props:UIProps){
 const route=props.useRoute(s=>s),section=customizeSection(route.page,route.section)
 const resources=route.page==='infrastructure'||route.section==='resources',Content=customizeContent(route)
 return <div className={css.customizePage}>
  <nav className={css.sectionNavigation} aria-label={props.t('customize')}>{customizeSections.map(item=><button key={item.id} aria-current={section===item.id?'page':undefined} onClick={()=>props.go({page:'customize',section:item.id})}><Icon name={item.icon} size={17}/>{props.t(item.label)}</button>)}</nav>
  <section className={css.customizeContent}>{section==='environments'&&<div className={css.environmentLinks}><Button onClick={()=>props.go(resources?{page:'customize',section:'environments'}:{page:'customize',section:'resources'})}><Icon name={resources?'back':'infrastructure'} size={15}/>{props.t(resources?'environmentOverview':'workspaceResources')}</Button></div>}
  <Content {...props}/></section>
 </div>
}
const pageComponents={inbox:Inbox,overview:OverviewPage,tasks:TasksPage,task:Empty,team:CustomizePage,machines:CustomizePage,infrastructure:CustomizePage,customize:CustomizePage,artifacts:ArtifactsPage,activity:Empty,settings:SettingsPage,share:SharePage}
export function Main(props:UIProps){
 const route=props.useRoute(s=>s)
 const PageComponent=pageComponents[route.page]
 return <div key={route.page+':'+(route.id??'')+':'+(route.section??'')} className={css.pageEnter} data-page={route.page} data-object-id={route.id}><PageComponent {...props}/></div>
}
