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
export const SHOWCASE_CATALOG_VERSION=6
export const showcaseCatalog=[
 {key:'knowledge-project',title:'团队知识库选型：从资料对比到试点决定',category:'research',capabilities:['conversation','sources','data','document','team','long']},
 {key:'business-review',title:'经营复盘：从原始数据到改进建议',category:'data',capabilities:['sources','data','code','document','versions','long']},
 {key:'release-project',title:'产品发布：从内容初稿到审核交接',category:'writing',capabilities:['document','versions','team','review','long']},
 {key:'login-project',title:'登录问题：从原理理解到排障恢复',category:'development',capabilities:['conversation','sources','code','recovery','long']},
 {key:'project',title:'亲子猜猜：从需求访谈到第二版交付',category:'development',capabilities:['sources','document','preview','versions','team','review','long']},
] as const satisfies readonly {key:string;title:string;category:TaskCategory;capabilities:readonly ShowcaseCapability[]}[]
/** Optional, locally replayed transcripts captured from the five Manus conversations. */
export const recordedLongCatalog=[
 {key:'manus-long-family',source:'family',title:'整理亲子猜猜应用需求与验收条件',category:'development',capabilities:['document','preview','long']},
 {key:'manus-long-login',source:'login',title:'先理解 OAuth 再排查登录问题',category:'development',capabilities:['code','document','long']},
 {key:'manus-long-release',source:'release',title:'撰写亲子猜猜体验发布文章初稿',category:'writing',capabilities:['document','long']},
 {key:'manus-long-business',source:'business',title:'核对数据口径并复盘10月经营表现',category:'data',capabilities:['data','document','long']},
 {key:'manus-long-knowledge',source:'knowledge',title:'梳理需求并为20人产品团队选择知识库',category:'research',capabilities:['document','long']},
] as const satisfies readonly {key:string;source:string;title:string;category:TaskCategory;capabilities:readonly ShowcaseCapability[]}[]
/** Additional recordings are opened individually and do not alter the existing rebuild. */
export const additionalRecordedCatalog=[
 {key:'manus-long-expense',source:'expense',title:'构建移动端报销审批与预算管理应用',category:'development',capabilities:['document','long']},
] as const satisfies readonly {key:string;source:string;title:string;category:TaskCategory;capabilities:readonly ShowcaseCapability[]}[]
export const legacyShowcaseCatalog=[
 {key:'oauth',title:'用生活例子解释 OAuth 登录',category:'learning',capabilities:['conversation']},
 {key:'sql',title:'理解 SQL 分组查询，继续练习',category:'learning',capabilities:['conversation','code']},
 {key:'interview',title:'模拟一次产品经理面试',category:'learning',capabilities:['conversation']},
 {key:'knowledge',title:'比较三款团队知识库工具',category:'research',capabilities:['sources','data']},
 {key:'market',title:'调研亲子学习应用的产品机会',category:'research',capabilities:['sources','document']},
 {key:'supplier',title:'根据约束筛选活动供应商',category:'research',capabilities:['sources','data','document','review']},
 {key:'travel',title:'比较两个周末旅行方案',category:'research',capabilities:['sources','conversation']},
 {key:'requirements',title:'将访谈材料整理成需求文档',category:'writing',capabilities:['sources','document']},
 {key:'article',title:'起草并修改产品发布文章',category:'writing',capabilities:['document','versions']},
 {key:'email',title:'润色一封中英文客户邮件',category:'writing',capabilities:['conversation']},
 {key:'training',title:'编写新员工培训材料',category:'writing',capabilities:['document','review']},
 {key:'funnel',title:'找出网站访问到注册的流失环节',category:'data',capabilities:['sources','data','document']},
 {key:'sales',title:'分析各渠道销售变化',category:'data',capabilities:['sources','data','document']},
 {key:'survey',title:'从满意度调查中提炼问题',category:'data',capabilities:['sources','data']},
 {key:'budget',title:'对照预算与实际支出定位差异',category:'data',capabilities:['sources','data']},
 {key:'family',title:'从想法制作亲子猜猜应用',category:'development',capabilities:['preview','versions','review']},
 {key:'site',title:'持续迭代公司官网',category:'development',capabilities:['preview','versions','long','recovery']},
 {key:'event',title:'设计活动报名页的交互原型',category:'development',capabilities:['document','review']},
 {key:'login',title:'排查手机登录按钮被遮挡',category:'development',capabilities:['code','recovery']},
 {key:'code-review',title:'审查异步请求取消逻辑',category:'development',capabilities:['code','conversation']},
 {key:'dashboard',title:'制作销售数据看板方案',category:'development',capabilities:['sources','data','document']},
 {key:'launch',title:'制订两周产品发布安排',category:'operations',capabilities:['document','review','recovery']},
 {key:'issues',title:'根据 Issue 整理本周优先级',category:'operations',capabilities:['sources','data']},
 {key:'handover',title:'汇总项目进展并交接待办',category:'operations',capabilities:['team','document']},
 {key:'project',title:'亲子猜猜：从需求访谈到第二版交付',category:'development',capabilities:['sources','document','preview','versions','team','review','long']},
] as const satisfies readonly {key:string;title:string;category:TaskCategory;capabilities:readonly ShowcaseCapability[]}[]

export type ShowcaseKey=typeof showcaseCatalog[number]['key']
export const showcaseRoot=(key:string)=>'example-'+key
const catalogById=new Map<string,{category:TaskCategory;capabilities:readonly ShowcaseCapability[]}>([...legacyShowcaseCatalog,...showcaseCatalog,...recordedLongCatalog,...additionalRecordedCatalog].map(item=>[showcaseRoot(item.key),item]))
// Old fixtures retain their original IDs, bodies, versions and shares during the additive upgrade.
const legacyCategories:Record<string,TaskCategory>={hello:'learning',explain:'learning',table:'research',code:'development',brief:'development','design-clear':'development','design-warm':'development','design-night':'development',prototype:'development','family-app':'development',website:'development',workflow:'development',annotation:'development',revision:'development',document:'writing',review:'writing',approved:'writing',failure:'development',stopped:'research',recovery:'development',file:'writing',data:'data',team:'operations',long:'development'}
export function showcaseMetadata(id:string):{category:TaskCategory;capabilities:readonly ShowcaseCapability[]}|undefined {
 const legacyKey=id.startsWith('showcase-')?id.slice(9):''
 return catalogById.get(id)??(Object.hasOwn(legacyCategories,legacyKey)?{category:legacyCategories[legacyKey],capabilities:[]}:undefined)
}
export interface ConversationFilters {query?:string;category?:string;capability?:string;archived?:boolean}
export function filterConversations<T extends {search:string;category?:TaskCategory;capabilities:readonly ShowcaseCapability[];archived?:boolean}>(items:T[],filters:ConversationFilters):T[]{
 const query=filters.query?.trim().toLocaleLowerCase()??''
 return items.filter(item=>item.search.includes(query)&&(!filters.category||(filters.category==='uncategorized'?!item.category:item.category===filters.category))&&(!filters.capability||item.capabilities.some(capability=>capability===filters.capability))&&(!!filters.archived)===!!item.archived)
}
