/** Hide only exact, untouched retired presets. Storage and direct object access stay intact. */
import type {Snapshot} from './model'
import {seed} from './seed'
import {appendLegacyShowcases} from './showcase-legacy'
import {legacyShowcaseCatalog} from './showcase-catalog'
import {conversationScopes,messageScope,WORKSPACE_CONVERSATION,type ConversationData} from './collaboration'

type HistoryData=ConversationData&Partial<Pick<Snapshot,'showcaseCatalogVersion'|'conversationWork'|'artifacts'|'shares'|'feedback'>>
export const retiredDefaultRoots=['task-demo',WORKSPACE_CONVERSATION,...legacyShowcaseCatalog.filter(entry=>entry.key!=='project').map(entry=>'example-'+entry.key)]
let canonical:Map<string,string>|undefined
const cache=new WeakMap<object,ReadonlySet<string>>()
/** Normalize only fixture clock offsets; all content, relationships and unknown fields participate. */
function stable(value:unknown,origin:number,key=''):unknown {
 if(typeof value==='number'&&['started','created','at'].includes(key))return value-origin
 if(Array.isArray(value))return value.map(item=>stable(item,origin))
 if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).filter(([,item])=>item!==undefined).sort(([a],[b])=>a.localeCompare(b)).map(([name,item])=>[name,stable(item,origin,name)]))
 return value
}
function records(data:HistoryData):Map<string,string>{
 const scopes=conversationScopes(data.tasks),result=new Map<string,string>()
 for(const root of retiredDefaultRoots){
  const tasks=data.tasks.filter(task=>scopes.get(task.id)===root),artifactIds=new Set((data.artifacts??[]).filter(artifact=>scopes.get(artifact.taskId)===root).map(artifact=>artifact.id))
  const group={tasks,conversations:(data.conversations??[]).filter(item=>item.id===root),work:(data.conversationWork??[]).filter(item=>item.rootTaskId===root),artifacts:(data.artifacts??[]).filter(item=>artifactIds.has(item.id)),shares:(data.shares??[]).filter(item=>artifactIds.has(item.artifact.id)||scopes.get(item.artifact.taskId)===root),feedback:(data.feedback??[]).filter(item=>artifactIds.has(item.artifactId)),messages:(data.messages??[]).filter(item=>messageScope(data,item,scopes)===root)}
  for(const items of Object.values(group))items.sort((a,b)=>('id' in a?String(a.id):'').localeCompare('id' in b?String(b.id):''))
  result.set(root,JSON.stringify(stable(group,tasks.find(task=>task.id===root)?.started??0)))
 }
 return result
}
function untouched(data:HistoryData):ReadonlySet<string>{
 if((data.showcaseCatalogVersion??0)<4||!data.artifacts||!data.shares||!data.feedback||!data.conversationWork||!data.messages)return new Set()
 const cached=cache.get(data);if(cached)return cached
 if(!canonical){const old=seed();appendLegacyShowcases(old,1800000000000);canonical=records(old)}
 const actual=records(data),hidden=new Set(retiredDefaultRoots.filter(root=>actual.get(root)===canonical!.get(root)))
 cache.set(data,hidden);return hidden
}
export function hiddenDefaultConversations(data:HistoryData,preserve:readonly string[]=[]):ReadonlySet<string>{
 const hidden=untouched(data)
 if(!preserve.length)return hidden
 const scopes=conversationScopes(data.tasks),protectedRoots=new Set(preserve.map(id=>scopes.get(id)??id))
 return new Set([...hidden].filter(root=>!protectedRoots.has(root)))
}
export function visibleArtifacts(data:Snapshot,preserve:readonly string[]=[]){
 const hidden=hiddenDefaultConversations(data,preserve),scopes=conversationScopes(data.tasks)
 return data.artifacts.filter(artifact=>!hidden.has(scopes.get(artifact.taskId)??artifact.taskId))
}
