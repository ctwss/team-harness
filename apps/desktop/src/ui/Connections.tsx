import {environmentStatus} from '../../../../packages/demo/capabilities'
import { useState } from 'react'
import { Button } from '@deepseek-ai/dsh-client-ui-primitives'
import type { UIProps } from '../framework/ui-face'
import { engines, executionBlock, type Engine } from '../../../../packages/demo/model'
import { text } from '../../../../packages/demo/i18n'
import { Select } from './Select'
import { Icon } from './Icon'
import css from './Experience.module.css'
import cap from './Capabilities.module.css'

export function RuntimeList(props:UIProps&{machineId:string}) {
 const data=props.useData(s=>s)
 const machine=data.machines.find(m=>m.id===props.machineId)
 if(!machine)return null
 return <div className={css.runtimeList}>{data.runtimes.filter(r=>r.machineId===machine.id).map(runtime=>{
  const bot=data.bots.find(b=>b.enabled&&b.provider===runtime.provider)
  const blocked=bot?executionBlock(data,bot.id,machine.id):'noCompatibleBot'
  const sessions=data.tasks.filter(task=>task.runtimeId===runtime.id&&['queued','running'].includes(task.status)).length
  return <article key={runtime.id} data-runtime={runtime.id} className={css.runtimeRow}>
   <span className={css.symbol}><Icon name="build" size={20}/></span>
   <div className={css.runtimeInfo}><strong>{runtime.provider}</strong><small>{runtime.version} · {sessions} {text('active')}</small><span>{text(!machine.connected?'offline':runtime.state==='ready'?'runtimeReady':runtime.state==='login-required'?'runtimeLoginState':'runtimeMissingState')}</span>{blocked&&<small>{text(blocked)}</small>}</div>
   {runtime.state!=='ready'?<Button variant="outline" disabled={!machine.connected} onClick={()=>void props.prepareRuntime(runtime.id)}>{text(runtime.state==='login-required'?'capabilityLoginRuntime':'capabilityInstallRuntime')}</Button>:<Button variant="outline" disabled={!!blocked} onClick={()=>{if(bot){props.actions.bot(bot.id);props.actions.machine(machine.id);props.go({page:'overview'})}}}>{text('runtimeLaunch')}<Icon name="forward" size={14}/></Button>}
  </article>
 })}</div>
}

export function Connections(props:UIProps) {
 const data=props.useData(s=>s)
 const [adding,setAdding]=useState(false),[name,setName]=useState(''),[host,setHost]=useState(''),[path,setPath]=useState('/workspaces/starlight'),[provider,setProvider]=useState<Engine>('Codex'),[pending,setPending]=useState(false),[error,setError]=useState('')
 return <div className={cap.environments}><div className={css.connectionHeading}><Button variant="primary" aria-expanded={adding} onClick={()=>setAdding(v=>!v)}><Icon name="plus" size={15}/>{text('capabilityAddEnvironment')}</Button></div><p className={css.muted}>{text('capabilityEnvironmentsHint')}</p>
 {adding&&<form className={css.card} onSubmit={async event=>{event.preventDefault();if(pending)return;setPending(true);setError('');try{const id=await props.addConnection({name,host,path,provider});if(id){setAdding(false);props.go({page:'machines',id})}else setError(text('connectionInvalid'))}finally{setPending(false)}}}><h2>{text('capabilityAddEnvironment')}</h2><p className={css.muted}>{text('connectionHelp')}</p><div className={css.connectionForm}>
  <label>{text('connectionName')}<input aria-label={text('connectionName')} required maxLength={60} value={name} onChange={event=>setName(event.target.value)} placeholder={text('connectionNameExample')}/></label>
  <label>{text('connectionHost')}<input aria-label={text('connectionHost')} required maxLength={120} value={host} onChange={event=>setHost(event.target.value)} placeholder="dev.example"/></label>
  <label>{text('connectionPath')}<input aria-label={text('connectionPath')} required maxLength={300} value={path} onChange={event=>setPath(event.target.value)}/></label>
  <label>{text('connectionEngine')}<Select label={text('connectionEngine')} value={provider} onChange={id=>{const engine=engines.find(e=>e===id);if(engine)setProvider(engine)}} options={engines.map(id=>({id,label:id}))}/></label>
 </div>{error&&<p role="alert">{error}</p>}<div className={css.actions}><Button variant="outline" onClick={()=>setAdding(false)}>{text('cancel')}</Button><Button type="submit" variant="primary" disabled={pending||!name.trim()||!host.trim()||!path.trim()}>{text(pending?'capabilityConnecting':'connect')}</Button></div></form>}
 <div className={cap.list}>{data.machines.map(machine=><article className={cap.objectRow} key={machine.id}><span className={css.symbol}><Icon name="machines"/></span><div className={cap.copy}><strong>{machine.name}</strong><span>{text(machine.link==='local'?'localLink':'remoteLink')} · {data.runtimes.filter(runtime=>runtime.machineId===machine.id).map(runtime=>runtime.provider).join(' / ')}</span></div><span className={cap.status} data-ready={environmentStatus(data,machine.id)==='runtimeReady'}>{text(environmentStatus(data,machine.id))}</span><div className={css.actions}><Button variant="outline" data-capability-object={machine.id} onClick={()=>props.go({page:'machines',id:machine.id})}>{text('capabilityManageEnvironment')}<Icon name="forward" size={14}/></Button><Select icon="more" iconOnly label={text('moreActions')+' · '+machine.name} value="" options={[{id:'connection',label:text(machine.connected?'disconnect':'connectorRetry')}]} onChange={()=>void props.machine(machine.id)}/></div></article>)}</div></div>
}
