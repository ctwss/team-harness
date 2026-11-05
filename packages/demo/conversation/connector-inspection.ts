import {text} from '../i18n'

export type ConnectorChangeOperation='create'|'update'|'delete'
/** A recorded configuration field change on a connector; values are the saved review, never a live query. */
export interface ConnectorConfigChange{label:string;operation?:ConnectorChangeOperation;oldValue?:string;newValue?:string}
/** Review details for a connector that changed; the snapshot rows above stay the saved inspection. */
export interface ConnectorReview{operation?:ConnectorChangeOperation;changes?:ConnectorConfigChange[];resultChip?:string;resultChipTone?:'positive'|'error';notice?:string;error?:string}
export interface InspectedConnector {
 id:string;name:string;kind:'app'|'mcp'|'api';enabled:boolean;transport?:string;endpoint?:string;description?:string
 tools?:{status:'available'|'unavailable'|'authorization_required';items:{name:string;description?:string}[]}
 secrets?:{status:'available'|'unavailable';items:{name:string;kind:string}[]}
 review?:ConnectorReview
}
export interface ConnectorInspectionEvent {id:string;type:'connector-inspection';connectors:InspectedConnector[]}
const bounded=(value:unknown,max:number)=>typeof value==='string'&&value.trim().length>0&&value.length<=max
const lengthBounded=(value:unknown,max:number)=>typeof value==='string'&&value.length<=max
const keys=(value:object,allowed:string[])=>Object.keys(value).every(key=>allowed.includes(key))
function safeEndpoint(value:unknown){
 if(typeof value!=='string'||value.length>500)return false
 try{const url=new URL(value);return ['http:','https:'].includes(url.protocol)&&!!url.hostname&&!url.username&&!url.password&&!url.search&&!url.hash}catch{return false}
}
export function validConnectorInspection(value:ConnectorInspectionEvent){
 if(!keys(value,['id','type','connectors'])||!Array.isArray(value.connectors)||value.connectors.length>30)return false
 const ids=new Set<string>()
 return value.connectors.every(item=>{
  if(!item||typeof item!=='object'||!keys(item,['id','name','kind','enabled','transport','endpoint','description','tools','secrets','review'])||!bounded(item.id,200)||ids.has(item.id)||!bounded(item.name,200)||!['app','mcp','api'].includes(item.kind)||typeof item.enabled!=='boolean'||item.transport!==undefined&&!bounded(item.transport,100)||item.endpoint!==undefined&&!safeEndpoint(item.endpoint)||item.description!==undefined&&!bounded(item.description,2000))return false
  ids.add(item.id)
  if(item.tools!==undefined){const tools=item.tools;if(!tools||typeof tools!=='object'||!keys(tools,['status','items'])||!['available','unavailable','authorization_required'].includes(tools.status)||!Array.isArray(tools.items)||tools.items.length>50||tools.status!=='available'&&tools.items.length||tools.items.some(tool=>!tool||typeof tool!=='object'||!keys(tool,['name','description'])||!bounded(tool.name,200)||tool.description!==undefined&&!bounded(tool.description,2000))||new Set(tools.items.map(tool=>tool.name)).size!==tools.items.length)return false}
  if(item.secrets!==undefined){const secrets=item.secrets;if(!secrets||typeof secrets!=='object'||!keys(secrets,['status','items'])||!['available','unavailable'].includes(secrets.status)||!Array.isArray(secrets.items)||secrets.items.length>50||secrets.status!=='available'&&secrets.items.length||secrets.items.some(secret=>!secret||typeof secret!=='object'||!keys(secret,['name','kind'])||!bounded(secret.name,200)||!bounded(secret.kind,100))||new Set(secrets.items.map(secret=>JSON.stringify([secret.kind,secret.name]))).size!==secrets.items.length)return false}
  if(item.review!==undefined){const review=item.review;if(!review||typeof review!=='object'||!keys(review,['operation','changes','resultChip','resultChipTone','notice','error'])||(review.operation!==undefined&&!['create','update','delete'].includes(review.operation))||(review.resultChip!==undefined&&!bounded(review.resultChip,200))||(review.resultChipTone!==undefined&&!['positive','error'].includes(review.resultChipTone))||(review.notice!==undefined&&!bounded(review.notice,1000))||(review.error!==undefined&&!bounded(review.error,1000)))return false
   if(review.changes!==undefined){const changes=review.changes;if(!Array.isArray(changes)||changes.length>50||changes.some(change=>!change||typeof change!=='object'||!keys(change,['label','operation','oldValue','newValue'])||!bounded(change.label,200)||(change.operation!==undefined&&!['create','update','delete'].includes(change.operation))||(change.oldValue!==undefined&&!lengthBounded(change.oldValue,500))||(change.newValue!==undefined&&!lengthBounded(change.newValue,500))||change.oldValue===undefined&&change.newValue===undefined))return false}}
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
/** Change diffs are the saved review of what changed on a connector; empty string means "None", undefined hides the value. */
export function connectorReviewChanges(item:InspectedConnector){
 const review=item.review
 if(!review?.changes)return []
 return review.changes.map((change,index)=>{
  const operation=change.operation
  const showOld=operation==='update'||operation==='delete'
  const showNew=operation==='update'||operation==='create'||operation===undefined
  const display=(value:string|undefined)=>value===undefined?undefined:value===''?text('inspectionNone'):value
  return {id:`change:${index}`,label:change.label,operation:operation??null,oldValue:showOld?display(change.oldValue):undefined,newValue:showNew?display(change.newValue):undefined}
 })
}
