import type {Bot,Snapshot} from './model'
import {connectorDefinitions,type AppConnection,type ConnectorEntry} from './connectors'
import {text} from './i18n'

export const capabilitySections=[
 {id:'connectors',label:'capabilityApps',icon:'cable'},
 {id:'bots',label:'capabilityMembers',icon:'team'},
 {id:'environments',label:'runtimeEnvironment',icon:'machines'},
] as const
export type CapabilitySection=typeof capabilitySections[number]['id']
export function readCapabilitySection(storage:Pick<Storage,'getItem'>):CapabilitySection {
 // A missing/unavailable UI preference does not change the business configuration.
 try{const value=storage.getItem('team-harness.capability-section');return capabilitySections.find(item=>item.id===value)?.id??'connectors'}catch{return 'connectors'}
}
export interface BotConfiguration {role:string;responsibility:string;defaultMachineId:string}
export function botConfiguration(bot:Bot):BotConfiguration{return {role:bot.role,responsibility:bot.responsibility,defaultMachineId:bot.defaultMachineId}}
export function validateBotConfiguration(input:BotConfiguration,data:Snapshot,botId:string,bindingError:'capabilityBindingInvalid'|'runtimeMissing'='capabilityBindingInvalid'):BotConfiguration {
 const bot=data.bots.find(item=>item.id===botId)
 if(!bot)throw new Error(text('missing'))
 if(!input||typeof input.role!=='string'||!input.role.trim()||input.role.trim().length>60||typeof input.responsibility!=='string'||!input.responsibility.trim()||input.responsibility.trim().length>1000||/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(input.role+input.responsibility))throw new Error(text('capabilityMemberInvalid'))
 if(!data.machines.some(machine=>machine.id===input.defaultMachineId)||!data.runtimes.some(runtime=>runtime.machineId===input.defaultMachineId&&runtime.provider===bot.provider))throw new Error(text(bindingError))
 return {role:input.role.trim(),responsibility:input.responsibility.trim(),defaultMachineId:input.defaultMachineId}
}
export function environmentStatus(data:Snapshot,machineId:string){
 const machine=data.machines.find(item=>item.id===machineId)
 if(!machine?.connected)return machine?.connectionError?'failed':'offline'
 if(machine.control!=='idle')return 'runtimeControlled'
 const runtimes=data.runtimes.filter(item=>item.machineId===machineId)
 return runtimes.some(item=>item.state==='ready')?'runtimeReady':runtimes.some(item=>item.state==='login-required')?'runtimeLoginState':'runtimeMissingState'
}
export function capabilitySummary(data:Snapshot){return {
 apps:data.appConnections.filter(item=>item.status!=='error').length,
 members:data.bots.filter(item=>item.enabled).length,
 environments:data.machines.filter(item=>environmentStatus(data,item.id)==='runtimeReady').length,
 attention:data.appConnections.filter(item=>item.status==='error').length+data.machines.filter(item=>environmentStatus(data,item.id)!=='runtimeReady').length,
}}
export function connectorExample(entry:ConnectorEntry):string {
 if(entry.definition.id==='github')return text('capabilityGithubExample')
 if(entry.definition.id==='notion')return text('capabilityNotionExample')
 if(entry.definition.id==='email')return text('capabilityEmailExample')
 return text('capabilityCustomExample').replace('{name}',entry.name)
}
/** Explicit app names in this local demo produce suggestions, never authorization or automatic tool use. */
export function suggestedConnector(prompt:string,connections:AppConnection[]){
 const names=[{id:'github',pattern:/\bgithub\b/i},{id:'notion',pattern:/\bnotion\b/i},{id:'email',pattern:/\b(?:email|gmail|outlook)\b|邮件/i}]
 const match=names.find(item=>item.pattern.test(prompt)&&!connections.some(connection=>connection.definitionId===item.id&&connection.status!=='error'))
 return match?connectorDefinitions.find(item=>item.id===match.id):undefined
}

export interface CapabilitySession {
 memberDrafts:Record<string,BotConfiguration>;memberQuery:string;appQuery:string;discover:boolean;
 custom:{kind:'mcp'|'api';name:string;endpoint:string};positions:Record<string,number>
}
export function capabilitySession():CapabilitySession{return {memberDrafts:{},memberQuery:'',appQuery:'',discover:false,custom:{kind:'mcp',name:'',endpoint:''},positions:{}}}
