/** A captured local payment request; this model never opens or charges a provider. */
export interface PaymentRequestEvent {
 id:string;type:'payment-request';requestId:string;status:'pending'|'approved'|'denied'|'expired'|'cancelled'
 merchant:string;readOnly?:boolean
 details?:{currency:string;amountMinor:number;items:{name:string;quantity:number}[];paymentMethod?:string}
}
export type PaymentCommand={kind:'decide';decision:'approve'|'deny'}
export function validPaymentRequest(event:PaymentRequestEvent):boolean {
 const bounded=(value:unknown,max:number)=>typeof value==='string'&&value.length<=max
 if(!event||typeof event!=='object'||Object.keys(event).some(key=>!['id','type','requestId','status','merchant','readOnly','details'].includes(key))||!bounded(event.id,200)||!event.id.trim()||event.type!=='payment-request'||!bounded(event.requestId,200)||!event.requestId.trim()||!['pending','approved','denied','expired','cancelled'].includes(event.status)||!bounded(event.merchant,500)||!event.merchant.trim()||event.readOnly!==undefined&&typeof event.readOnly!=='boolean')return false
 const details=event.details
 return details===undefined||!!details&&typeof details==='object'&&Object.keys(details).every(key=>['currency','amountMinor','items','paymentMethod'].includes(key))&&/^[A-Z]{3}$/.test(details.currency)&&Number.isSafeInteger(details.amountMinor)&&details.amountMinor>=0&&details.amountMinor<=1_000_000_000_000&&Array.isArray(details.items)&&details.items.length<=20&&details.items.every(item=>!!item&&typeof item==='object'&&Object.keys(item).every(key=>['name','quantity'].includes(key))&&bounded(item.name,500)&&!!item.name.trim()&&Number.isSafeInteger(item.quantity)&&item.quantity>0&&item.quantity<=1000)&&(details.paymentMethod===undefined||bounded(details.paymentMethod,200))
}
export function paymentAmount(details:NonNullable<PaymentRequestEvent['details']>):string {
 try{const formatter=new Intl.NumberFormat(undefined,{style:'currency',currency:details.currency});return formatter.format(details.amountMinor/10**(formatter.resolvedOptions().maximumFractionDigits??2))}catch{return details.currency+' '+details.amountMinor}
}
/** Pending requests must still be the latest rendered content; settled records remain readable. */
export function paymentVisible(event:PaymentRequestEvent,laterEvents:readonly {type:string}[],laterTurn:boolean):boolean {
 return event.status!=='pending'||!laterTurn&&!laterEvents.some(item=>item.type!=='status-update')
}
export function applyPaymentCommand(event:PaymentRequestEvent,command:PaymentCommand):void {
 if(event.readOnly||event.status!=='pending'||!command||command.kind!=='decide'||Object.keys(command).some(key=>!['kind','decision'].includes(key))||!['approve','deny'].includes(command.decision))throw new Error('模拟付款请求不可操作')
 event.status=command.decision==='approve'?'approved':'denied'
}
