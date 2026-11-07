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
type ShowcaseReference={key:string;title:string;category:TaskCategory;capabilities:readonly ShowcaseCapability[]}
export const expenseReference={key:'manus-long-expense',title:'构建移动端报销审批与预算管理应用',category:'development',capabilities:['document','long']} as const satisfies ShowcaseReference
export const travelWeekReference={key:'manus-travel-week',title:'规划出差行程并整理周会纪要',category:'operations',capabilities:['conversation','sources','data']} as const satisfies ShowcaseReference
export const customerEmailReference={key:'manus-customer-email',title:'跟进客户邮件并检查连接状态',category:'operations',capabilities:['conversation','sources']} as const satisfies ShowcaseReference
export const quarterReviewReference={key:'manus-quarter-review',title:'季度数据复盘并交付演示文稿',category:'data',capabilities:['data','document','versions']} as const satisfies ShowcaseReference
export const teamReviewReference={key:'manus-team-review',title:'组织团队协作评审并输出结论',category:'development',capabilities:['team','review','document']} as const satisfies ShowcaseReference
export const launchSettlementReference={key:'manus-launch-settlement',title:'上线结算审核与社媒发布准备',category:'operations',capabilities:['review','document','team']} as const satisfies ShowcaseReference
export const collaborationAuthReference={key:'manus-collaboration-auth',title:'协作授权与运行模式走查',category:'operations',capabilities:['team','review','conversation']} as const satisfies ShowcaseReference
export const parallelResearchReference={key:'manus-parallel-research',title:'并行核对四个市场的发布窗口',category:'research',capabilities:['data','review','sources']} as const satisfies ShowcaseReference
/** Seeded in this order; the flagship expense replay stays the most recent conversation. */
export const showcaseReferences=[travelWeekReference,customerEmailReference,quarterReviewReference,teamReviewReference,launchSettlementReference,collaborationAuthReference,parallelResearchReference,expenseReference] as const satisfies readonly ShowcaseReference[]
export const showcaseRoot=(key:string)=>'example-'+key
const catalogById=new Map<string,ShowcaseReference>(showcaseReferences.map(item=>[showcaseRoot(item.key),item]))
export function showcaseMetadata(id:string):{category:TaskCategory;capabilities:readonly ShowcaseCapability[]}|undefined {
 return catalogById.get(id)
}
export interface ConversationFilters {query?:string;category?:string;capability?:string;archived?:boolean}
export function filterConversations<T extends {search:string;category?:TaskCategory;capabilities:readonly ShowcaseCapability[];archived?:boolean}>(items:T[],filters:ConversationFilters):T[]{
 const query=filters.query?.trim().toLocaleLowerCase()??''
 return items.filter(item=>item.search.includes(query)&&(!filters.category||(filters.category==='uncategorized'?!item.category:item.category===filters.category))&&(!filters.capability||item.capabilities.some(capability=>capability===filters.capability))&&(!!filters.archived)===!!item.archived)
}
