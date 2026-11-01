/** A browser selection snapshot. Choosing it never connects to a real browser. */
export interface BrowserChoiceEvent {
 id:string;type:'browser-choice';requestId:string;status:'loading'|'pending'|'selected'|'skipped'|'error';owner:boolean;readOnly?:boolean;environment:'desktop'|'web';clients:{id:string;name:string;current:boolean;allowOtherClient:boolean}[];selectedId?:string;always?:boolean;message?:string
}
export type BrowserChoiceCommand={kind:'select';clientId:string;always?:boolean}|{kind:'skip'}
const named=(value:unknown,max:number)=>typeof value==='string'&&!!value.trim()&&value.length<=max
const allowed=(value:object,keys:string[])=>Object.keys(value).every(key=>keys.includes(key))
export function validBrowserChoice(event:BrowserChoiceEvent):boolean {
 if(!event||typeof event!=='object'||!allowed(event,['id','type','requestId','status','owner','readOnly','environment','clients','selectedId','always','message'])||!named(event.id,200)||event.type!=='browser-choice'||!named(event.requestId,200)||!['loading','pending','selected','skipped','error'].includes(event.status)||typeof event.owner!=='boolean'||event.readOnly!==undefined&&typeof event.readOnly!=='boolean'||!['desktop','web'].includes(event.environment)||!Array.isArray(event.clients)||event.clients.length>30||event.message!==undefined&&!named(event.message,1000))return false
 if(event.clients.some(client=>!client||typeof client!=='object'||!allowed(client,['id','name','current','allowOtherClient'])||!named(client.id,200)||!named(client.name,200)||typeof client.current!=='boolean'||typeof client.allowOtherClient!=='boolean')||new Set(event.clients.map(client=>client.id)).size!==event.clients.length||event.clients.filter(client=>client.current).length>1)return false
 if(event.status==='selected'){if(!named(event.selectedId,200)||!event.clients.some(client=>client.id===event.selectedId))return false}else if(event.selectedId!==undefined)return false
 return event.always===undefined||event.status==='selected'&&typeof event.always==='boolean'&&(!event.always||event.environment==='web'&&event.clients.some(client=>client.id===event.selectedId&&client.current))
}
export function browserChoiceCandidates(event:BrowserChoiceEvent){return event.clients.filter(client=>event.environment==='desktop'?client.allowOtherClient:client.current||client.allowOtherClient)}
export function browserChoiceState(event:BrowserChoiceEvent):'loading'|'owner-required'|'readonly'|'no-browser'|'cross-device'|'pending'|'selected'|'skipped'|'error' {
 if(event.status!=='pending')return event.status
 if(!event.owner)return 'owner-required'
 if(event.readOnly)return 'readonly'
 if(!event.clients.length)return 'no-browser'
 if(!browserChoiceCandidates(event).length)return event.environment==='desktop'?'cross-device':'no-browser'
 return 'pending'
}
export function applyBrowserChoiceCommand(event:BrowserChoiceEvent,command:BrowserChoiceCommand):void {
 if(event.status!=='pending'||!event.owner||event.readOnly||!command||typeof command!=='object')throw new Error('模拟浏览器选择不可操作')
 if(command.kind==='skip'&&Object.keys(command).length===1){event.status='skipped';return}
 if(command.kind==='select'&&allowed(command,['kind','clientId','always'])&&named(command.clientId,200)&&(command.always===undefined||typeof command.always==='boolean')){
  const client=browserChoiceCandidates(event).find(item=>item.id===command.clientId)
  if(client&&(!command.always||event.environment==='web'&&client.current)){event.selectedId=client.id;event.always=command.always;event.status='selected';return}
 }
 throw new Error('模拟浏览器选择不可操作')
}
