import {useState} from 'react'
import {Button,Menu} from '@deepseek-ai/dsh-client-ui-primitives'
import type {Snapshot} from '../../../../../packages/demo/model'
import {executionBlock} from '../../../../../packages/demo/model'
import {text as t} from '../../../../../packages/demo/i18n'
import {Icon} from '../../ui/Icon'
import {enabledConnections,type AppConnection} from '../../../../../packages/demo/connectors'
import css from './Composer.module.css'
export function ComposerConnections({connections,selected,onChange,onManage}:{connections:AppConnection[];selected:string[];onChange:(ids:string[])=>void;onManage:()=>void}){
 const [open,setOpen]=useState(false),[query,setQuery]=useState('')
 const active=enabledConnections(connections,selected),ids=active.map(item=>item.id),selectedIds=new Set(ids)
 const visible=connections.filter(item=>item.name.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()))
 return <Menu open={open} onClose={()=>setOpen(false)} portal side="top" align="start" autoFocus className={css.menuAnchor} listClassName={css.composerAddMenu}
  anchor={<Button className={css.footerRoundButton} aria-label={t('connectorChoose')} title={t('connectorChoose')} aria-haspopup="menu" aria-expanded={open} onClick={()=>{setQuery('');setOpen(value=>!value)}}><Icon name="cable" size={16}/>{active.length>0&&<span className={css.toolBadge}>{active.length}</span>}</Button>}>
  {connections.length>8&&<input className={css.toolSearch} type="search" aria-label={t('connectorSearchLabel')} placeholder={t('connectorSearchLabel')} value={query} onChange={event=>setQuery(event.target.value)}/>}
  <div className={css.toolOptions}>
   {visible.map(connection=><button key={connection.id} type="button" role="menuitemcheckbox" aria-checked={selectedIds.has(connection.id)} className={css.menuRow} onClick={()=>onChange(selectedIds.has(connection.id)?ids.filter(id=>id!==connection.id):[...ids,connection.id])}><span className={css.connectorMark}>{connection.name.slice(0,1).toUpperCase()}</span><span className={css.menuRowLabel}>{connection.name}{connection.status==='error'&&<small className={css.connectionError}>{t('connectorError')}</small>}</span>{selectedIds.has(connection.id)&&<Icon name="check" size={15}/>}</button>)}
   {!visible.length&&<p className={css.menuEmpty}>{t(connections.length?'connectorSearchEmpty':'connectorEmpty')}</p>}
  </div>
  <hr className={css.menuDivider}/>
  <button type="button" role="menuitem" className={css.menuRow} onClick={()=>{setOpen(false);requestAnimationFrame(onManage)}}><span className={css.menuRowIcon}><Icon name="plus" size={16}/></span><span className={css.menuRowLabel}>{t('connectorManage')}</span></button>
 </Menu>
}

export function ComposerEnvironment({data,botId,machineId,locked,onChange,onManage}:{data:Snapshot;botId:string;machineId:string;locked:boolean;onChange:(id:string)=>void;onManage:()=>void}){
 const [open,setOpen]=useState(false)
 const machine=data.machines.find(item=>item.id===machineId)
 return <Menu open={open} onClose={()=>setOpen(false)} portal side="top" align="start" autoFocus className={css.menuAnchor} listClassName={css.composerAddMenu}
  anchor={<Button className={css.environmentChip} aria-label={t('machine')} title={machine?.name??t('machine')} aria-haspopup="menu" aria-expanded={open} onClick={()=>setOpen(value=>!value)}><Icon name={machine?.link==='local'?'machines':'cloud'} size={16}/><span>{machine?.name??t('machine')}</span></Button>}>
  <div className={css.toolOptions}>{data.machines.map(item=><button key={item.id} type="button" role="menuitemradio" aria-checked={item.id===machineId} disabled={item.id!==machineId&&(locked||!!executionBlock(data,botId,item.id))} className={css.menuRow} onClick={()=>{onChange(item.id);setOpen(false)}}><span className={css.menuRowIcon}><Icon name={item.link==='local'?'machines':'cloud'} size={16}/></span><span className={css.menuRowLabel}>{item.name}</span>{item.id===machineId&&<Icon name="check" size={15}/>}</button>)}</div>
  {locked&&<p className={css.menuFoot}>{t('conversationEnvironmentLocked')}</p>}
  <hr className={css.menuDivider}/>
  <button type="button" role="menuitem" className={css.menuRow} onClick={()=>{setOpen(false);requestAnimationFrame(onManage)}}><span className={css.menuRowIcon}><Icon name="settings" size={16}/></span><span className={css.menuRowLabel}>{t('manageEnvironments')}</span></button>
 </Menu>
}
