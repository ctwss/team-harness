import type {WorkTraceItem} from '../model'
import type {IconName} from '../icons'

const sources=['browser','webpage_extract','search','search_scholar','terminal','text_editor','media_viewer','search_image','gmail','webdev','meta_marketing','meta_creators','switch_device','agent','workflow','mcp'] as const
export type RecordedToolSource=typeof sources[number]
export interface ToolPresentation {
 source:RecordedToolSource;operation?:'browser_console_exec'|'browser_console_view'|'browser_save_image'|'visualization';fromOwnBrowser?:boolean;detailAvailable?:boolean;readOnly?:boolean
 approval?:{state:'reviewing'|'allowed'|'denied'|'review_failed';reason?:string}
}
type ToolItem=Extract<WorkTraceItem,{type:'tool'}>
export function validToolPresentation(value:unknown):value is ToolPresentation {
 if(!value||typeof value!=='object'||Array.isArray(value))return false
 const data=value as ToolPresentation
 if(!sources.includes(data.source)||data.fromOwnBrowser!==undefined&&(typeof data.fromOwnBrowser!=='boolean'||data.source!=='browser')||data.detailAvailable!==undefined&&typeof data.detailAvailable!=='boolean'||data.readOnly!==undefined&&typeof data.readOnly!=='boolean')return false
 if(data.operation!==undefined&&(!(data.source==='browser'&&['browser_console_exec','browser_console_view','browser_save_image'].includes(data.operation))&&!(data.source==='mcp'&&data.operation==='visualization')))return false
 const approval=data.approval
 return approval===undefined||!!approval&&typeof approval==='object'&&!Array.isArray(approval)&&['reviewing','allowed','denied','review_failed'].includes(approval.state)&&(approval.reason===undefined||typeof approval.reason==='string'&&approval.reason.length<=2000)
}
/** Legacy events keep their existing affordance; recorded source flags take precedence. */
export function toolCanOpen(item:ToolItem):boolean {
 const data=item.presentation
 if(!data)return true
 if((data.source==='agent'||data.source==='workflow'||data.source==='webdev')&&data.readOnly)return false
 if(data.source==='webdev'&&item.status==='failed')return false
 if(data.detailAvailable!==undefined)return data.detailAvailable||item.status==='failed'
 return item.status==='failed'||!!item.output||!!item.resources||data.source==='agent'||data.source==='workflow'
}
export function sourceToolIcon(item:ToolItem):IconName|undefined {
 const data=item.presentation
 if(!data)return
 if(data.source==='browser')return data.fromOwnBrowser?'machines':data.operation==='browser_console_exec'?'terminal':data.operation==='browser_console_view'?'search':data.operation==='browser_save_image'?'image':'browser'
 if(data.source==='webpage_extract')return 'browser'
 if(data.source==='search')return 'search'
 if(data.source==='search_scholar')return 'bookOpen'
 if(data.source==='terminal')return 'terminal'
 if(data.source==='text_editor')return 'edit'
 if(data.source==='media_viewer'||data.source==='search_image')return 'image'
 if(data.source==='gmail')return 'mail'
 if(data.source==='webdev')return 'build'
 if(data.source==='meta_marketing'||data.source==='meta_creators')return 'sparkles'
 if(data.source==='switch_device')return 'machines'
 if(data.source==='agent'||data.source==='workflow')return 'subagents'
 return data.operation==='visualization'?'artifacts':'cable'
}
export function toolApprovalLabel(item:ToolItem):'toolReviewing'|'toolAllowed'|'toolDenied'|'toolReviewFailed'|undefined {
 const state=item.presentation?.approval?.state
 return state==='reviewing'?'toolReviewing':state==='allowed'?'toolAllowed':state==='denied'?'toolDenied':state==='review_failed'?'toolReviewFailed':undefined
}
export function toolShowsActivity(item:ToolItem,groupState:string):boolean {
 const approval=item.presentation?.approval?.state
 return item.status==='running'&&groupState==='running'&&approval!=='denied'&&approval!=='review_failed'
}
export function toolDisplayStatus(item:ToolItem,groupState:string):string {
 const approval=item.presentation?.approval?.state
 return approval==='denied'||approval==='review_failed'?approval:item.status==='running'?groupState:item.status
}
