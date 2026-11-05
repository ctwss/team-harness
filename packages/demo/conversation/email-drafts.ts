import {validateAttachments,validateReadyAttachments,type ChatAttachment} from '../attachments'

/** A draft records local examples only; no external mailbox is contacted. */
export interface EmailDraft {
 id:string;status:'editing'|'cancelled'|'saved'|'sent'|'failed'
 to:string;cc:string;bcc:string;subject:string;body:string;attachments:ChatAttachment[];error?:string
}
export interface EmailDraftEvent {id:string;type:'email-drafts';provider:'gmail'|'outlook-mail';accountName?:string;drafts:EmailDraft[]}
export type EmailDraftCommand={kind:'edit';patch:Partial<Pick<EmailDraft,'to'|'cc'|'bcc'|'subject'|'body'|'attachments'>>}|{kind:'decide';decision:'cancel'|'draft'|'send'}
export type EmailDraftHandler=(eventId:string,draftId:string,command:EmailDraftCommand)=>Promise<boolean|undefined>
const fields=new Set(['id','status','to','cc','bcc','subject','body','attachments','error'])
const eventFields=new Set(['id','type','provider','accountName','drafts'])
const patchFields=new Set(['to','cc','bcc','subject','body','attachments'])
/** Simulated local upload cadence shared by both clients; no network is involved. */
export const EMAIL_UPLOAD_INTERVAL=1000
export const EMAIL_UPLOAD_STEP=25
export function validEmailDraftEvent(value:EmailDraftEvent):boolean {
 const bounded=(item:unknown,max:number)=>typeof item==='string'&&item.length<=max
 if(!value||typeof value!=='object'||Object.keys(value).some(key=>!eventFields.has(key))||!['gmail','outlook-mail'].includes(value.provider)||value.accountName!==undefined&&!bounded(value.accountName,200)||!Array.isArray(value.drafts)||value.drafts.length>20)return false
 const ids=new Set<string>()
 return value.drafts.every(draft=>{
  if(!draft||typeof draft!=='object'||Object.keys(draft).some(key=>!fields.has(key))||!bounded(draft.id,200)||!draft.id||ids.has(draft.id)||!['editing','cancelled','saved','sent','failed'].includes(draft.status)||!bounded(draft.to,2000)||!bounded(draft.cc,2000)||!bounded(draft.bcc,2000)||!bounded(draft.subject,500)||!bounded(draft.body,32000)||draft.error!==undefined&&(!bounded(draft.error,2000)||draft.status!=='failed'))return false
  ids.add(draft.id)
  try{
   /** Editing and saved drafts may still hold in-progress local uploads; only a sent draft must be ready. */
   validateAttachments(draft.attachments)
   if(draft.status==='sent')validateReadyAttachments(draft.attachments)
   return true
  }catch{return false}
 })
}
/** Commands may alter only the selected, still-editable local draft. */
export function applyEmailDraftCommand(event:EmailDraftEvent,draftId:string,command:EmailDraftCommand):void {
 const draft=event.drafts.find(item=>item.id===draftId)
 if(!draft||draft.status!=='editing'||!command||typeof command!=='object')throw new Error('模拟草稿已结束')
 const next={...draft}
 if(command.kind==='edit'){
  if(!command.patch||typeof command.patch!=='object'||Object.keys(command.patch).some(key=>!patchFields.has(key)))throw new Error('无效的模拟草稿')
  Object.assign(next,command.patch)
 }else if(command.kind==='decide'){
  if(!['cancel','draft','send'].includes(command.decision))throw new Error('无效的模拟操作')
  if(command.decision==='send')validateReadyAttachments(next.attachments)
  next.status=command.decision==='cancel'?'cancelled':command.decision==='draft'?'saved':'sent'
 }else throw new Error('无效的模拟操作')
 if(!validEmailDraftEvent({...event,drafts:event.drafts.map(item=>item.id===draftId?next:item)}))throw new Error('无效的模拟草稿')
 Object.assign(draft,next)
}
export function emailAttachmentCounts(files:ChatAttachment[]):{uploading:number;failed:number;pending:number} {
 let uploading=0,failed=0
 for(const file of files){
  if(file.upload?.status==='uploading')uploading++
  else if(file.upload?.status==='error')failed++
 }
 return {uploading,failed,pending:uploading+failed}
}
export function emailDraftSendable(draft:Pick<EmailDraft,'attachments'>):boolean {
 return emailAttachmentCounts(draft.attachments).pending===0
}
/** Returns the next simulated upload step, or undefined when the file is not uploading. */
export function advanceEmailUpload(file:ChatAttachment):ChatAttachment|undefined {
 if(file.upload?.status!=='uploading')return undefined
 const progress=Math.min(100,(file.upload.progress??0)+EMAIL_UPLOAD_STEP)
 return progress>=100?{...file,upload:undefined}:{...file,upload:{status:'uploading',progress}}
}
export function advanceEmailUploads(files:ChatAttachment[]):ChatAttachment[]|undefined {
 let changed=false
 const next=files.map(file=>{const advanced=advanceEmailUpload(file);if(!advanced)return file;changed=true;return advanced})
 return changed?next:undefined
}
export function retryEmailUpload(file:ChatAttachment):ChatAttachment {
 return file.upload?.status==='error'?{...file,upload:{status:'uploading',progress:0}}:file
}
