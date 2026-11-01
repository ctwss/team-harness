/** Discovery metadata is separate from task state and from the larger fixture bodies. */
import type {Word} from './i18n'
export const taskCategories=[
 {id:'learning',label:'categoryLearning'}, {id:'research',label:'categoryResearch'},
 {id:'writing',label:'categoryWriting'}, {id:'data',label:'categoryData'},
 {id:'development',label:'categoryDevelopment'}, {id:'operations',label:'categoryOperations'},
] as const satisfies readonly {id:string;label:Word}[]
export type TaskCategory=typeof taskCategories[number]['id']
export const showcaseCapabilities=[
 {id:'conversation',label:'capConversation'},{id:'sources',label:'capSources'},
 {id:'document',label:'capDocument'},{id:'data',label:'capData'},
 {id:'code',label:'capCode'},{id:'preview',label:'capPreview'},
 {id:'versions',label:'capVersions'},{id:'team',label:'capTeam'},
 {id:'recovery',label:'capRecovery'},{id:'review',label:'capReview'},{id:'long',label:'capLong'},
] as const satisfies readonly {id:string;label:Word}[]
export type ShowcaseCapability=typeof showcaseCapabilities[number]['id']
export const expenseReference={key:'manus-long-expense',title:'构建移动端报销审批与预算管理应用',category:'development',capabilities:['document','long']} as const satisfies {key:string;title:string;category:TaskCategory;capabilities:readonly ShowcaseCapability[]}
export const showcaseRoot=(key:string)=>'example-'+key
export function showcaseMetadata(id:string):{category:TaskCategory;capabilities:readonly ShowcaseCapability[]}|undefined {
 return id===showcaseRoot(expenseReference.key)?expenseReference:undefined
}
export interface ConversationFilters {query?:string;category?:string;capability?:string;archived?:boolean}
export function filterConversations<T extends {search:string;category?:TaskCategory;capabilities:readonly ShowcaseCapability[];archived?:boolean}>(items:T[],filters:ConversationFilters):T[]{
 const query=filters.query?.trim().toLocaleLowerCase()??''
 return items.filter(item=>item.search.includes(query)&&(!filters.category||(filters.category==='uncategorized'?!item.category:item.category===filters.category))&&(!filters.capability||item.capabilities.some(capability=>capability===filters.capability))&&(!!filters.archived)===!!item.archived)
}
