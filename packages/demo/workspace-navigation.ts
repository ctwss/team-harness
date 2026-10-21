/** Navigation describes locations; it never owns business or execution state. */
import type {Page,Task,Snapshot} from './model'
import {conversationScopes,conversationMembers,latestTask,taskActivityAt,messageScope,WORKSPACE_CONVERSATION,type ConversationData,type Author} from './collaboration'
import {text} from './i18n'
import {showcaseMetadata,showcaseCatalog,showcaseRoot,taskCategories,showcaseCapabilities,type TaskCategory,type ShowcaseCapability} from './showcase-catalog'
import {hiddenDefaultConversations,retiredDefaultRoots} from './showcase-visibility'
import {plainSummary} from './turn-navigation'
export const routePages:Page[]=['overview','inbox','team','tasks','machines','infrastructure','artifacts','activity','settings','customize','task','share']
export const primaryNavigation=[{page:'tasks',label:'tasks',icon:'tasks'},{page:'artifacts',label:'artifacts',icon:'artifacts'}] as const
export const customizeSections=[{id:'bots',icon:'team',label:'botsLabel',page:'team'},{id:'connectors',icon:'cable',label:'connectors',page:'customize'},{id:'environments',icon:'machines',label:'runtimeEnvironment',page:'machines'}] as const
export type CustomizeSection=typeof customizeSections[number]['id']
export function customizeSection(page:Page,section?:string):CustomizeSection {
 if(page==='machines')return 'environments'
 if(page==='infrastructure'||section==='resources')return 'environments'
 return customizeSections.find(item=>item.id===section)?.id??'bots'
}
export function isCustomizePage(page:Page){return ['customize','team','machines','infrastructure'].includes(page)}
export function navigationTitle(page:Page){return page==='overview'?'newTask':page==='task'||page==='activity'?'tasks':page==='share'?'shareTitle':isCustomizePage(page)?'customize':page}
export interface ConversationSummary {id:string;latestId:string;title:string;summary:string;task?:Task;updated:number;search:string;members:Author[];category?:TaskCategory;capabilities:readonly ShowcaseCapability[];example:boolean;pinned?:boolean;favorite?:boolean;archived?:boolean;done?:boolean;unread?:boolean}
const currentShowcases=new Set(showcaseCatalog.map(entry=>showcaseRoot(entry.key)))
const retiredShowcases=new Set(retiredDefaultRoots)
/** Retired demos remain searchable, but edits or drafts never restore them to the sidebar. */
export function recentConversations(items:readonly ConversationSummary[],includeArchived=false):ConversationSummary[]{
 return items.filter(item=>!retiredShowcases.has(item.id)&&(includeArchived||!item.archived)&&(!item.example||currentShowcases.has(item.id)))
}
/** One list for execution conversations and discussions, with legacy ancestry retained. */
export function conversationList(data:ConversationData&Partial<Snapshot>,preserve:readonly string[]=[]):ConversationSummary[]{
 const scopes=conversationScopes(data.tasks),groups=new Map<string,Task[]>()
 for(const task of data.tasks){const scope=scopes.get(task.id)!;const group=groups.get(scope)??[];group.push(task);groups.set(scope,group)}
 for(const conversation of data.conversations??[])if(!groups.has(conversation.id))groups.set(conversation.id,[])
 const messagesByScope=new Map<string,NonNullable<ConversationData['messages']>>()
 for(const message of data.messages??[]){const scope=messageScope(data,message,scopes),group=messagesByScope.get(scope)??[];group.push(message);messagesByScope.set(scope,group);if(!groups.has(scope))groups.set(scope,[])}
 const hidden=hiddenDefaultConversations(data,preserve)
 return [...groups].filter(([id])=>!hidden.has(id)).map(([id,turns])=>{
  const first=turns.find(task=>task.id===id)??turns[turns.length-1],latest=latestTask(turns)
  const record=data.conversations?.find(c=>c.id===id),messages=messagesByScope.get(id)??[]
  const lastMessage=messages.reduce<(typeof messages)[number]|undefined>((a,b)=>!a||b.created>=a.created?b:a,undefined)
  const title=record?.title??(id===WORKSPACE_CONVERSATION?text('workspaceDiscussion'):first?.title??messages[0]?.content.slice(0,60)??text('tasks'))
  const summary=lastMessage&&(!latest||lastMessage.created>taskActivityAt(latest))?lastMessage.content:latest?.answer||latest?.prompt||lastMessage?.content||''
  const metadata=showcaseMetadata(id)
  const classification=metadata?[text(taskCategories.find(c=>c.id===metadata.category)!.label),...metadata.capabilities.map(id=>text(showcaseCapabilities.find(c=>c.id===id)!.label))]:[]
  return {category:metadata?.category,capabilities:metadata?.capabilities??[],example:!!metadata,id,latestId:latest?.id??id,title,summary:plainSummary(summary),task:latest,updated:Math.max(0,...turns.map(taskActivityAt),...messages.map(m=>m.created)),search:[title,...classification,...turns.map(turn=>turn.prompt),...messages.map(m=>m.content)].join(' ').toLocaleLowerCase(),members:conversationMembers(data,id),pinned:record?.pinned===true,favorite:record?.favorite===true,archived:record?.archived===true,done:record?.done===true,unread:record?.unread===true}
 }).sort((a,b)=>(b.pinned?1:0)-(a.pinned?1:0)||b.updated-a.updated||a.id.localeCompare(b.id))
}
