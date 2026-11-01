import {text,type Word} from '../i18n'

/** Recorded advertising results and account selections. No external account is accessed. */
export type MarketingAction='get_ad_accounts'|'get_campaigns'|'get_adsets'|'get_ads'|'get_insights'|'get_object'|'get_recommendations'
export interface MarketingAccount {id:string;name:string}
export interface MarketingResult {id:string;name:string;currency?:string;effectiveStatus?:string;status?:string;spend?:string;clicks?:string;impressions?:string;ctr?:string;type?:string;body?:string}
export interface MarketingEvent {
 id:string;type:'marketing';actionId:string;action:MarketingAction;status:'running'|'succeeded'|'failed';name?:string;fromAccount?:string;objectType?:'ad_account'|'campaign'|'adset'|'ad';error?:string;owner:boolean;readOnly?:boolean;
 selection?:{accounts:MarketingAccount[];selectedIds:string[];confirmed:boolean};results:MarketingResult[]
}
export type MarketingCommand={kind:'confirm';selectedIds:string[]}
const actionWords:Record<MarketingAction,Word>={get_ad_accounts:'marketingAccounts',get_campaigns:'marketingCampaigns',get_adsets:'marketingAdsets',get_ads:'marketingAds',get_insights:'marketingInsights',get_object:'marketingObject',get_recommendations:'marketingRecommendations'}
export function marketingTitle(event:MarketingEvent):string {
 if(event.selection)return event.selection.confirmed?text('marketingSelected').replace('{count}',String(event.selection.selectedIds.length)):text('marketingSelect')
 const objectWords:Record<NonNullable<MarketingEvent['objectType']>,Word>={ad_account:'marketingAccounts',campaign:'marketingCampaigns',adset:'marketingAdsets',ad:'marketingAds'}
 return text(event.action==='get_object'&&event.objectType?objectWords[event.objectType]:actionWords[event.action])+(event.name?' · '+event.name:'')
}
export function marketingResultDetail(action:MarketingAction,result:MarketingResult):string {
 if(action==='get_ad_accounts')return result.currency??''
 if(action==='get_campaigns'||action==='get_adsets'||action==='get_ads')return result.effectiveStatus??''
 if(action==='get_object')return result.currency??result.effectiveStatus??result.status??''
 if(action==='get_recommendations')return result.body??''
 if(action==='get_insights')return ([['marketingSpend',result.spend],['marketingClicks',result.clicks],['marketingImpressions',result.impressions],['marketingCtr',result.ctr]] as [Word,string|undefined][]).filter(([,value])=>value!==undefined&&value!=='').map(([label,value])=>text(label)+': '+value).join(' · ')
 return ''
}
const named=(value:unknown,max:number)=>typeof value==='string'&&!!value.trim()&&value.length<=max
const optional=(value:unknown,max:number)=>value===undefined||typeof value==='string'&&value.length<=max
const keys=(value:object,allowed:string[])=>Object.keys(value).every(key=>allowed.includes(key))
const unique=(ids:string[])=>new Set(ids).size===ids.length
export function validMarketing(event:MarketingEvent):boolean {
 if(!event||typeof event!=='object'||!keys(event,['id','type','actionId','action','status','name','fromAccount','objectType','error','owner','readOnly','selection','results'])||!named(event.id,200)||event.type!=='marketing'||!named(event.actionId,200)||!['get_ad_accounts','get_campaigns','get_adsets','get_ads','get_insights','get_object','get_recommendations'].includes(event.action)||!['running','succeeded','failed'].includes(event.status)||!optional(event.name,500)||!optional(event.fromAccount,500)||!optional(event.error,2000)||event.objectType!==undefined&&!['ad_account','campaign','adset','ad'].includes(event.objectType)||typeof event.owner!=='boolean'||event.readOnly!==undefined&&typeof event.readOnly!=='boolean'||!Array.isArray(event.results)||event.results.length>200||event.action==='get_object'&&event.results.length>1)return false
 const selection=event.selection
 if(selection!==undefined){
  if(!selection||typeof selection!=='object'||!keys(selection,['accounts','selectedIds','confirmed'])||event.action!=='get_ad_accounts'||!Array.isArray(selection.accounts)||selection.accounts.length>300||!Array.isArray(selection.selectedIds)||selection.selectedIds.length>100||!unique(selection.selectedIds)||typeof selection.confirmed!=='boolean')return false
  if(selection.accounts.some(account=>!account||typeof account!=='object'||!keys(account,['id','name'])||!named(account.id,200)||!named(account.name,500))||!unique(selection.accounts.map(account=>account.id))||selection.selectedIds.some(id=>!selection.accounts.some(account=>account.id===id))||selection.confirmed&&!selection.selectedIds.length)return false
 }
 if(event.results.some(result=>!result||typeof result!=='object'||!keys(result,['id','name','currency','effectiveStatus','status','spend','clicks','impressions','ctr','type','body'])||!named(result.id,200)||!named(result.name,500)||!optional(result.currency,100)||!optional(result.effectiveStatus,200)||!optional(result.status,200)||!optional(result.spend,200)||!optional(result.clicks,200)||!optional(result.impressions,200)||!optional(result.ctr,200)||!optional(result.type,200)||!optional(result.body,2000))||!unique(event.results.map(result=>result.id)))return false
 return true
}
export function marketingActionable(event:MarketingEvent,later:readonly {type:string;actionId?:string}[]):boolean {
 return !!event.selection&&!event.selection.confirmed&&event.owner&&!event.readOnly&&!event.error&&event.status!=='failed'&&!later.some(item=>item.type==='marketing'&&item.actionId!==event.actionId)
}
export function applyMarketingCommand(event:MarketingEvent,command:MarketingCommand):void {
 if(!marketingActionable(event,[])||!command||typeof command!=='object'||command.kind!=='confirm'||!keys(command,['kind','selectedIds'])||!Array.isArray(command.selectedIds)||!command.selectedIds.length||command.selectedIds.length>100||!unique(command.selectedIds)||command.selectedIds.some(id=>!event.selection!.accounts.some(account=>account.id===id)))throw new Error('模拟广告账号选择不可操作')
 event.selection!.selectedIds=[...command.selectedIds];event.selection!.confirmed=true
}
