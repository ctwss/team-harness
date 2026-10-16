import {useState} from 'react'
import {Button,Modal} from '@deepseek-ai/dsh-client-ui-primitives'
import type {UIProps} from '../framework/ui-face'
import {connectorEntries,filterConnectorEntries,type ConnectorEntry,type ConnectorKind} from '../../../../packages/demo/connectors'
import {text as t} from '../../../../packages/demo/i18n'
import {Icon} from './Icon'
import css from './Connectors.module.css'

function ConnectorMark({item}:{item:ConnectorEntry}){
 return <span aria-hidden="true" className={css.symbol} data-service={item.definition.id}>{item.definition.mark}</span>
}
export function ConnectorDirectory(props:UIProps){
 const data=props.useData(s=>s),route=props.useRoute(s=>s)
 const [query,setQuery]=useState(''),[added,setAdded]=useState(false),[adding,setAdding]=useState(false)
 const entries=connectorEntries(data.appConnections),selected=entries.find(item=>item.id===route.id)
 const filtered=filterConnectorEntries(entries,query,added)
 const goBack=()=>props.go({page:'customize',section:'connectors'})
 return <section className={css.directory}>
  {selected?<ConnectorDetail selected={selected} props={props} goBack={goBack}/>:<ConnectorCatalog entries={entries} connectionsCount={data.appConnections.length} filtered={filtered} query={query} setQuery={setQuery} added={added} setAdded={setAdded} onAdd={()=>setAdding(true)} props={props}/>}
  <footer className={css.disclosure}><Icon name="info" size={15}/><span>{t('connectorDemo')}</span></footer>
  <Modal open={adding} onClose={()=>setAdding(false)} title={t('connectorCustom')} headless backdropBlur={false} className={css.addDialog}><header><h2>{t('connectorCustom')}</h2><Button aria-label={t('close')} onClick={()=>setAdding(false)}><Icon name="close" size={18}/></Button></header><p>{t('connectorCustomHint')}</p><CustomConnectorForm onAdd={async input=>{const id=await props.addAppConnection(input);if(id){setAdding(false);props.go({page:'customize',section:'connectors',id})}}}/></Modal>
 </section>
}

function ConnectorDetail({selected,props,goBack}:{selected:ConnectorEntry;props:UIProps;goBack:()=>void}){
 return <>
   <Button className={css.back} onClick={goBack}><Icon name="back" size={15}/>{t('back')}</Button>
   <header className={css.detailHeading}><ConnectorMark item={selected}/><div><h1>{selected.name}</h1><p>{selected.description}</p></div><span className={css.status} data-connected={!!selected.connection}>{selected.connection&&<Icon name="check" size={13}/>} {t(selected.connection?'connectorConnected':'connectorNotAdded')}</span></header>
   <div className={css.detailLayout}><section className={css.detail}><h2>{t('connectorCapabilities')}</h2><p>{t('connectorAccessHint')}</p><ul className={css.capabilities}>{selected.capabilities.map(cap=><li key={cap}><Icon name="check" size={16}/>{cap}</li>)}</ul><h2>{t('connectorUsage')}</h2><p>{t('connectorUsageHint')}</p></section>
   <aside className={css.connection}><h2>{t('connectorConfiguration')}</h2><dl><dt>{t('connectorKind')}</dt><dd>{selected.definition.id==='mcp'?'MCP':selected.definition.id==='api'?'API':t('connectorApps')}</dd>{selected.connection&&<><dt>{t('connectorExampleAccount')}</dt><dd>{selected.connection.name}</dd>{selected.connection.endpoint&&<><dt>{t('connectorEndpoint')}</dt><dd>{selected.connection.endpoint}</dd></>}</>}</dl><Button variant={selected.connection?'outline':'primary'} onClick={async()=>{if(selected.connection){if(await props.removeAppConnection(selected.connection.id))goBack()}else await props.addAppConnection({definitionId:selected.definition.id})}}>{t(selected.connection?'connectorDisconnect':'connectorConnect')}</Button></aside></div></>
}
function ConnectorCatalog({entries,connectionsCount,filtered,query,setQuery,added,setAdded,onAdd,props}:{entries:ConnectorEntry[];connectionsCount:number;filtered:ConnectorEntry[];query:string;setQuery:(value:string)=>void;added:boolean;setAdded:(value:boolean)=>void;onAdd:()=>void;props:UIProps}){
 return <>
   <header className={css.heading}><div><h1>{t('connectors')}</h1><p>{t('connectorBrowseHint')}</p></div><Button variant="primary" aria-haspopup="dialog" onClick={onAdd}><Icon name="plus" size={16}/>{t('connectorAdd')}</Button></header>
   <div className={css.filters}><div role="group" aria-label={t('connectors')}>{[false,true].map(value=><button type="button" key={String(value)} aria-label={t(value?'connectorAdded':'connectorAll')} aria-pressed={added===value} onClick={()=>setAdded(value)}>{t(value?'connectorAdded':'connectorAll')}<span>{value?connectionsCount:entries.length}</span></button>)}</div><label className={css.search}><Icon name="search" size={16}/><input type="search" aria-label={t('connectorSearchLabel')} placeholder={t('connectorSearchLabel')} value={query} onChange={event=>setQuery(event.target.value)}/></label></div>
   <div className={css.list}>{filtered.map(item=><article className={css.card} key={item.id}>
    <div className={css.cardTop}><ConnectorMark item={item}/><span className={css.status} data-connected={!!item.connection}>{t(item.connection?'connectorConnected':'connectorNotAdded')}</span></div>
    <button className={css.open} onClick={()=>props.go({page:'customize',section:'connectors',id:item.id})}><strong>{item.name}</strong><span>{item.description}</span></button>
    <div className={css.cardBottom}><span className={css.category}>{t(item.definition.id==='mcp'||item.definition.id==='api'?'connectorCustom':'connectorApps')}</span><Button variant="outline" aria-label={t(item.connection?'connectorManage':'connectorConnect')+' '+item.name} onClick={()=>item.connection?props.go({page:'customize',section:'connectors',id:item.id}):void props.addAppConnection({definitionId:item.definition.id})}>{item.connection?<Icon name="settings" size={15}/>:<Icon name="plus" size={15}/>} {t(item.connection?'details':'connect')}</Button></div>
   </article>)}</div>
   {!filtered.length&&<div className={css.empty}><Icon name={query?'search':'cable'} size={28}/><h2>{t(added&&!connectionsCount?'connectorEmpty':'connectorNoResults')}</h2><p>{t('connectorUsageHint')}</p></div>}
   <button type="button" className={css.customEntry} onClick={onAdd}><span className={css.customIcon}><Icon name="cable" size={23}/></span><span><strong>{t('connectorCustom')}</strong><small>{t('connectorCustomHint')}</small></span><Icon name="plus" size={18}/></button></>
}
function CustomConnectorForm({onAdd}:{onAdd:(input:{definitionId:ConnectorKind;name:string;endpoint:string})=>Promise<void>}){
 const [kind,setKind]=useState<'mcp'|'api'>('mcp'),[name,setName]=useState(''),[endpoint,setEndpoint]=useState(''),[pending,setPending]=useState(false)
 return <form className={css.form} onSubmit={async event=>{event.preventDefault();if(pending)return;setPending(true);try{await onAdd({definitionId:kind,name,endpoint})}finally{setPending(false)}}}>
 <label>{t('connectorKind')}<select value={kind} onChange={event=>setKind(event.target.value==='api'?'api':'mcp')}><option value="mcp">MCP</option><option value="api">API</option></select></label>
 <label>{t('connectorName')}<input value={name} maxLength={60} onChange={event=>setName(event.target.value)} required/></label><label>{t('connectorEndpoint')}<input type="url" value={endpoint} placeholder="https://tools.example/mcp" maxLength={500} onChange={event=>setEndpoint(event.target.value)} required/></label><p>{t('connectorEndpointHint')}</p><Button type="submit" variant="primary" disabled={pending||!name.trim()||!endpoint.trim()}>{t('connectorConnect')}</Button>
 </form>
}
