import {useState} from 'react'
import {Button} from '@deepseek-ai/dsh-client-ui-primitives'
import type {UIProps} from '../framework/ui-face'
import {connectorEntries,filterConnectorEntries,isCustomConnector,type ConnectorEntry,type ConnectorInput} from '../../../../packages/demo/connectors'
import {connectorExample,type CapabilitySession} from '../../../../packages/demo/capabilities'
import {text as t} from '../../../../packages/demo/i18n'
import {Icon} from './Icon'
import css from './Connectors.module.css'
const connectorStatus=(connection:ConnectorEntry['connection'])=>connection?.status==='error'?'connectorError':connection?'connectorConnected':'connectorNotAdded'
function ConnectorMark({item}:{item:ConnectorEntry}){return <span aria-hidden="true" className={css.symbol} data-service={item.definition.id}>{item.definition.mark}</span>}
export function ConnectorDirectory(props:UIProps&{selectedId:string;session:CapabilitySession;onSelect:(id:string)=>void;onUse:(id:string,example?:string)=>void}){
 const data=props.useData(s=>s),[query,setQueryValue]=useState(()=>props.session.appQuery),[discover,setDiscoverValue]=useState(()=>props.session.discover),[pending,setPending]=useState(false),[error,setError]=useState(''),[disconnect,setDisconnect]=useState(false)
 const setQuery=(value:string)=>{props.session.appQuery=value;setQueryValue(value)},setDiscover=(value:boolean)=>{props.session.discover=value;setDiscoverValue(value)}
 const entries=connectorEntries(data.appConnections),selected=entries.find(item=>item.id===props.selectedId)
 const select=(id:string)=>{setError('');setDisconnect(false);props.onSelect(id)}
 const add=async(input:ConnectorInput)=>{if(pending)return;setPending(true);setError('');try{const id=await props.addAppConnection(input);if(id)select(isCustomConnector(input.definitionId)?id:input.definitionId);else setError(t('connectorInvalid'))}finally{setPending(false)}}
 const initialEmpty=!discover&&data.appConnections.length===0
 const filtered=filterConnectorEntries(entries,query,!discover)
 return <section className={css.directory} data-connector-directory>
  {props.selectedId==='add'?<div data-capability-detail><Button className={css.back} onClick={()=>select('')}><Icon name="back" size={15}/>{t('capabilityBack')}</Button><h2 tabIndex={-1}>{t('connectorCustom')}</h2><p className={css.description}>{t('connectorCustomHint')}</p><CustomConnectorForm session={props.session} pending={pending} onAdd={add}/></div>:selected?<ConnectorDetails {...props} selected={selected} pending={pending} setPending={setPending} disconnect={disconnect} setDisconnect={setDisconnect} onSelect={select} onAdd={add}/>:props.selectedId?<div className={css.empty}><p>{t('missing')}</p><Button onClick={()=>select('')}>{t('capabilityBack')}</Button></div>:<>
   <div className={css.catalogHeading}><p className={css.description}>{t('capabilityAppsHint')}</p>{!initialEmpty&&!discover&&<Button variant="outline" onClick={()=>{setDiscover(true);setQuery('')}}><Icon name="plus" size={14}/>{t('capabilityAddApp')}</Button>}</div>
   {initialEmpty?<div className={css.empty} data-connector-initial-empty><Icon name="cable" size={28}/><h3>{t('capabilityConnectedEmpty')}</h3><p>{t('capabilityConnectedEmptyHint')}</p><Button variant="primary" onClick={()=>{setQuery('');setDiscover(true)}}>{t('capabilityDiscover')}<Icon name="forward" size={14}/></Button><Button className={css.emptySecondary} onClick={()=>select('add')}>{t('capabilityCustomAdd')}</Button></div>:<>
   <div className={css.filters} role="group" aria-label={t('capabilityApps')}><button type="button" aria-pressed={!discover} onClick={()=>setDiscover(false)}>{t('capabilityConnected')}<span>{data.appConnections.length}</span></button><button type="button" aria-pressed={discover} onClick={()=>setDiscover(true)}>{t('capabilityDiscover')}</button></div>
   <label className={css.search}><Icon name="search" size={16}/><input type="search" aria-label={t('connectorSearchLabel')} placeholder={t('connectorSearchLabel')} value={query} onChange={event=>setQuery(event.target.value)}/>{query&&<button type="button" aria-label={t('capabilityClearSearch')} onClick={()=>setQuery('')}><Icon name="close" size={14}/></button>}</label>
   <div className={css.list}>{filtered.map(item=><article className={css.card} key={item.id}><ConnectorMark item={item}/><button type="button" data-capability-object={item.id} className={css.open} onClick={()=>select(item.id)}><strong>{item.name}</strong><span>{item.description}</span>{item.connection&&<small>{item.connection.name}</small>}</button><span className={css.status} data-connected={!!item.connection&&item.connection.status!=='error'} data-error={item.connection?.status==='error'||undefined}>{t(connectorStatus(item.connection))}</span><Button variant="outline" aria-label={t(item.connection?'connectorManage':'capabilityReviewConnect')+' '+item.name} onClick={()=>select(item.id)}>{t(item.connection?'details':'capabilityReviewConnect')}<Icon name="chevron" size={14}/></Button></article>)}</div>
   {!filtered.length&&<div className={css.empty}><Icon name={query?'search':'cable'} size={28}/><h3>{t(query?'connectorNoResults':'capabilityConnectedEmpty')}</h3><p>{t(query?'capabilityNoSearchResults':'capabilityConnectedEmptyHint')}</p>{!query&&<Button variant="outline" onClick={()=>setDiscover(true)}>{t('capabilityDiscover')}<Icon name="forward" size={14}/></Button>}</div>}
   </>}
   {discover&&<button type="button" className={css.customEntry} aria-label={t('capabilityCustomAdd')} onClick={()=>select('add')}><Icon name="cable" size={20}/><span><strong>{t('capabilityCustomAdd')}</strong><small>{t('connectorCustomHint')}</small></span><Icon name="plus" size={16}/></button>}
  </>}
  {error&&<p className={css.connectionError} role="alert">{error}</p>}
 </section>
}

type ConnectorDetailProps=UIProps&{selected:ConnectorEntry;pending:boolean;setPending:(value:boolean)=>void;disconnect:boolean;setDisconnect:(value:boolean)=>void;onSelect:(id:string)=>void;onAdd:(input:ConnectorInput)=>Promise<void>;onUse:(id:string,example?:string)=>void}
function ConnectorDetails(props:ConnectorDetailProps){
 const {selected,onSelect:select}=props
 return <div data-capability-detail>
   <Button className={css.back} onClick={()=>select('')}><Icon name="back" size={15}/>{t('capabilityBack')}</Button>
   <header className={css.detailHeading}><ConnectorMark item={selected}/><div><h2 tabIndex={-1}>{selected.name}</h2><p>{selected.description}</p></div><span className={css.status} data-connected={!!selected.connection&&selected.connection.status!=='error'} data-error={selected.connection?.status==='error'||undefined}>{t(connectorStatus(selected.connection))}</span></header>
   <div className={css.detailLayout}><section className={css.detail}><h3>{t('connectorCapabilities')}</h3><ul className={css.capabilities}>{selected.capabilities.map(cap=><li key={cap}><Icon name="check" size={15}/>{cap}</li>)}</ul><h3>{t('capabilityExample')}</h3><blockquote className={css.example}>{connectorExample(selected)}</blockquote><p className={css.description}>{t('capabilityUseHint')}</p></section>
   <aside className={css.connection}><h3>{t('connectorConfiguration')}</h3><dl><dt>{t('connectorKind')}</dt><dd>{isCustomConnector(selected.definition.id)?selected.definition.name:t('connectorApps')}</dd>{selected.connection&&<><dt>{t('connectorExampleAccount')}</dt><dd>{selected.connection.name}</dd>{selected.connection.endpoint&&<><dt>{t('connectorEndpoint')}</dt><dd>{selected.connection.endpoint}</dd></>}</>}</dl>
    {selected.connection?.status==='error'&&<p className={css.connectionError} role="status">{selected.connection.lastError??t('connectorFailureDemo')}</p>}
    <ConnectorActions {...props}/>
   </aside></div>
  </div>
}
function ConnectorActions(props:ConnectorDetailProps){
 const {selected,pending,setPending,disconnect,setDisconnect,onSelect:select,onAdd:add}=props
 return <div className={css.connectionActions}>{selected.connection?(selected.connection.status==='error'?<Button variant="primary" disabled={pending} onClick={async()=>{setPending(true);try{await props.reconnectAppConnection(selected.connection!.id)}finally{setPending(false)}}}>{t(pending?'capabilityConnecting':'connectorRetry')}</Button>:<><Button variant="primary" onClick={()=>props.onUse(selected.connection!.id)}>{t('capabilityUse')}</Button><Button variant="outline" onClick={()=>props.onUse(selected.connection!.id,connectorExample(selected))}>{t('capabilityTry')}</Button></>):<Button variant="primary" disabled={pending} onClick={()=>void add({definitionId:selected.definition.id})}>{t(pending?'capabilityConnecting':'connectorConnect')}</Button>}
    {selected.connection&&<><Button variant="outline" disabled={pending} onClick={()=>setDisconnect(!disconnect)}>{t('connectorDisconnect')}</Button>{disconnect&&<div className={css.disconnect} role="group" aria-label={t('capabilityDisconnectConfirm')}><p>{t('capabilityDisconnectHint')}</p><Button variant="outline" onClick={()=>setDisconnect(false)}>{t('cancel')}</Button><Button variant="primary" disabled={pending} onClick={async()=>{setPending(true);try{if(await props.removeAppConnection(selected.connection!.id))select('')}finally{setPending(false)}}}>{t('capabilityDisconnectConfirm')}</Button></div>}</>}
    </div>
}
function CustomConnectorForm({onAdd,pending,session}:{session:CapabilitySession;onAdd:(input:ConnectorInput)=>Promise<void>;pending:boolean}){
 const [kind,setKind]=useState<'mcp'|'api'>(()=>session.custom.kind),[name,setName]=useState(()=>session.custom.name),[endpoint,setEndpoint]=useState(()=>session.custom.endpoint)
 return <form className={css.form} onSubmit={async event=>{event.preventDefault();await onAdd({definitionId:kind,name,endpoint})}}><label>{t('connectorKind')}<select value={kind} onChange={event=>{const value=event.target.value==='api'?'api':'mcp';setKind(value);session.custom.kind=value}}><option value="mcp">MCP</option><option value="api">API</option></select></label><label>{t('connectorName')}<input value={name} maxLength={60} onChange={event=>{setName(event.target.value);session.custom.name=event.target.value}} required/></label><label>{t('connectorEndpoint')}<input type="url" value={endpoint} placeholder="https://tools.example/mcp" maxLength={500} onChange={event=>{setEndpoint(event.target.value);session.custom.endpoint=event.target.value}} required/></label><p>{t('connectorEndpointHint')}</p><Button type="submit" variant="primary" disabled={pending||!name.trim()||!endpoint.trim()}>{t(pending?'capabilityConnecting':'connectorConnect')}</Button></form>
}
