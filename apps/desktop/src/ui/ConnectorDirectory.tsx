import {useState} from 'react'
import {Button,Modal} from '@deepseek-ai/dsh-client-ui-primitives'
import type {UIProps} from '../framework/ui-face'
import {connectorEntries,filterConnectorEntries,isCustomConnector,type ConnectorEntry,type ConnectorKind} from '../../../../packages/demo/connectors'
import {text as t} from '../../../../packages/demo/i18n'
import {Icon} from './Icon'
import css from './Connectors.module.css'

const connectorStatus=(connection:ConnectorEntry['connection'])=>connection?.status==='error'?'connectorError':connection?'connectorConnected':'connectorNotAdded'
function ConnectorMark({item}:{item:ConnectorEntry}){
 return <span aria-hidden="true" className={css.symbol} data-service={item.definition.id}>{item.definition.mark}</span>
}
export function ConnectorDirectory(props:UIProps){
 const data=props.useData(s=>s),route=props.useRoute(s=>s)
 const [query,setQuery]=useState(''),[filter,setFilter]=useState<ConnectorFilter>('all'),[adding,setAdding]=useState(false)
 const entries=connectorEntries(data.appConnections),selected=entries.find(item=>item.id===route.id)
 const filtered=filterConnectorEntries(entries,query,filter==='added').filter(item=>filter==='apps'?!isCustomConnector(item.definition.id):filter==='custom'?isCustomConnector(item.definition.id):true)
 const goBack=()=>props.go({page:'customize',section:'connectors'})
 return <section className={css.directory}>
  {selected?<ConnectorDetail selected={selected} props={props} goBack={goBack}/>:<ConnectorCatalog entries={entries} connectionsCount={data.appConnections.length} filtered={filtered} query={query} setQuery={setQuery} filter={filter} setFilter={setFilter} onAdd={()=>setAdding(true)} props={props}/>}
  <footer className={css.disclosure}><Icon name="info" size={15}/><span>{t('connectorDemo')}</span></footer>
  <Modal open={adding} onClose={()=>setAdding(false)} title={t('connectorCustom')} headless backdropBlur={false} className={css.addDialog}><header><h2>{t('connectorCustom')}</h2><Button aria-label={t('close')} onClick={()=>setAdding(false)}><Icon name="close" size={18}/></Button></header><p>{t('connectorCustomHint')}</p><CustomConnectorForm onAdd={async input=>{const id=await props.addAppConnection(input);if(id){setAdding(false);props.go({page:'customize',section:'connectors',id})}}}/></Modal>
 </section>
}

function ConnectorDetail({selected,props,goBack}:{selected:ConnectorEntry;props:UIProps;goBack:()=>void}){
 return <>
   <Button className={css.back} onClick={goBack}><Icon name="back" size={15}/>{t('back')}</Button>
   <header className={css.detailHeading}><ConnectorMark item={selected}/><div><h1>{selected.name}</h1><p>{selected.description}</p></div><span className={css.status} data-connected={!!selected.connection&&selected.connection.status!=='error'} data-error={selected.connection?.status==='error'||undefined}>{selected.connection&&<Icon name={selected.connection.status==='error'?'info':'check'} size={13}/>} {t(connectorStatus(selected.connection))}</span></header>
   <div className={css.detailLayout}><section className={css.detail}><h2>{t('connectorCapabilities')}</h2><p>{t('connectorAccessHint')}</p><ul className={css.capabilities}>{selected.capabilities.map(cap=><li key={cap}><Icon name="check" size={16}/>{cap}</li>)}</ul><h2>{t('connectorUsage')}</h2><p>{t('connectorUsageHint')}</p></section>
   <aside className={css.connection}><h2>{t('connectorConfiguration')}</h2><dl><dt>{t('connectorKind')}</dt><dd>{selected.definition.id==='mcp'?'MCP':selected.definition.id==='api'?'API':t('connectorApps')}</dd>{selected.connection&&<><dt>{t('connectorExampleAccount')}</dt><dd>{selected.connection.name}</dd>{selected.connection.endpoint&&<><dt>{t('connectorEndpoint')}</dt><dd>{selected.connection.endpoint}</dd></>}</>}</dl>{selected.connection?.status==='error'&&<p className={css.connectionError} role="status">{selected.connection.lastError??t('connectorFailureDemo')}</p>}
{selected.connection?<div className={css.connectionActions}><Button variant={selected.connection.status==='error'?'primary':'outline'} onClick={async()=>{if(selected.connection){if(selected.connection.status==='error')await props.reconnectAppConnection(selected.connection.id);else await props.connectorFailure(selected.connection.id)}}}>{t(selected.connection.status==='error'?'connectorRetry':'connectorFail')}</Button><Button variant="outline" onClick={async()=>{if(selected.connection&&await props.removeAppConnection(selected.connection.id))goBack()}}>{t('connectorDisconnect')}</Button></div>:<Button variant="primary" onClick={()=>void props.addAppConnection({definitionId:selected.definition.id})}>{t('connectorConnect')}</Button>}</aside></div></>
}
type ConnectorFilter='all'|'added'|'apps'|'custom'
function ConnectorCatalog({entries,connectionsCount,filtered,query,setQuery,filter,setFilter,onAdd,props}:{entries:ConnectorEntry[];connectionsCount:number;filtered:ConnectorEntry[];query:string;setQuery:(value:string)=>void;filter:ConnectorFilter;setFilter:(value:ConnectorFilter)=>void;onAdd:()=>void;props:UIProps}){
 const items=[
  {id:'all' as const,label:t('connectorAll')},
  {id:'added' as const,label:t('connectorAdded')},
  {id:'apps' as const,label:t('connectorApps')},
  {id:'custom' as const,label:t('connectorCustom')},
 ]
 return <>
   <h1 className={css.srOnly}>{t('connectors')}</h1>
   <Button className={css.topAdd} variant="outline" aria-haspopup="dialog" onClick={onAdd}><Icon name="plus" size={15}/>{t('connectorAdd')}</Button>
   <div className={css.suggestionRail} aria-label={t('connectorApps')}>{entries.slice(0,3).map(item=><button key={item.id} type="button" className={css.suggestionCard} onClick={()=>props.go({page:'customize',section:'connectors',id:item.id})}><span className={css.suggestionMark}><Icon name="cable" size={22}/></span><span>{item.description}</span></button>)}</div>
   <label className={css.search}><Icon name="search" size={16}/><input type="search" aria-label={t('connectorSearchLabel')} placeholder={t('connectorSearchLabel')} value={query} onChange={event=>setQuery(event.target.value)}/></label>
   <div className={css.filters} role="group" aria-label={t('connectors')}>{items.map(item=><button type="button" key={item.id} aria-label={item.label} aria-pressed={filter===item.id} onClick={()=>setFilter(item.id)}>{item.label}</button>)}</div>
   <div className={css.list}>{filtered.map(item=><article className={css.card} key={item.id}>
    <div className={css.cardTop}><ConnectorMark item={item}/><span className={css.status} data-connected={!!item.connection&&item.connection.status!=='error'} data-error={item.connection?.status==='error'||undefined}>{t(connectorStatus(item.connection))}</span></div>
    <button className={css.open} onClick={()=>props.go({page:'customize',section:'connectors',id:item.id})}><strong>{item.name}</strong><span>{item.description}</span></button>
    <div className={css.cardBottom}><span className={css.category}>{t(isCustomConnector(item.definition.id)?'connectorCustom':'connectorApps')}</span><Button variant="outline" aria-label={t(item.connection?'connectorManage':'connectorConnect')+' '+item.name} onClick={()=>item.connection?props.go({page:'customize',section:'connectors',id:item.id}):void props.addAppConnection({definitionId:item.definition.id})}>{item.connection?<Icon name="settings" size={14}/>:<Icon name="plus" size={14}/>} {t(item.connection?'details':'connect')}</Button></div>
   </article>)}</div>
   {!filtered.length&&<div className={css.empty}><Icon name={query?'search':'cable'} size={32}/><h2>{t(filter==='added'&&!connectionsCount?'connectorEmpty':'connectorNoResults')}</h2><p>{t('connectorUsageHint')}</p></div>}
   <button type="button" className={css.customEntry} onClick={onAdd}><span className={css.customIcon}><Icon name="cable" size={22}/></span><span><strong>{t('connectorCustom')}</strong><small>{t('connectorCustomHint')}</small></span><Icon name="plus" size={18}/></button>
 </>
}

function CustomConnectorForm({onAdd}:{onAdd:(input:{definitionId:ConnectorKind;name:string;endpoint:string})=>Promise<void>}){
 const [kind,setKind]=useState<'mcp'|'api'>('mcp'),[name,setName]=useState(''),[endpoint,setEndpoint]=useState(''),[pending,setPending]=useState(false)
 return <form className={css.form} onSubmit={async event=>{event.preventDefault();if(pending)return;setPending(true);try{await onAdd({definitionId:kind,name,endpoint})}finally{setPending(false)}}}>
 <label>{t('connectorKind')}<select value={kind} onChange={event=>setKind(event.target.value==='api'?'api':'mcp')}><option value="mcp">MCP</option><option value="api">API</option></select></label>
 <label>{t('connectorName')}<input value={name} maxLength={60} onChange={event=>setName(event.target.value)} required/></label><label>{t('connectorEndpoint')}<input type="url" value={endpoint} placeholder="https://tools.example/mcp" maxLength={500} onChange={event=>setEndpoint(event.target.value)} required/></label><p>{t('connectorEndpointHint')}</p><Button type="submit" variant="primary" disabled={pending||!name.trim()||!endpoint.trim()}>{t('connectorConnect')}</Button>
 </form>
}
