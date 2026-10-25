import type {Word} from './i18n'
import type {IconName} from './icons'
import {capabilitySections,type CapabilitySection} from './capabilities'

/** Shared view definitions; clients register rendering and retain their existing state owner. */
export type SettingsViewKind='general'|'appearance'|'shortcuts'|'capabilities'|'demo'|'about'
export interface SettingsPage {
 view:SettingsViewKind
 key:Word
 group:Word
 icon:IconName
 capability?:CapabilitySection
 targets:readonly Word[]
}
export const settingsPages:readonly SettingsPage[]=[
 {key:'generalSettings',view:'general',group:'settingsGroupAccount',icon:'sliders',targets:['spaceInfo','account','workspaceName']},
 {key:'theme',view:'appearance',group:'settingsGroupPreferences',icon:'palette',targets:['light','dark']},
 {key:'shortcuts',view:'shortcuts',group:'settingsGroupPreferences',icon:'keyboard',targets:['searchShortcut','submitShortcut','newlineShortcut','closeShortcut']},
 ...capabilitySections.map(item=>({key:item.label,view:'capabilities' as const,group:'assistantCapabilities' as const,icon:item.icon,capability:item.id,targets:[]})),
 {key:'demoData',view:'demo',group:'settingsGroupMore',icon:'inbox',targets:['failScenario','emptyScenario','reset']},
 {key:'about',view:'about',group:'settingsGroupMore',icon:'info',targets:['disclaimer','localOnly']},
]
export const settingsGroups:readonly Word[]=['settingsGroupAccount','settingsGroupPreferences','assistantCapabilities','settingsGroupMore']
export function capabilitySettingsKey(section:CapabilitySection):Word {
 return capabilitySections.find(item=>item.id===section)!.label
}
export interface SettingsMatch {page:SettingsPage;target:Word;title:string}
export function searchSettings(query:string,t:(key:Word)=>string):SettingsMatch[] {
 const terms=query.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean)
 if(!terms.length)return []
 return settingsPages.flatMap(page=>[page.key,...page.targets].flatMap(target=>{
  const label=[target,t(target),...(target===page.key?[page.capability??'']:[])].join(' ').toLocaleLowerCase()
  return terms.every(term=>label.includes(term))?[{page,target,title:t(target)}]:[]
 }))
}
export interface SettingsLocation {root:Word;depth:number}
export type SettingsChildView='connectorDetail'|'connectorAdd'|'memberEditor'|'environmentDetail'|'resources'
const childViews:Record<CapabilitySection,(id:string)=>SettingsChildView>={
 connectors:id=>id==='add'?'connectorAdd':'connectorDetail',
 bots:()=> 'memberEditor',
 environments:id=>id==='resources'?'resources':'environmentDetail',
}
export function resolveSettingsView(key:Word,id='') {
 const page=settingsPages.find(item=>item.key===key)
 if(!page)throw new Error('Unknown settings view: '+key)
 const child=id&&page.capability?childViews[page.capability](id):undefined
 return {page,view:child??page.view,root:page.key,parent:child?page.key:undefined,depth:child?1:0,objectId:child?id:''}
}
