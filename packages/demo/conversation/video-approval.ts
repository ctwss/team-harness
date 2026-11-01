/** Recorded video choices are local UI decisions; no generation or account setting is changed. */
export interface VideoOfferEvent {
 id:string;type:'video-offer';generationId:string;description:string;offers:{choice:string;label:string}[];readOnly?:boolean;decision?:string
}
export interface VideoApprovalEvent {
 id:string;type:'video-approval';generationId:string;description:string;confirmLabel?:string;readOnly?:boolean;decision?:'accept'|'reject';autoApprove?:boolean
}
export type VideoRequestEvent=VideoOfferEvent|VideoApprovalEvent
export type VideoRequestCommand={kind:'choose';choice:string}|{kind:'decide';decision:'accept'|'reject';autoApprove?:boolean}

export function validVideoRequest(event:VideoRequestEvent):boolean {
 const named=(value:unknown,max:number)=>typeof value==='string'&&!!value.trim()&&value.length<=max
 if(!event||typeof event!=='object'||!named(event.id,200)||!named(event.generationId,200)||!named(event.description,2000)||event.readOnly!==undefined&&typeof event.readOnly!=='boolean')return false
 if(event.type==='video-offer'){
  if(Object.keys(event).some(key=>!['id','type','generationId','description','offers','readOnly','decision'].includes(key))||!Array.isArray(event.offers)||event.offers.length<1||event.offers.length>8)return false
  const choices=new Set<string>()
  for(const offer of event.offers){if(!offer||typeof offer!=='object'||Object.keys(offer).some(key=>!['choice','label'].includes(key))||!named(offer.choice,200)||!named(offer.label,500)||choices.has(offer.choice))return false;choices.add(offer.choice)}
  return event.decision===undefined||choices.has(event.decision)
 }
 if(event.type==='video-approval')return !Object.keys(event).some(key=>!['id','type','generationId','description','confirmLabel','readOnly','decision','autoApprove'].includes(key))&&(event.confirmLabel===undefined||named(event.confirmLabel,200))&&(event.decision===undefined||event.decision==='accept'||event.decision==='reject')&&(event.autoApprove===undefined||event.decision==='accept'&&typeof event.autoApprove==='boolean')
 return false
}

/** A newer user turn or video update supersedes the recorded request. */
export function videoRequestVisible(event:VideoRequestEvent,laterEvents:readonly {type:string;generationId?:string;mediaType?:string}[],laterTurn:boolean,stopped:boolean):boolean {
 if(event.decision!==undefined||laterTurn||laterEvents.some(item=>item.type==='media-generation'&&item.mediaType==='video'&&item.generationId===event.generationId))return false
 return event.type==='video-offer'||!event.readOnly&&!stopped
}

export function applyVideoRequestCommand(event:VideoRequestEvent,command:VideoRequestCommand):void {
 if(event.readOnly||event.decision!==undefined||!command||typeof command!=='object')throw new Error('模拟视频请求不可操作')
 if(event.type==='video-offer'&&command.kind==='choose'&&Object.keys(command).every(key=>['kind','choice'].includes(key))&&event.offers.some(offer=>offer.choice===command.choice)){event.decision=command.choice;return}
 if(event.type==='video-approval'&&command.kind==='decide'&&Object.keys(command).every(key=>['kind','decision','autoApprove'].includes(key))&&(command.decision==='accept'||command.decision==='reject')&&(command.autoApprove===undefined||command.decision==='accept'&&typeof command.autoApprove==='boolean')){event.decision=command.decision;if(command.autoApprove!==undefined)event.autoApprove=command.autoApprove;return}
 throw new Error('模拟视频请求不可操作')
}
