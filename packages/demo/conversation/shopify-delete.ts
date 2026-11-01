/** A recorded mock delete confirmation; no store or product is modified. */
export interface ShopifyDeleteEvent {id:string;type:'shopify-delete';actionId:string;operation:'product'|'variants'|'discount'|'other';title:string;account?:string;details:string[];status:'pending'|'accepted'|'rejected';readOnly?:boolean}
export type ShopifyDeleteCommand={kind:'decide';decision:'accept'|'reject'}
export function validShopifyDelete(event:ShopifyDeleteEvent):boolean {
 const named=(value:unknown,max:number)=>typeof value==='string'&&!!value.trim()&&value.length<=max
 return !!event&&typeof event==='object'&&Object.keys(event).every(key=>['id','type','actionId','operation','title','account','details','status','readOnly'].includes(key))&&named(event.id,200)&&event.type==='shopify-delete'&&named(event.actionId,200)&&['product','variants','discount','other'].includes(event.operation)&&named(event.title,500)&&(event.account===undefined||named(event.account,200))&&Array.isArray(event.details)&&event.details.length<=100&&event.details.every(detail=>named(detail,1000))&&['pending','accepted','rejected'].includes(event.status)&&(event.readOnly===undefined||typeof event.readOnly==='boolean')
}
export function applyShopifyDeleteCommand(event:ShopifyDeleteEvent,command:ShopifyDeleteCommand):void {
 if(event.readOnly||event.status!=='pending'||!command||command.kind!=='decide'||Object.keys(command).some(key=>!['kind','decision'].includes(key))||!['accept','reject'].includes(command.decision))throw new Error('模拟删除确认不可操作')
 event.status=command.decision==='accept'?'accepted':'rejected'
}
