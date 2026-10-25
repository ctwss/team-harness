import {useEffect,useLayoutEffect,useRef,useState} from 'react'
import {Button} from '@deepseek-ai/dsh-client-ui-primitives'
import {botConfiguration,environmentStatus,type BotConfiguration,type CapabilitySession} from '../../../../packages/demo/capabilities'
import {conversationKey} from '../../../../packages/demo/conversation/queries'
import {appendComposerPrompt} from '../../../../packages/demo/browser/composers'
import {isCustomizePage} from '../../../../packages/demo/workspace-navigation'
import {text as t} from '../../../../packages/demo/i18n'
import {composerFor,type UIProps} from '../framework/ui-face'
import {ConnectorDirectory} from './ConnectorDirectory'
import {Connections} from './Connections'
import {MachineDetail} from './Experience'
import {executionBlock} from '../../../../packages/demo/model'
import {Select} from './Select'
import {resolveSettingsView,capabilitySettingsKey} from '../../../../packages/demo/settings'
import {animateSettingsPage} from '../../../../packages/demo/browser/settings-navigation'
import {Icon} from './Icon'
import css from './Capabilities.module.css'

export function Capabilities(props:UIProps&{session:CapabilitySession}){
 const data=props.useData(s=>s),view=props.useStore(s=>s),route=props.useRoute(s=>s)
 const section=view.capabilitySection,id=view.capabilityId
 const root=useRef<HTMLDivElement>(null),positions=useRef(props.session.positions),previous=useRef(''),previousId=useRef('')
 const [memberQuery,setMemberQuery]=useState(()=>props.session.memberQuery),[usageFailure,setUsageFailure]=useState<{id:string;message:string}>()
 const usageError=section==='connectors'&&usageFailure?.id===id?usageFailure.message:''
 const navigate=(nextSection:typeof view.capabilitySection,nextId='')=>{const viewport=root.current?.closest<HTMLElement>('[data-capability-scroll]');if(viewport)positions.current[section+':'+id]=viewport.scrollTop;setUsageFailure(undefined);props.actions.capabilities(nextSection,nextId)}
 const within={...props,go:(next:Parameters<UIProps['go']>[0])=>{
  if(isCustomizePage(next.page)){navigate(next.page==='team'?'bots':'environments',next.id);return}
  props.actions.settings(false);props.go(next)
 }}
 useEffect(()=>{try{localStorage.setItem('team-harness.capability-section',section)}catch{/* Optional UI preference. */}},[section])
 useLayoutEffect(()=>{
  const viewport=root.current?.closest<HTMLElement>('[data-capability-scroll]'),key=section+':'+id
  if(!viewport)return
  const old=previous.current,oldId=previousId.current
  const oldSection=old.split(':')[0] as typeof section
  const cancelAnimation=animateSettingsPage(root.current!,old?resolveSettingsView(capabilitySettingsKey(oldSection),oldId):undefined,resolveSettingsView(capabilitySettingsKey(section),id))
  viewport.scrollTop=positions.current[key]??0;previous.current=key;previousId.current=id
  if(old&&old!==key){const target=id?root.current?.querySelector<HTMLElement>('[data-capability-detail] h2'):root.current?.querySelector<HTMLElement>('[data-capability-object="'+CSS.escape(oldId)+'"]')??viewport.closest('[data-settings-dialog]')?.querySelector<HTMLElement>('nav [aria-current=page]');target?.focus({preventScroll:true})}
  const remember=()=>{positions.current[key]=viewport.scrollTop}
  viewport.addEventListener('scroll',remember,{passive:true})
  return ()=>{viewport.removeEventListener('scroll',remember);cancelAnimation()}
 },[section,id])
 useLayoutEffect(()=>{if(usageError)root.current?.querySelector<HTMLElement>('[data-capability-use-error]')?.focus()},[usageError])
 const handleUseConnector=(connectionId:string,example?:string)=>{
  const key=conversationKey(data,route.page==='task'?route.id:undefined),composer=composerFor(view.composers,key)
  let nextDraft=composer.draft
  try{if(example)nextDraft=appendComposerPrompt(composer.draft,example)}catch(error){setUsageFailure({id,message:error instanceof Error?error.message:String(error)});return}
  props.actions.connectors([...new Set([...(composer.connectorIds??[]),connectionId])],key)
  if(example)props.actions.draft(nextDraft,key)
  props.actions.settings(false)
  if(route.page!=='overview'&&route.page!=='task')props.go({page:'overview'})
  props.notify(t('capabilityReadyToUse'))
  requestAnimationFrame(()=>document.querySelector<HTMLElement>('[data-testid=task-composer-editor] [data-primary-editor=true]')?.focus({preventScroll:true}))
 }
 return <div ref={root} className={css.manager} data-capabilities>
  {usageError&&<p className={css.error} role="alert" tabIndex={-1} data-capability-use-error>{usageError}</p>}
  <div hidden={section!=='connectors'}><ConnectorDirectory {...props} session={props.session} selectedId={section==='connectors'?id:''} onSelect={id=>navigate('connectors',id)} onUse={handleUseConnector}/></div>
  {section==='bots'&&<div className={css.section}>
   {id?data.bots.some(bot=>bot.id===id)?<MemberEditor key={id} {...props} session={props.session} id={id} onBack={()=>navigate('bots')}/>:<p className={css.empty}>{t('missing')}<Button onClick={()=>navigate('bots')}>{t('capabilityBack')}</Button></p>:<>
    <p className={css.hint}>{t('capabilityMembersHint')}</p>
    <label className={css.search}><Icon name="search" size={16}/><input aria-label={t('capabilitySearchMembers')} placeholder={t('capabilitySearchMembers')} value={memberQuery} onChange={event=>{setMemberQuery(event.target.value);props.session.memberQuery=event.target.value}}/></label>
    <div className={css.list}>{data.bots.filter(bot=>[bot.name,bot.role,bot.responsibility].join(' ').toLowerCase().includes(memberQuery.trim().toLowerCase())).map(bot=><button type="button" key={bot.id} className={css.objectRow} data-capability-object={bot.id} onClick={()=>navigate('bots',bot.id)}><span className={css.avatar} style={{background:bot.color}}>{bot.name[0]}</span><span className={css.copy}><strong>{bot.name}<small>{bot.role}</small></strong><span>{bot.responsibility}</span><small>{bot.provider} · {data.machines.find(machine=>machine.id===bot.defaultMachineId)?.name}</small></span><span className={css.status} data-ready={bot.enabled}>{t(bot.enabled?'capabilityMemberEnabled':'capabilityMemberDisabled')}</span><Icon name="chevron" size={16}/></button>)}</div>
    {data.bots.every(bot=>![bot.name,bot.role,bot.responsibility].join(' ').toLowerCase().includes(memberQuery.trim().toLowerCase()))&&<p className={css.empty}>{t('capabilityMemberEmpty')}</p>}
   </>}
  </div>}
  {section==='environments'&&<div className={css.section}>{id==='resources'?<Resources {...props} onBack={()=>navigate('environments')}/>:id?<MachineDetail {...within} machineId={id} onBack={()=>navigate('environments')}/>:<><Connections {...within}/><Button variant="outline" className={css.resourceLink} onClick={()=>navigate('environments','resources')}><Icon name="infrastructure" size={16}/>{t('workspaceResources')}</Button></>}</div>}
  <p className={css.disclosure}><Icon name="info" size={14}/>{t('capabilityDemoHint')}</p>
 </div>
}
function MemberEditor(props:UIProps&{id:string;onBack:()=>void;session:CapabilitySession}){
 const data=props.useData(s=>s),bot=data.bots.find(item=>item.id===props.id)!
 const [draft,setDraft]=useState<BotConfiguration>(()=>props.session.memberDrafts[bot.id]??botConfiguration(bot)),[pending,setPending]=useState(false),[error,setError]=useState('')
 const updateDraft=(value:BotConfiguration)=>{props.session.memberDrafts[bot.id]=value;setDraft(value)}
 const dirty=JSON.stringify(draft)!==JSON.stringify(botConfiguration(bot))
 const collaborators=new Set(bot.collaborators)
 const choices=data.machines.filter(machine=>data.runtimes.some(runtime=>runtime.machineId===machine.id&&runtime.provider===bot.provider))
 return <section className={css.editor} data-capability-detail>
  <Button className={css.back} onClick={props.onBack}><Icon name="back" size={15}/>{t('capabilityBack')}</Button>
  <header className={css.profile}><span className={css.avatar} style={{background:bot.color}}>{bot.name[0]}</span><div><h2 tabIndex={-1}>{bot.name}</h2><p>{t('capabilityEditMember')}</p></div><Button variant="outline" disabled={pending} onClick={()=>void props.bot(bot.id)}>{t(bot.enabled?'disable':'enable')}</Button></header>
  <form onSubmit={async event=>{event.preventDefault();setError('');setPending(true);try{if(await props.configureBot(bot.id,draft)){updateDraft({...draft,role:draft.role.trim(),responsibility:draft.responsibility.trim()})}else setError(t('capabilityMemberInvalid'))}finally{setPending(false)}}}>
   <label>{t('capabilityRole')}<input value={draft.role} maxLength={60} required onChange={event=>updateDraft({...draft,role:event.target.value})}/></label>
   <label>{t('capabilityResponsibility')}<textarea value={draft.responsibility} maxLength={1000} required rows={5} onChange={event=>updateDraft({...draft,responsibility:event.target.value})}/><small>{draft.responsibility.length} / 1000</small></label>
   <details className={css.advanced}><summary>{t('capabilityAdvanced')}</summary><div className={css.metadata}><span>{t('capabilityAgent')}</span><strong>{bot.provider}</strong></div><label>{t('capabilityDefaultEnvironment')}<Select label={t('capabilityDefaultEnvironment')} value={draft.defaultMachineId} onChange={value=>updateDraft({...draft,defaultMachineId:value})} options={choices.map(machine=>({id:machine.id,label:machine.name+' · '+t(environmentStatus(data,machine.id))}))}/></label><p>{t('capabilityMemberTools')}</p><div className={css.tags}>{bot.capabilities.map(cap=><span key={cap}>{cap}</span>)}</div><p>{t('memoryTitle')}</p><div className={css.memberNote}>{bot.memory}</div><p>{t('collaborators')}</p><div className={css.tags}>{data.bots.filter(peer=>collaborators.has(peer.id)).map(peer=><Button key={peer.id} onClick={()=>props.actions.capabilities('bots',peer.id)}>{peer.name} {peer.role}</Button>)}</div><p>{t('relatedTasks')}</p>{data.tasks.filter(task=>task.botId===bot.id).slice(0,5).map(task=><Button className={css.activityLink} key={task.id} onClick={()=>{props.actions.settings(false);props.go({page:'task',id:task.id})}}>{task.title}<Icon name="chevron" size={14}/></Button>)}<Button variant="outline" disabled={!!executionBlock(data,bot.id,bot.defaultMachineId)} onClick={()=>{props.actions.bot(bot.id);props.actions.machine(bot.defaultMachineId);props.actions.settings(false);props.go({page:'overview'})}}>{t('start')}</Button></details>
   {error&&<p className={css.error} role="alert">{error}</p>}
   <footer className={css.saveBar}><span role="status">{t(dirty?'capabilityPendingChanges':'capabilitySavedHint')}</span><Button variant="outline" disabled={pending||!dirty} onClick={()=>{updateDraft(botConfiguration(bot));setError('')}}>{t('capabilityCancelEdit')}</Button><Button variant="primary" type="submit" disabled={pending||!dirty||!draft.role.trim()||!draft.responsibility.trim()}>{t(pending?'capabilitySaving':'capabilityMemberSave')}</Button></footer>
  </form>
 </section>
}

function Resources(props:UIProps&{onBack:()=>void}){
 const data=props.useData(s=>s)
 return <section data-capability-detail><Button className={css.back} onClick={props.onBack}><Icon name="back" size={15}/>{t('capabilityBack')}</Button><h2 tabIndex={-1}>{t('workspaceResources')}</h2><p className={css.hint}>{t('workspaceResourcesHint')}</p><div className={css.list}>{data.resources.map(resource=><article key={resource.id} className={css.objectRow}><Icon name="infrastructure" size={22}/><div className={css.copy}><strong>{resource.name}</strong><span>{resource.kind} · {resource.region}</span><small>{t('usage')} · {resource.load}%</small><progress max={100} value={resource.load} aria-label={t('usage')}/></div><span className={css.status}>{t(resource.status)}</span><Button variant="outline" disabled={resource.status==='preparing'} onClick={()=>void props.deploy(resource.id)}>{t(resource.status==='preparing'?'preparing':'deploy')}</Button></article>)}</div></section>
}
