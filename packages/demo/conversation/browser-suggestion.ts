/** A recorded browser-connector suggestion; actions do not enable a real connector. */
export interface BrowserSuggestionEvent {id:string;type:'browser-suggestion';suggestionId:string;connectorName:string;status:'not-installed'|'not-enabled'|'ready';domains:string[];owner:boolean;readOnly?:boolean;decision?:'enable'|'continue'}
export type BrowserSuggestionCommand={kind:'decide';decision:'enable'|'continue'}
const named=(value:unknown,max:number)=>typeof value==='string'&&!!value.trim()&&value.length<=max
export function validBrowserSuggestion(event:BrowserSuggestionEvent):boolean {
 return !!event&&typeof event==='object'&&Object.keys(event).every(key=>['id','type','suggestionId','connectorName','status','domains','owner','readOnly','decision'].includes(key))&&named(event.id,200)&&event.type==='browser-suggestion'&&named(event.suggestionId,200)&&named(event.connectorName,200)&&['not-installed','not-enabled','ready'].includes(event.status)&&Array.isArray(event.domains)&&event.domains.length<=20&&event.domains.every(domain=>named(domain,253))&&new Set(event.domains).size===event.domains.length&&typeof event.owner==='boolean'&&(event.readOnly===undefined||typeof event.readOnly==='boolean')&&(event.decision===undefined||event.status==='not-enabled'&&event.decision==='enable'||event.status==='ready'&&event.decision==='continue')
}
export function browserSuggestionVisible(event:BrowserSuggestionEvent,laterTurn:boolean):boolean{return !laterTurn&&event.decision===undefined}
export function applyBrowserSuggestionCommand(event:BrowserSuggestionEvent,command:BrowserSuggestionCommand):void {
 if(!event.owner||event.readOnly||event.decision!==undefined||!command||command.kind!=='decide'||Object.keys(command).some(key=>!['kind','decision'].includes(key))||!(event.status==='not-enabled'&&command.decision==='enable'||event.status==='ready'&&command.decision==='continue'))throw new Error('模拟连接器建议不可操作')
 event.decision=command.decision
}
