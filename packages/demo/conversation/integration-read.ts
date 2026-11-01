/** Saved, local-only examples. No link or account access is implied by these records. */
export type IntegrationResult =
 | {kind:'mail';id:string;subject:string;from?:string;to?:string;date?:string;snippet?:string;body?:string}
 | {kind:'calendar';id:string;title:string;start?:string;end?:string;location?:string;description?:string}
export interface IntegrationReadOutput {
 kind:'integration';provider:'gmail'|'outlook-mail'|'google-calendar'|'outlook-calendar';operation:'read'|'search'
 results:IntegrationResult[];error?:string
}
export function validIntegrationRead(output:IntegrationReadOutput):boolean {
 const nonempty=(value:unknown,max:number)=>typeof value==='string'&&!!value.trim()&&value.length<=max
 const optional=(value:unknown,max:number)=>value===undefined||typeof value==='string'&&value.length<=max
 const keys=(value:object,allowed:string[])=>Object.keys(value).every(key=>allowed.includes(key))
 if(!keys(output,['kind','provider','operation','results','error'])||!['gmail','outlook-mail','google-calendar','outlook-calendar'].includes(output.provider)||!['read','search'].includes(output.operation)||!Array.isArray(output.results)||output.results.length>50||!optional(output.error,2000))return false
 const ids=new Set<string>(),mail=output.provider==='gmail'||output.provider==='outlook-mail'
 return output.results.every(result=>{
  if(!result||typeof result!=='object'||!nonempty(result.id,200)||ids.has(result.id))return false
  ids.add(result.id)
  if(result.kind==='mail')return mail&&keys(result,['kind','id','subject','from','to','date','snippet','body'])&&nonempty(result.subject,500)&&optional(result.from,500)&&optional(result.to,500)&&optional(result.date,200)&&optional(result.snippet,2000)&&optional(result.body,32000)
  if(result.kind==='calendar')return !mail&&keys(result,['kind','id','title','start','end','location','description'])&&nonempty(result.title,500)&&optional(result.start,200)&&optional(result.end,200)&&optional(result.location,500)&&optional(result.description,32000)
  return false
 })
}
/** Stable child identity within the parent event, without relying on a separator in provider IDs. */
export function integrationResultId(itemId:string,resultId:string):string{return JSON.stringify(['integration-result',itemId,resultId])}
export function integrationTitle(output:IntegrationReadOutput):string {
 const service={gmail:'Gmail', 'outlook-mail':'Outlook 邮件', 'google-calendar':'Google 日历', 'outlook-calendar':'Outlook 日历'}[output.provider]
 return (output.operation==='read'?'读取':'搜索')+service
}
export function integrationResultTitle(result:IntegrationResult):string{return result.kind==='mail'?result.subject:result.title}
export function integrationResultSubtitle(result:IntegrationResult):string {
 return result.kind==='mail'?[result.from,result.date].filter(Boolean).join(' · '):[result.start,result.end].filter(Boolean).join(' — ')
}
export function integrationResultFields(result:IntegrationResult):{label:string;value:string}[] {
 const values=result.kind==='mail'?[['发件人',result.from],['收件人',result.to],['日期',result.date],['正文',result.body??result.snippet]]:[['开始',result.start],['结束',result.end],['地点',result.location],['说明',result.description]]
 return values.flatMap(([label,value])=>value?[{label:label!,value}]:[])
}
