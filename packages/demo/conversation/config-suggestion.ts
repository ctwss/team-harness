/** A saved configuration proposal; decisions never change a real connector or project. */
export interface SuggestedConnector {uid:string;name:string;suggestion:'enable'|'disable';installed:boolean;canToggle:boolean;selected:boolean;accounts:{id:string;name:string;selected:boolean}[]}
export interface SuggestedChange {id:string;kind:'create'|'update'|'delete';name:string;selected:boolean}
export function configChangeWord(kind:SuggestedChange['kind']):'configCreate'|'configUpdate'|'configDelete'{return kind==='create'?'configCreate':kind==='update'?'configUpdate':'configDelete'}
export type ConfigProjectAction='create'|'update'|'remove'
export interface ConfigProjectFile {id:string;name:string;action:ConfigProjectAction;fileId?:string}
export interface ConfigProjectLink {id:string;title:string;action:ConfigProjectAction;url?:string}
export function configProjectActionWord(action:ConfigProjectAction,applied:boolean){return action==='create'?(applied?'configAdded':'configAdd'):action==='update'?(applied?'configUpdated':'configUpdate'):(applied?'configRemoved':'configDelete')}
export interface ConfigSuggestionSnapshot {
 id:string;type:'config-suggestion';proposalId:string;sessionType:'project'|'non-project';owner:boolean;readOnly?:boolean;status:'pending'|'applied'|'skipped';error?:string;scope:'task'|'project';connectors:SuggestedConnector[];changes:SuggestedChange[];instruction?:{summary:string;before:string;after:string};projectFiles?:ConfigProjectFile[];projectLinks?:ConfigProjectLink[]
}
export type ConfigSuggestionCommand={kind:'skip'}|{kind:'apply';scope:'task'|'project';connectors:{uid:string;selected:boolean;accountIds:string[]}[];changeIds:string[]}
/** Recorded local reference and receipt; neither applies a real source-task configuration. */
export interface ConfigSuggestionReference {
 sourceTaskId:string;sourceAttempt:number;sourceEventId:string;sourceRevision:number
 update?:{sourceEventId:string;revision:number;event:ConfigSuggestionSnapshot}
 receipt?:{submissionId:string;sourceTaskId:string;sourceAttempt:number;sourceEventId:string;revision:number;status:'submitted'|'rejected';command:ConfigSuggestionCommand;error?:string}
}
export interface ConfigSuggestionEvent extends ConfigSuggestionSnapshot {reference?:ConfigSuggestionReference}
export type ConfigReferenceExpectation=Pick<ConfigSuggestionReference,'sourceTaskId'|'sourceAttempt'|'sourceEventId'>&{revision:number}
/** T6Q groups sections only when more than one category is recorded. */
export function configSuggestionLayout(event:ConfigSuggestionEvent){
 const connectors=event.connectors.length>0,changes=event.changes.length>0,project=!!event.instruction||!!event.projectFiles?.length||!!event.projectLinks?.length,mixed=[connectors,changes,project].filter(Boolean).length>1
 const title:'configOwnerOnly'|'configConnector'|'configRecommendedProject'|'configRecommendedTask'=connectors&&!event.owner?'configOwnerOnly':changes&&!connectors&&!project?'configConnector':project&&!connectors?'configRecommendedProject':'configRecommendedTask'
 const scopeVisible=event.sessionType==='project'&&connectors&&event.status==='pending'&&event.reference?.receipt?.status!=='submitted'
 return {connectors,changes,project,mixed,title,scopeVisible}
}
/** Scope is meaningful only while the visible suggestion still contains project connectors. */
export function configSuggestionCommandScope(event:ConfigSuggestionEvent,scope:'task'|'project'):'task'|'project'{return event.sessionType==='project'&&event.connectors.length>0?scope:'task'}
const named=(value:unknown,max:number)=>typeof value==='string'&&!!value.trim()&&value.length<=max
const allowed=(value:object,keys:string[])=>Object.keys(value).every(key=>keys.includes(key))
const unique=(ids:string[])=>new Set(ids).size===ids.length
const revision=(value:unknown)=>Number.isSafeInteger(value)&&Number(value)>=0
function validProjectUrl(value:unknown):boolean {if(typeof value!=='string'||value.length>2048)return false;try{const url=new URL(value);return ['http:','https:'].includes(url.protocol)&&!!url.hostname&&!url.username&&!url.password}catch{return false}}
function validCommand(command:ConfigSuggestionCommand):boolean {
 if(!command||typeof command!=='object')return false
 if(command.kind==='skip')return allowed(command,['kind'])
 return command.kind==='apply'&&allowed(command,['kind','scope','connectors','changeIds'])&&['task','project'].includes(command.scope)&&Array.isArray(command.connectors)&&command.connectors.length<=30&&command.connectors.every(choice=>!!choice&&typeof choice==='object'&&allowed(choice,['uid','selected','accountIds'])&&named(choice.uid,200)&&typeof choice.selected==='boolean'&&Array.isArray(choice.accountIds)&&choice.accountIds.length<=30&&choice.accountIds.every(id=>named(id,200))&&unique(choice.accountIds))&&unique(command.connectors.map(choice=>choice.uid))&&Array.isArray(command.changeIds)&&command.changeIds.length<=30&&command.changeIds.every(id=>named(id,200))&&unique(command.changeIds)
}
function validSnapshot(event:ConfigSuggestionSnapshot,withReference=false):boolean {
 if(!event||typeof event!=='object'||!allowed(event,['id','type','proposalId','sessionType','owner','readOnly','status','error','scope','connectors','changes','instruction','projectFiles','projectLinks',...(withReference?['reference']:[])])||!named(event.id,200)||event.type!=='config-suggestion'||!named(event.proposalId,200)||!['project','non-project'].includes(event.sessionType)||typeof event.owner!=='boolean'||event.readOnly!==undefined&&typeof event.readOnly!=='boolean'||!['pending','applied','skipped'].includes(event.status)||event.error!==undefined&&!named(event.error,1000)||!['task','project'].includes(event.scope)||!Array.isArray(event.connectors)||event.connectors.length>30||event.scope==='project'&&(event.sessionType==='non-project'||event.connectors.length===0)||!Array.isArray(event.changes)||event.changes.length>30)return false
 for(const connector of event.connectors){
  if(!connector||typeof connector!=='object'||!allowed(connector,['uid','name','suggestion','installed','canToggle','selected','accounts'])||!named(connector.uid,200)||!named(connector.name,200)||!['enable','disable'].includes(connector.suggestion)||typeof connector.installed!=='boolean'||typeof connector.canToggle!=='boolean'||typeof connector.selected!=='boolean'||!Array.isArray(connector.accounts)||connector.accounts.length>30)return false
  if(connector.accounts.some(account=>!account||typeof account!=='object'||!allowed(account,['id','name','selected'])||!named(account.id,200)||!named(account.name,200)||typeof account.selected!=='boolean')||!unique(connector.accounts.map(account=>account.id)))return false
 }
 if(!unique(event.connectors.map(connector=>connector.uid)))return false
 for(const change of event.changes)if(!change||typeof change!=='object'||!allowed(change,['id','kind','name','selected'])||!named(change.id,200)||!['create','update','delete'].includes(change.kind)||!named(change.name,500)||typeof change.selected!=='boolean')return false
 if(!unique(event.changes.map(change=>change.id)))return false
 if(event.projectFiles!==undefined&&(!Array.isArray(event.projectFiles)||event.projectFiles.length>50||event.projectFiles.some(file=>!file||typeof file!=='object'||!allowed(file,['id','name','action','fileId'])||!named(file.id,200)||!named(file.name,255)||!['create','update','remove'].includes(file.action)||file.fileId!==undefined&&!named(file.fileId,200))||!unique(event.projectFiles.map(file=>file.id))))return false
 if(event.projectLinks!==undefined&&(!Array.isArray(event.projectLinks)||event.projectLinks.length>50||event.projectLinks.some(link=>!link||typeof link!=='object'||!allowed(link,['id','title','action','url'])||!named(link.id,200)||!named(link.title,500)||!['create','update','remove'].includes(link.action)||link.url!==undefined&&!validProjectUrl(link.url))||!unique(event.projectLinks.map(link=>link.id))))return false
 const instruction=event.instruction
 return instruction===undefined||!!instruction&&typeof instruction==='object'&&allowed(instruction,['summary','before','after'])&&named(instruction.summary,500)&&typeof instruction.before==='string'&&instruction.before.length<=12000&&typeof instruction.after==='string'&&instruction.after.length<=12000
}
export function validConfigSuggestion(event:ConfigSuggestionEvent):boolean {
 if(!validSnapshot(event,true))return false
 const ref=event.reference
 if(ref===undefined)return true
 if(!ref||typeof ref!=='object'||!allowed(ref,['sourceTaskId','sourceAttempt','sourceEventId','sourceRevision','update','receipt'])||!named(ref.sourceTaskId,200)||!revision(ref.sourceAttempt)||ref.sourceAttempt<1||!named(ref.sourceEventId,200)||!revision(ref.sourceRevision))return false
 const update=ref.update,receipt=ref.receipt
 if(update!==undefined&&(!update||typeof update!=='object'||!allowed(update,['sourceEventId','revision','event'])||update.sourceEventId!==ref.sourceEventId||!revision(update.revision)||!validSnapshot(update.event)||update.event.id!==ref.sourceEventId||update.event.proposalId!==event.proposalId||update.event.sessionType!==event.sessionType))return false
 if(receipt!==undefined&&(!receipt||typeof receipt!=='object'||!allowed(receipt,['submissionId','sourceTaskId','sourceAttempt','sourceEventId','revision','status','command','error'])||!named(receipt.submissionId,200)||receipt.sourceTaskId!==ref.sourceTaskId||receipt.sourceAttempt!==ref.sourceAttempt||receipt.sourceEventId!==ref.sourceEventId||!revision(receipt.revision)||!['submitted','rejected'].includes(receipt.status)||!validCommand(receipt.command)||receipt.error!==undefined&&(!named(receipt.error,1000)||receipt.status!=='rejected')))return false
 return true
}
/** A newer recorded update wins; old snapshots and unrelated receipts cannot replace the card. */
export function resolveConfigSuggestion(event:ConfigSuggestionEvent):ConfigSuggestionEvent {
 const ref=event.reference,update=ref?.update
 const resolved=ref&&update&&update.revision>ref.sourceRevision?{...update.event,id:event.id,owner:event.owner&&update.event.owner,readOnly:!!event.readOnly||!!update.event.readOnly,reference:ref}:event
 return resolved.status==='pending'&&ref?.receipt?.status==='rejected'?{...resolved,error:ref.receipt.error}:resolved
}
export function configReferenceExpectation(event:ConfigSuggestionEvent):ConfigReferenceExpectation|undefined {
 const ref=event.reference
 return ref?{sourceTaskId:ref.sourceTaskId,sourceAttempt:ref.sourceAttempt,sourceEventId:ref.sourceEventId,revision:ref.update&&ref.update.revision>ref.sourceRevision?ref.update.revision:ref.sourceRevision}:undefined
}
export function configSuggestionRenderKey(event:ConfigSuggestionEvent):string {
 const ref=event.reference,update=ref?.update
 return ref&&update&&update.revision>ref.sourceRevision&&event.status!=='pending'?`${event.id}:${update.revision}`:event.id
}
export function configSuggestionActionable(event:ConfigSuggestionEvent,laterTurn:boolean):boolean {const resolved=resolveConfigSuggestion(event);return resolved.status==='pending'&&resolved.owner&&!resolved.readOnly&&!laterTurn&&resolved.reference?.receipt?.status!=='submitted'}
/** Validate the recorded decision against the visible revision, then save only a simulated receipt. */
export function submitConfigSuggestionReference(event:ConfigSuggestionEvent,command:ConfigSuggestionCommand,expected:ConfigReferenceExpectation|undefined,submissionId:string):void {
 const ref=event.reference,current=configReferenceExpectation(event)
 if(!ref||!current||!expected||current.sourceTaskId!==expected.sourceTaskId||current.sourceAttempt!==expected.sourceAttempt||current.sourceEventId!==expected.sourceEventId||current.revision!==expected.revision||!named(submissionId,200)||!configSuggestionActionable(event,false))throw new Error('模拟配置引用已过期')
 const resolved=resolveConfigSuggestion(event),draft=JSON.parse(JSON.stringify(resolved)) as ConfigSuggestionEvent
 delete draft.reference
 applyConfigSuggestionCommand(draft,command)
 ref.receipt={submissionId,sourceTaskId:ref.sourceTaskId,sourceAttempt:ref.sourceAttempt,sourceEventId:ref.sourceEventId,revision:current.revision,status:'submitted',command:JSON.parse(JSON.stringify(command)) as ConfigSuggestionCommand}
}
export function applyConfigSuggestionCommand(event:ConfigSuggestionEvent,command:ConfigSuggestionCommand):void {
 if(!configSuggestionActionable(event,false)||!command||typeof command!=='object')throw new Error('模拟配置建议不可操作')
 if(event.reference)throw new Error('模拟配置引用需要提交回执')
 if(command.kind==='skip'&&Object.keys(command).length===1){delete event.error;event.status='skipped';return}
 if(command.kind!=='apply'||!allowed(command,['kind','scope','connectors','changeIds'])||!['task','project'].includes(command.scope)||command.scope==='project'&&(event.sessionType==='non-project'||event.connectors.length===0)||!Array.isArray(command.connectors)||!Array.isArray(command.changeIds)||command.connectors.length!==event.connectors.length||command.connectors.some(connector=>!connector||typeof connector!=='object'||typeof connector.uid!=='string')||!unique(command.connectors.map(connector=>connector.uid))||!unique(command.changeIds))throw new Error('模拟配置建议无效')
 const choices=new Map(command.connectors.map(choice=>[choice.uid,choice]))
 for(const connector of event.connectors){
  const choice=choices.get(connector.uid)
  if(!choice||typeof choice!=='object'||!allowed(choice,['uid','selected','accountIds'])||typeof choice.selected!=='boolean'||!Array.isArray(choice.accountIds)||!unique(choice.accountIds)||choice.accountIds.some(id=>!connector.accounts.some(account=>account.id===id))||(!connector.canToggle||!connector.installed)&&(choice.selected!==connector.selected||connector.accounts.some(account=>account.selected!==choice.accountIds.includes(account.id))))throw new Error('模拟连接器选择无效')
 }
 if(command.changeIds.some(id=>!event.changes.some(change=>change.id===id)))throw new Error('模拟配置变更无效')
 if(event.changes.length===1&&!configSuggestionLayout(event).mixed&&!command.changeIds.includes(event.changes[0].id))throw new Error('单项模拟变更必须包含在决定中')
 for(const connector of event.connectors){const choice=choices.get(connector.uid)!;connector.selected=choice.selected;for(const account of connector.accounts)account.selected=choice.accountIds.includes(account.id)}
 for(const change of event.changes)change.selected=command.changeIds.includes(change.id)
 delete event.error;event.scope=command.scope;event.status='applied'
}
