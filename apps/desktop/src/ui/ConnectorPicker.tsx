import {useState} from 'react'
import {Button,Modal} from '@deepseek-ai/dsh-client-ui-primitives'
import {type AppConnection,enabledConnections} from '../../../../packages/demo/connectors'
import {text as t} from '../../../../packages/demo/i18n'
import {Icon} from './Icon'
import css from './Connectors.module.css'
export function ConnectorPicker({connections,selected,onChange,onManage}:{connections:AppConnection[];selected:string[];onChange:(ids:string[])=>void;onManage:()=>void}){
 const [open,setOpen]=useState(false),[query,setQuery]=useState('')
 const active=enabledConnections(connections,selected).map(item=>item.id),activeSet=new Set(active)
 return <><Button aria-label={t('connectorSelection')} title={t('connectorSelection')} aria-haspopup="dialog" aria-expanded={open} onClick={()=>{setQuery('');setOpen(true)}}><Icon name="cable" size={16}/>{active.length>0&&<span className={css.selection}>{active.length}</span>}</Button>
 <Modal open={open} onClose={()=>setOpen(false)} title={t('connectorSelection')} headless backdropBlur={false} className={css.picker}>
 <header><h2>{t('connectorSelection')}</h2><Button aria-label={t('close')} onClick={()=>setOpen(false)}><Icon name="close" size={18}/></Button></header><p>{t('connectorSelectionHint')}</p>
 <input type="search" aria-label={t('connectorSearchLabel')} placeholder={t('connectorSearchLabel')} value={query} onChange={event=>setQuery(event.target.value)}/>
 <div className={css.pickerList}>{connections.filter(c=>c.name.toLocaleLowerCase().includes(query.toLocaleLowerCase())).map(c=><label key={c.id}><input type="checkbox" checked={activeSet.has(c.id)} onChange={()=>onChange(activeSet.has(c.id)?active.filter(id=>id!==c.id):[...active,c.id])}/><span>{c.name}</span><small>{t('connectorConnected')}</small></label>)}</div>
 {!connections.length&&<p>{t('connectorEmpty')}</p>}<Button variant="outline" onClick={()=>{setOpen(false);onManage()}}><Icon name="plus" size={14}/>{t('connectorManage')}</Button>
 </Modal></>
}
