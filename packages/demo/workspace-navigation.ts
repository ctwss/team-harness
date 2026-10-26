import {taskActivity} from './conversation/presentation'
/** Navigation describes locations; it never owns business or execution state. */
import type {Page,Task,Snapshot} from './model'
import {conversationInfo,conversationScopes,conversationMembers,latestTask,taskActivityAt,messageScope,WORKSPACE_CONVERSATION,type ConversationData,type Author} from './collaboration'
import {text} from './i18n'
import {showcaseMetadata,showcaseCatalog,showcaseRoot,taskCategories,showcaseCapabilities,type TaskCategory,type ShowcaseCapability} from './showcase-catalog'
import {hiddenDefaultConversations,retiredDefaultRoots} from './showcase-visibility'
import {plainSummary} from './turn-navigation'
export const routePages:Page[]=['overview','inbox','team','tasks','machines','infrastructure','artifacts','activity','settings','customize','task','share']
export const primaryNavigation=[{page:'artifacts',label:'artifacts',icon:'artifacts'}] as const
export const customizeSections=[{id:'connectors',icon:'cable',label:'capabilityApps',page:'customize'},{id:'bots',icon:'team',label:'capabilityMembers',page:'team'},{id:'environments',icon:'machines',label:'runtimeEnvironment',page:'machines'}] as const
export type CustomizeSection=typeof customizeSections[number]['id']
export function customizeSection(page:Page,section?:string):CustomizeSection {
 if(page==='team')return 'bots'
 if(page==='machines')return 'environments'
 if(page==='infrastructure'||section==='resources')return 'environments'
 return customizeSections.find(item=>item.id===section)?.id??'connectors'
}
export function isCustomizePage(page:Page){return ['customize','team','machines','infrastructure'].includes(page)}
export function navigationTitle(page:Page){return page==='overview'?'newTask':page==='task'||page==='activity'?'tasks':page==='share'?'shareTitle':isCustomizePage(page)?'assistantCapabilities':page}
export function taskListIcon(task?:Task):'build'|'browser'|'tasks'|'search'|'activity'|'team' {
 if(task?.development)return 'build'
 if(task?.output)return task.output==='document'?'tasks':'browser'
 if(task?.workTrace?.groups.some(group=>group.items.some(item=>item.type==='tool'&&item.tool==='browser'&&item.output?.kind==='browser'&&item.output.query)))return 'search'
 return task?.delegations?.length?'team':task?.chatOnly?'activity':'tasks'
}
export interface ConversationSummary {icon:ReturnType<typeof taskListIcon>;activity?:ReturnType<typeof taskActivity>['state'];id:string;latestId:string;title:string;summary:string;task?:Task;updated:number;search:string;members:Author[];category?:TaskCategory;capabilities:readonly ShowcaseCapability[];example:boolean;pinned?:boolean;favorite?:boolean;archived?:boolean;done?:boolean;unread?:boolean}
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
  const identity=[...turns].sort((a,b)=>a.started-b.started).find(task=>task.output||task.development)??first??latest
  return {icon:taskListIcon(identity),activity:latest?taskActivity(latest).state:undefined,category:metadata?.category,capabilities:metadata?.capabilities??[],example:!!metadata,id,latestId:latest?.id??id,title,summary:plainSummary(summary),task:latest,updated:Math.max(0,...turns.map(taskActivityAt),...messages.map(m=>m.created)),search:[title,...classification,...turns.map(turn=>turn.prompt),...messages.map(m=>m.content)].join(' ').toLocaleLowerCase(),members:conversationMembers(data,id),pinned:record?.pinned===true,favorite:record?.favorite===true,archived:record?.archived===true,done:record?.done===true,unread:record?.unread===true}
 }).sort((a,b)=>(b.pinned?1:0)-(a.pinned?1:0)||b.updated-a.updated||a.id.localeCompare(b.id))
}

/** Header and recent-list menus share the same available conversation actions. */
export function conversationActionOptions(data:Snapshot,id:string){
 const record=conversationInfo(data,id)
 return [
  {id:'rename',label:text('renameTask')},
  {id:record?.pinned?'unpin':'pin',label:text(record?.pinned?'unpinTask':'pinTask')},
  {id:record?.favorite?'unfavorite':'favorite',label:text(record?.favorite?'unfavoriteTask':'favoriteTask')},
  {id:record?.done?'active':'done',label:text(record?.done?'markActive':'markDone')},
  {id:record?.unread?'read':'unread',label:text(record?.unread?'markRead':'markUnread')},
  {id:record?.archived?'unarchive':'archive',label:text(record?.archived?'unarchiveTask':'archiveTask')},
  {id:'copy-link',label:text('copyTaskLink')},
 ]
}
