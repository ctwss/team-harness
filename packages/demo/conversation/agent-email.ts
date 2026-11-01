/** Recorded mail data only; no mailbox, message sending or remote attachment URL. */
export interface AgentEmailFile {id:string;name:string;size:number}
export interface AgentEmail {
 subject?:string;from?:string;to:string[];cc?:string[];sentAt?:number;bodyText?:string;bodyHtml?:string;files?:AgentEmailFile[]
}
export function sameAgentEmail(a:AgentEmail|undefined,b:AgentEmail|undefined):boolean {
 if(!a||!b)return a===b
 const sameList=(left:readonly string[]|undefined,right:readonly string[]|undefined)=>left===right||!!left&&!!right&&left.length===right.length&&left.every((item,index)=>item===right[index])
 const files=a.files===b.files||!!a.files&&!!b.files&&a.files.length===b.files.length&&a.files.every((file,index)=>{const other=b.files?.[index];return !!other&&file.id===other.id&&file.name===other.name&&file.size===other.size})
 return a.subject===b.subject&&a.from===b.from&&sameList(a.to,b.to)&&sameList(a.cc,b.cc)&&a.sentAt===b.sentAt&&a.bodyText===b.bodyText&&a.bodyHtml===b.bodyHtml&&files
}
const bounded=(value:unknown,max:number)=>typeof value==='string'&&value.length<=max
export function validAgentEmail(value:unknown):value is AgentEmail {
 if(!value||typeof value!=='object'||Array.isArray(value))return false
 const mail=value as AgentEmail
 if(Object.keys(mail).some(key=>!['subject','from','to','cc','sentAt','bodyText','bodyHtml','files'].includes(key)))return false
 if(mail.subject!==undefined&&!bounded(mail.subject,1000)||mail.from!==undefined&&!bounded(mail.from,1000)||!Array.isArray(mail.to)||mail.to.length>50||mail.to.some(item=>!bounded(item,1000))||mail.cc!==undefined&&(!Array.isArray(mail.cc)||mail.cc.length>50||mail.cc.some(item=>!bounded(item,1000)))||mail.sentAt!==undefined&&(!Number.isFinite(mail.sentAt)||mail.sentAt<0||mail.sentAt>8640000000000000)||mail.bodyText!==undefined&&!bounded(mail.bodyText,32000)||mail.bodyHtml!==undefined&&!bounded(mail.bodyHtml,32000))return false
 if(mail.files!==undefined){
  if(!Array.isArray(mail.files)||mail.files.length>50)return false
  const ids=new Set<string>()
  for(const file of mail.files){if(!file||typeof file!=='object'||Array.isArray(file)||Object.keys(file).some(key=>!['id','name','size'].includes(key))||!bounded(file.id,200)||!file.id||ids.has(file.id)||!bounded(file.name,255)||!file.name||!Number.isFinite(file.size)||file.size<0||file.size>20*1024*1024)return false;ids.add(file.id)}
 }
 return true
}
export function agentEmailTimestamp(value:number|undefined):number|undefined{return value?value<1000000000000?value*1000:value:undefined}
export function agentEmailDate(value:number|undefined):string|undefined {
 const timestamp=agentEmailTimestamp(value)
 return timestamp===undefined?undefined:new Intl.DateTimeFormat('zh-CN',{dateStyle:'medium',timeStyle:'short'}).format(timestamp)
}
