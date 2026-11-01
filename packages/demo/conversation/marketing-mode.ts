/** Saved mode choices are local simulations and do not change a real model or subscription. */
export interface MarketingModeEvent {id:string;type:'marketing-mode';requestId:string;createdAt:number;status:'pending'|'speed'|'max'|'ended';owner:boolean;readOnly?:boolean;entitled:boolean;countdownEnded?:boolean}
export type MarketingModeCommand={kind:'decide';mode:'speed'|'max'}|{kind:'end-countdown'}
const named=(value:unknown)=>typeof value==='string'&&!!value.trim()&&value.length<=200
export function validMarketingMode(event:MarketingModeEvent):boolean {
 return !!event&&typeof event==='object'&&Object.keys(event).every(key=>['id','type','requestId','createdAt','status','owner','readOnly','entitled','countdownEnded'].includes(key))&&named(event.id)&&event.type==='marketing-mode'&&named(event.requestId)&&Number.isSafeInteger(event.createdAt)&&event.createdAt>=0&&['pending','speed','max','ended'].includes(event.status)&&typeof event.owner==='boolean'&&(event.readOnly===undefined||typeof event.readOnly==='boolean')&&typeof event.entitled==='boolean'&&(event.countdownEnded===undefined||typeof event.countdownEnded==='boolean')
}
export function marketingModeVisible(event:MarketingModeEvent,later:readonly {type:string;requestId?:string}[],laterTurn:boolean):boolean {
 return event.status==='pending'&&!laterTurn&&!later.some(item=>item.type==='marketing-mode'&&item.requestId!==event.requestId)
}
export function marketingModeRemaining(createdAt:number,now:number):number{return Math.max(0,30-Math.floor(Math.max(0,now-createdAt)/1000))}
export function applyMarketingModeCommand(event:MarketingModeEvent,command:MarketingModeCommand):void {
 if(!marketingModeVisible(event,[],false)||!event.owner||event.readOnly||!command||typeof command!=='object')throw new Error('模拟广告模式不可操作')
 if(command.kind==='end-countdown'&&Object.keys(command).length===1&&!event.countdownEnded){event.countdownEnded=true;return}
 if(command.kind!=='decide'||Object.keys(command).some(key=>!['kind','mode'].includes(key))||!['speed','max'].includes(command.mode)||command.mode==='max'&&!event.entitled)throw new Error('模拟广告模式不可操作')
 event.status=command.mode
}
