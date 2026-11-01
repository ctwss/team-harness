import {text} from '../i18n'

export interface InspectedConnector {
 id:string;name:string;kind:'app'|'mcp'|'api';enabled:boolean;transport?:string;endpoint?:string;description?:string
 tools?:{status:'available'|'unavailable'|'authorization_required';items:{name:string;description?:string}[]}
 secrets?:{status:'available'|'unavailable';items:{name:string;kind:string}[]}
}
export interface ConnectorInspectionEvent {id:string;type:'connector-inspection';connectors:InspectedConnector[]}
const bounded=(value:unknown,max:number)=>typeof value==='string'&&value.trim().length>0&&value.length<=max
const keys=(value:object,allowed:string[])=>Object.keys(value).every(key=>allowed.includes(key))
function safeEndpoint(value:unknown){
 if(typeof value!=='string'||value.length>500)return false
 try{const url=new URL(value);return ['http:','https:'].includes(url.protocol)&&!!url.hostname&&!url.username&&!url.password&&!url.search&&!url.hash}catch{return false}
}
export function validConnectorInspection(value:ConnectorInspectionEvent){
 if(!keys(value,['id','type','connectors'])||!Array.isArray(value.connectors)||value.connectors.length>30)return false
 const ids=new Set<string>()
 return value.connectors.every(item=>{
  if(!item||typeof item!=='object'||!keys(item,['id','name','kind','enabled','transport','endpoint','description','tools','secrets'])||!bounded(item.id,200)||ids.has(item.id)||!bounded(item.name,200)||!['app','mcp','api'].includes(item.kind)||typeof item.enabled!=='boolean'||item.transport!==undefined&&!bounded(item.transport,100)||item.endpoint!==undefined&&!safeEndpoint(item.endpoint)||item.description!==undefined&&!bounded(item.description,2000))return false
  ids.add(item.id)
  if(item.tools!==undefined){const tools=item.tools;if(!tools||typeof tools!=='object'||!keys(tools,['status','items'])||!['available','unavailable','authorization_required'].includes(tools.status)||!Array.isArray(tools.items)||tools.items.length>50||tools.status!=='available'&&tools.items.length||tools.items.some(tool=>!tool||typeof tool!=='object'||!keys(tool,['name','description'])||!bounded(tool.name,200)||tool.description!==undefined&&!bounded(tool.description,2000))||new Set(tools.items.map(tool=>tool.name)).size!==tools.items.length)return false}
  if(item.secrets!==undefined){const secrets=item.secrets;if(!secrets||typeof secrets!=='object'||!keys(secrets,['status','items'])||!['available','unavailable'].includes(secrets.status)||!Array.isArray(secrets.items)||secrets.items.length>50||secrets.status!=='available'&&secrets.items.length||secrets.items.some(secret=>!secret||typeof secret!=='object'||!keys(secret,['name','kind'])||!bounded(secret.name,200)||!bounded(secret.kind,100))||new Set(secrets.items.map(secret=>JSON.stringify([secret.kind,secret.name]))).size!==secrets.items.length)return false}
  return true
 })
}
/** Rows are the saved inspection, never the current connector configuration. */
export function connectorInspectionRows(item:InspectedConnector){
 return [
  {id:'type',label:text('inspectionType'),value:item.kind==='app'?text('inspectionApp'):item.kind.toUpperCase()},
  {id:'status',label:text('inspectionStatus'),value:text(item.enabled?'inspectionEnabled':'inspectionDisabled')},
  ...(item.transport?[{id:'transport',label:text('inspectionTransport'),value:item.transport}]:[]),
  ...(item.endpoint?[{id:'endpoint',label:text('inspectionEndpoint'),value:item.endpoint}]:[]),
  ...(item.description?[{id:'description',label:text('inspectionDescription'),value:item.description}]:[]),
  {id:'id',label:text('inspectionId'),value:item.id}
 ]
}
