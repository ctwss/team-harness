import { useEffect,useState,useRef,useLayoutEffect } from 'react'
import { Button,Modal } from '@deepseek-ai/dsh-client-ui-primitives'
import type { PropsRenderSlots } from '@deepseek-ai/dsh-client-ui-slots'
import type { UIProps } from '../framework/ui-face'
import type { Page,Task,Artifact } from '../../../../packages/demo/model'
import { readPortableArtifact,runtimeFor,preferredMachine } from '../../../../packages/demo/model'
import { text,type Word } from '../../../../packages/demo/i18n'
import { pages } from '../plugins/navigation'
import css from './Workspace.module.css'
import { Icon } from './Icon'
import { Inbox,BotDetail,MachineDetail } from './Experience'
import { Connections } from './Connections'
import { Select } from './Select'
import { HomeArt } from './HomeArt'
import {Settings} from './Settings'
import {Composer} from './Composer'
import {conversationWork,conversationFiles} from '../../../../packages/demo/chat'
import { clampSizes } from '@deepseek-ai/dsh-client-ui-dockkit'
import {ConversationPage,ResultPreview} from './ConversationWorkspace'
import {focusPreviewTrigger} from './preview-focus'
import {StatusTag} from './StatusTag'

export function Shell(props:UIProps&PropsRenderSlots<'team.sidebar'|'team.main'|'team.preview'>){
 const {useData,useRoute,useStore,actions,renderSlot,t,go}=props
 const route=useRoute(s=>s);const state=useStore(s=>s)
 const pendingSearch=useRef(false)
 const workspace=useRef<HTMLDivElement>(null)
 const [available,setAvailable]=useState(960),[dragging,setDragging]=useState(false)
 useLayoutEffect(()=>{const node=workspace.current;if(!node)return;const observer=new ResizeObserver(()=>setAvailable(node.clientWidth));observer.observe(node);setAvailable(node.clientWidth);return()=>observer.disconnect()},[])
 const fractions=clampSizes([1-state.previewWidth,state.previewWidth],320/Math.max(640,available-6))
 const previewPixels=fractions[1]*(available-6)
 const resize=(pixels:number)=>actions.previewWidth(clampSizes([available-6-pixels,pixels],320/Math.max(640,available-6))[1])
 const notice=useData(s=>s.notice)
 const conversation=useData(s=>route.page==='task'?s.tasks.find(task=>task.id===route.id):undefined)
 const work=useData(s=>conversation?conversationWork(s,conversation.id):undefined)
 const hasFiles=useData(s=>conversation?conversationFiles(s,conversation.id).length>0:false)
 const artifact=useData(s=>route.page==='task'?s.artifacts.find(a=>a.id===s.tasks.find(task=>task.id===route.id)?.artifactId):s.artifacts.find(a=>a.id===state.selected))
 const preview=state.previewStart||route.page==='task'&&!!conversation&&(!!artifact||!!work||hasFiles)||artifact&&route.page==='artifacts'
 useEffect(()=>{
  const handler=(event:KeyboardEvent)=>{
   if(event.defaultPrevented||document.querySelector('[role=dialog]'))return
   if(event.key==='Escape'){
    const restore=document.activeElement?.closest('aside[data-open]')
    actions.preview(false);if(restore){if(state.previewStart)document.getElementById('workspace-launcher')?.focus();else if(artifact)focusPreviewTrigger(artifact.id)}
   }
   if((event.metaKey||event.ctrlKey)&&event.key.toLowerCase()==='k'){
    event.preventDefault();const search=document.getElementById('team-search')
    if(search)search.focus();else{pendingSearch.current=true;go({page:'tasks'})}
   }
  }
  window.addEventListener('keydown',handler);return()=>window.removeEventListener('keydown',handler)
 },[actions,go,artifact?.id,state.previewStart])
 useEffect(()=>{if(route.page==='tasks'&&pendingSearch.current){document.getElementById('team-search')?.focus();pendingSearch.current=false}},[route.page])
 return <div className={css.shell} data-compact={!state.nav||undefined}>
  {renderSlot('team.sidebar',{})}
  <div className={css.content}><header className={css.topbar}>
   <div className={css.row}><Button className={css.headerIcon} aria-label={t('toggleNav')} onClick={actions.nav}><Icon name="panel" size={18}/></Button><span>{t('project')}</span><small>/ {t(route.page==='task'?'tasks':route.page==='share'?'shareTitle':route.page)}</small></div>
   <div className={css.row}><span className={css.tag}>{t('noBackend')}</span><a className={css.smallLink} href="../mobile/">{t('mobile')}<Icon name="external" size={13}/></a><Button className={css.headerIcon} id="workspace-launcher" aria-label={t('openWorkspace')} title={t('openWorkspace')} onClick={actions.workspace}><Icon name="panel" size={18}/></Button><span className={css.member}>L</span></div>
  </header><div ref={workspace} className={css.workspace} data-dragging={dragging}><main className={css.main}>{renderSlot('team.main',{},{entryKey:route.page})}</main>
   {preview&&state.preview&&<div className={css.resizeHandle} role="separator" tabIndex={0} aria-orientation="vertical" aria-label={t('resizePreview')} aria-valuemin={320} aria-valuemax={Math.floor(available-326)} aria-valuenow={Math.round(previewPixels)} onKeyDown={event=>{if(event.key==='ArrowLeft'||event.key==='ArrowRight'){event.preventDefault();resize(previewPixels+(event.key==='ArrowLeft'?24:-24))}else if(event.key==='Home'){event.preventDefault();resize(320)}else if(event.key==='End'){event.preventDefault();resize(available-326)}}} onPointerDown={event=>{event.currentTarget.setPointerCapture(event.pointerId);setDragging(true)}} onPointerMove={event=>{if(dragging)resize(workspace.current!.getBoundingClientRect().right-event.clientX)}} onPointerUp={event=>{event.currentTarget.releasePointerCapture(event.pointerId);setDragging(false)}} onLostPointerCapture={()=>setDragging(false)}/>}
   {preview&&<aside className={css.preview} style={{width:state.preview?previewPixels:0}} data-open={state.preview} aria-hidden={!state.preview} {...(state.preview?{}:{inert:''})}>{renderSlot('team.preview',{})}</aside>}
  </div></div>{notice&&<div className={css.toast} role="status"><span>{notice}</span><Button aria-label={t('close')} onClick={()=>props.notify('')}><Icon name="close" size={16}/></Button></div>}
 <Modal open={!!state.confirmation} onClose={()=>actions.confirmation(null)} title={t('reset')} headless className={css.confirmation} backdropBlur={false}>
  <header><h2>{t('reset')}</h2><Button aria-label={t('close')} onClick={()=>actions.confirmation(null)}><Icon name="close" size={18}/></Button></header><p>{t('resetConfirm')}</p><footer><Button variant="outline" data-modal-autofocus onClick={()=>actions.confirmation(null)}>{t('cancel')}</Button><Button variant="primary" onClick={async()=>{const ok=await props.reset(state.confirmation==='empty');if(ok){actions.resetComposers();actions.clear();actions.confirmation(null)}}}>{t('confirm')}</Button></footer>
 </Modal></div>
}
export function Sidebar({useRoute,useData,actions,go,t}:UIProps){
 const route=useRoute(s=>s)
 const tasks=useData(s=>s.tasks)
 return <aside className={css.sidebar}>
 <button className={css.newTask} onClick={()=>{actions.clear();go({page:'overview'})}}><Icon name="plus" size={18}/><span>{t('newTask')}</span></button>
 <nav aria-label={t('navigation')}>{pages.map(page=><button key={page} className={(route.page===page||(route.page==='task'&&page==='tasks'))?css.navActive:css.navItem} aria-label={t(page as Word)} title={t(page as Word)} onClick={()=>go({page})} data-testid={'nav-'+page}><span className={css.glyph}><Icon name={page as Exclude<Page,'task'|'share'>} size={18}/></span><span>{t(page as Word)}</span></button>)}</nav>
 <div className={css.history}><div className={css.caption}>{t('recent')}</div>{tasks.slice(0,6).map(task=><button key={task.id} onClick={()=>go({page:'task',id:task.id})}><i data-running={['queued','running'].includes(task.status)}/><span>{task.title}</span></button>)}</div>
 <footer className={css.sidebarFooter}><span className={css.member}>L</span><div><strong>{t('member')}</strong><small>{t('account')}</small></div><button aria-label={t('settings')} onClick={()=>go({page:'settings'})}><Icon name="settings" size={18}/></button></footer></aside>
}
function Empty({missing=false,go,t}:Pick<UIProps,'go'|'t'>&{missing?:boolean}){return <div className={css.empty}><Icon name="empty" size={42}/><h2>{t(missing?'missing':'empty')}</h2><Button variant="outline" onClick={()=>go({page:'overview'})}>{t('returnHome')}</Button></div>}
function TaskList({tasks,...props}:UIProps&{tasks:Task[]}){
 if(!tasks.length)return <Empty {...props}/>
 return <div className={css.taskList}>{tasks.map(task=><button key={task.id} onClick={()=>props.go({page:'task',id:task.id})} className={css.taskRow}><div className={css.taskIcon}><Icon name="tasks" size={19}/></div><div className={css.grow}><strong>{task.title}</strong><small>{task.id} · {props.t('attempt')} {task.attempt}</small></div><StatusTag status={task.status}/><Icon name="external" size={17}/></button>)}</div>
}
function Heading({page,t,subtitle}:{page:Word;subtitle?:Word;t:UIProps['t']}){return <div className={css.heading}><h1>{t(page)}</h1>{subtitle&&<p>{t(subtitle)}</p>}</div>}
function OverviewPage(props:UIProps){
 const {useData,actions,t,go}=props
 const data=useData(s=>s)
 const prepare=(prompt:Word,bot:string)=>{actions.bot(bot);actions.machine(preferredMachine(data,bot));actions.draft(t(prompt),'new');document.querySelector<HTMLTextAreaElement>('textarea')?.focus()}
 return <div className={css.homePage}>
  <button className={css.studioLink} onClick={()=>go({page:'team'})}><Icon name="team" size={24}/><span>{t('team')}<small>Aria · Nova · Atlas</small></span><Icon name="chevron" size={18}/></button>
  <div className={css.homeCenter}><div className={css.studioHeading}><h1><Icon name="mark" size={36}/><span>Team Harness <em>Studio</em></span></h1></div>
  <div className={css.heroGrid}>
   <button className={css.buildCard} onClick={()=>prepare('buildPrompt','developer')}><div className={css.heroCopy}><img alt="" width="24" height="24" src={'./visual/art/buildMark'+(data.theme==='dark'?'Dark':'Light')+'.svg'}/><div><strong>{t('build')}<Icon name="chevron" size={18}/></strong><small>{t('buildDesc')}</small></div></div><HomeArt kind="build" dark={data.theme==='dark'}/></button>
   <button className={css.createCard} onClick={()=>prepare('designPrompt','designer')}><div className={css.heroCopy}><img alt="" width="24" height="24" src="./visual/art/createMark.svg"/><div><strong>{t('create')}<Icon name="chevron" size={18}/></strong><small>{t('createDesc')}</small></div></div><HomeArt kind="create" dark={data.theme==='dark'}/></button>
   <button className={css.resourcesCard} onClick={()=>go({page:'machines'})}><HomeArt kind="folder" dark={data.theme==='dark'}/><div><strong>{t('agentConnections')}</strong><small>{t('runtimeSessions')} · DSH / Codex / Claude</small></div></button>
  </div></div><div className={css.homeInput}><Composer {...props}/><p className={css.composerHint}>{t('demo')} · {t('noBackend')}</p></div>
 </div>
}

function TasksPage(props:UIProps){
 const {useData,useRoute,useStore,actions,t,go}=props
 const data=useData(s=>s)
 const view=useStore(s=>s)
 return <div className={css.page}><Heading page="tasks" subtitle="tasksDesc" t={t}/><div className={css.metrics}>{([[data.tasks.length,'statTasks'],[data.tasks.filter(task=>['running','queued'].includes(task.status)).length,'active'],[data.artifacts.filter(a=>!a.approved).length,'completed'],[data.machines.filter(m=>m.connected).length,'machinesCount']] as const).map(([count,key])=><div key={key}><small>{t(key)}</small><strong>{count}</strong></div>)}</div><div className={css.searchRow}><input id="team-search" placeholder={t('search')} aria-label={t('search')} value={view.query} onChange={e=>actions.query(e.target.value)}/><Button variant="primary" onClick={()=>go({page:'overview'})}><Icon name="plus" size={16}/>{t('newTask')}</Button></div><TaskList {...props} tasks={data.tasks.filter(task=>task.title.toLowerCase().includes(view.query.toLowerCase()))}/></div>
}
export function TaskMain(props:UIProps&PropsRenderSlots<'team.conversation.extension'>){
 const data=props.useData(s=>s),route=props.useRoute(s=>s)
 const task=data.tasks.find(item=>item.id===route.id)
 return <div key={route.id} className={css.pageEnter} data-page="task" data-object-id={route.id}>{task?<ConversationPage {...props} task={task} data={data}/>:<Empty {...props} missing/>}</div>
}
function TeamPage(props:UIProps){
 const {useData,useRoute,useStore,actions,t,go}=props
 const data=useData(s=>s)
 return <div className={css.page}><Heading page="team" subtitle="teamDesc" t={t}/><div className={css.grid}>{data.bots.map(bot=><article className={css.card} key={bot.id}><div className={css.row}><span className={css.avatar} style={{background:bot.color}}>{bot.name[0]}</span><div className={css.grow}><h2>{bot.name}</h2><small>{bot.role}</small></div><StatusTag status={bot.enabled?'ready':'offline'}/></div><div className={css.field}><span>{t('provider')}</span><strong>{bot.provider}</strong></div><div className={css.tags}>{bot.capabilities.map(cap=><span key={cap}>{cap}</span>)}</div><div className={css.actions}><Button variant="outline" onClick={()=>go({page:'team',id:bot.id})}>{t('details')}</Button><Button variant="outline" onClick={()=>void props.bot(bot.id)}>{t(bot.enabled?'disable':'enable')}</Button><Button variant="primary" disabled={!bot.enabled} onClick={()=>{actions.bot(bot.id);actions.machine(preferredMachine(data,bot.id));go({page:'overview'})}}>{t('start')}<Icon name="forward" size={16}/></Button></div></article>)}</div></div>
}
function InfrastructurePage(props:UIProps){
 const {useData,useRoute,useStore,actions,t,go}=props
 const data=useData(s=>s)
 return <div className={css.page}><Heading page="infrastructure" subtitle="infraDesc" t={t}/><div className={css.grid}>{data.resources.map(resource=><article className={css.card} key={resource.id}><div className={css.row}><span className={css.resourceIcon}><Icon name="infrastructure" size={22}/></span><div className={css.grow}><h2>{resource.name}</h2><small>{resource.kind}</small></div><StatusTag status={resource.status}/></div><p className={css.muted}>{resource.region}</p><div className={css.field}><span>{t('usage')}</span><strong>{resource.load}%</strong></div><div className={css.meter}><span style={{width:resource.load+'%'}}/></div><Button variant="outline" disabled={resource.status==='preparing'} onClick={()=>void props.deploy(resource.id)}>{resource.status==='preparing'&&<span className="th-spinning"><Icon name="loader" size={14}/></span>}{t(resource.status==='preparing'?'preparing':'deploy')}</Button></article>)}</div></div>
}
function ArtifactsPage(props:UIProps){
 const {useData,useRoute,useStore,actions,t,go}=props
 const data=useData(s=>s)
 return <div className={css.page}><Heading page="artifacts" subtitle="artifactsDesc" t={t}/>{data.artifacts.length?<div className={css.grid}>{data.artifacts.map(artifact=><article className={css.card} key={artifact.id}><div className={css.artThumb} aria-label={artifact.title}><div {...{inert:''}}><ResultPreview artifact={artifact}/></div></div><h2>{artifact.title}</h2><div className={css.row}><span className={css.tag}>v{artifact.version}</span><StatusTag status={artifact.approved?'approved':'succeeded'}/></div><div className={css.actions}><Button variant="outline" data-preview-open={artifact.id} onClick={()=>actions.selected(artifact.id)}>{t('open')}</Button><Button variant="primary" onClick={()=>void props.share(artifact.id)}>{t('share')}</Button></div></article>)}</div>:<Empty {...props}/>}</div>
}
function DiscussionPage(props:UIProps){
 const {useData,useRoute,useStore,actions,t,go}=props
 const data=useData(s=>s)
 const view=useStore(s=>s)
 return <div className={css.page}><Heading page="activity" subtitle="discussionDesc" t={t}/><div className={css.discussion}>{data.messages.map(message=><article key={message.id}><span className={css.avatar}>{message.author[0]}</span><div><strong>{message.author}</strong><p>{message.content}</p></div></article>)}</div><div className={css.composer}><textarea aria-label={t('message')} placeholder={t('message')} value={view.message} onChange={e=>actions.message(e.target.value)}/><div className={css.composerFooter}><span className={css.muted}>{t('demo')}</span><Button variant="primary" aria-label={t('send')+' ↑'} disabled={!view.message.trim()} onClick={async()=>{if(await props.message(view.message))actions.message('')}}>{t('send')}<Icon name="arrow" size={16}/></Button></div></div></div>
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
  if(!share||share.revoked)return <Empty {...props} missing/>
  return <div className={css.page}><Heading page="shareTitle" subtitle="shareDesc" t={t}/><h2>{share.artifact.title}</h2><div className={css.sharedCanvas}><ResultPreview artifact={share.artifact}/></div><p className={css.muted}>{t('shareLimit')}</p><label>{t('copy')}<input className={css.shareInput} readOnly value={location.href} onFocus={e=>e.target.select()}/></label>{local&&<Button variant="outline" onClick={()=>void props.revoke(share.id)}>{t('revoke')}</Button>}</div>
}
const pageComponents={inbox:Inbox,overview:OverviewPage,tasks:TasksPage,task:Empty,team:TeamPage,machines:Connections,infrastructure:InfrastructurePage,artifacts:ArtifactsPage,activity:DiscussionPage,settings:SettingsPage,share:SharePage}
export function Main(props:UIProps){
 const route=props.useRoute(s=>s)
 const PageComponent=route.id&&route.page==='team'?BotDetail:route.id&&route.page==='machines'?MachineDetail:pageComponents[route.page]
 return <div key={route.page+':'+(route.id??'')} className={css.pageEnter} data-page={route.page} data-object-id={route.id}><PageComponent {...props}/></div>
}
