/** External services are separate from machines and Agent runtimes. No credentials or requests. */
import {text} from './i18n'
export const connectorDefinitions=[
 {id:'github',mark:'GH',name:'GitHub',description:'connectorGithub',capabilities:['connectorRepos','connectorIssues']},
 {id:'notion',mark:'N',name:'Notion',description:'connectorNotion',capabilities:['connectorPages','connectorSearch']},
 {id:'email',mark:'@',name:'Email',description:'connectorEmail',capabilities:['connectorMessages','connectorSearch']},
 {id:'mcp',mark:'MCP',name:'MCP',description:'connectorMcp',capabilities:['connectorTools']},
 {id:'api',mark:'API',name:'API',description:'connectorApi',capabilities:['connectorTools']},
] as const
export type ConnectorKind=typeof connectorDefinitions[number]['id']
export interface AppConnection {id:string;definitionId:ConnectorKind;name:string;endpoint?:string;status?:'connected'|'error';lastError?:string}
export interface ConnectorInput {definitionId:ConnectorKind;name?:string;endpoint?:string}
export interface ConnectorUse {id:string;name:string}
export const isCustomConnector=(kind:string)=>kind==='mcp'||kind==='api'
export function validateConnectorInput(input:ConnectorInput):ConnectorInput {
 if(!input||!connectorDefinitions.some(d=>d.id===input.definitionId))throw new Error(text('connectorInvalid'))
 if(!isCustomConnector(input.definitionId))return {definitionId:input.definitionId}
 if(typeof input.name!=='string'||!input.name.trim()||input.name.trim().length>60||/[\x00-\x1f]/.test(input.name)||typeof input.endpoint!=='string'||input.endpoint.length>500)throw new Error(text('connectorInvalid'))
 let url:URL
 try{url=new URL(input.endpoint.trim())}catch{throw new Error(text('connectorInvalid'))}
 if(!['http:','https:'].includes(url.protocol)||url.username||url.password||url.search||url.hash)throw new Error(text('connectorInvalid'))
 return {definitionId:input.definitionId,name:input.name.trim(),endpoint:url.href}
}
export function validAppConnections(value:unknown):value is AppConnection[]{
 if(!Array.isArray(value))return false
 const ids=new Set<string>(),builtins=new Set<string>()
 return value.every(item=>{
  if(!item||typeof item.id!=='string'||!item.id||ids.has(item.id)||typeof item.name!=='string'||!item.name.trim()||item.name.length>60)return false
  try{validateConnectorInput(item)}catch{return false}
  if(!isCustomConnector(item.definitionId)){if(item.endpoint!==undefined)return false;if(builtins.has(item.definitionId))return false;builtins.add(item.definitionId)}
  if(item.status!==undefined&&!['connected','error'].includes(item.status))return false
  if(item.lastError!==undefined&&(typeof item.lastError!=='string'||item.lastError.length>500))return false
  ids.add(item.id);return true
 })
}
export function validConnectorUses(value:unknown):value is ConnectorUse[]{return Array.isArray(value)&&value.every(item=>item&&typeof item.id==='string'&&typeof item.name==='string')&&new Set(value.map(item=>item.id)).size===value.length}
export function enabledConnections(connections:AppConnection[],ids:string[]):AppConnection[]{const selected=new Set(ids);return connections.filter(item=>selected.has(item.id))}
export function connectorEntries(connections:AppConnection[]){
 const builtins=connectorDefinitions.filter(d=>!isCustomConnector(d.id)).map(d=>({id:d.id,name:d.name,definition:d,connection:connections.find(c=>c.definitionId===d.id)}))
 const custom=connections.filter(c=>isCustomConnector(c.definitionId)).map(c=>({id:c.id,name:c.name,definition:connectorDefinitions.find(d=>d.id===c.definitionId)!,connection:c}))
 return [...builtins,...custom].map(item=>({...item,description:text(item.definition.description),capabilities:item.definition.capabilities.map(key=>text(key))}))
}

export type ConnectorEntry=ReturnType<typeof connectorEntries>[number]
/** Search and installation filters are identical in both client directories. */
export function filterConnectorEntries(entries:ConnectorEntry[],query:string,added:boolean){
 const search=query.trim().toLocaleLowerCase()
 return entries.filter(item=>(!added||!!item.connection)&&[item.name,item.description,...item.capabilities].join(' ').toLocaleLowerCase().includes(search))
}
