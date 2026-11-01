/** A quality recommendation only changes this local record, never account or model settings. */
export interface QualityAdviceEvent {id:string;type:'quality-advice';suggestionId:string;source:'desktop-terminal'|'computer-use'|'webdev'|'other';status:'pending'|'accepted'|'declined';owner:boolean;readOnly?:boolean;entitled:boolean;upgradeBlocked?:boolean}
export type QualityAdviceCommand={kind:'decide';decision:'accept'|'decline'}
const named=(value:unknown)=>typeof value==='string'&&!!value.trim()&&value.length<=200
export function validQualityAdvice(event:QualityAdviceEvent):boolean {
 return !!event&&typeof event==='object'&&Object.keys(event).every(key=>['id','type','suggestionId','source','status','owner','readOnly','entitled','upgradeBlocked'].includes(key))&&named(event.id)&&event.type==='quality-advice'&&named(event.suggestionId)&&['desktop-terminal','computer-use','webdev','other'].includes(event.source)&&['pending','accepted','declined'].includes(event.status)&&typeof event.owner==='boolean'&&(event.readOnly===undefined||typeof event.readOnly==='boolean')&&typeof event.entitled==='boolean'&&(event.upgradeBlocked===undefined||event.source==='webdev'&&typeof event.upgradeBlocked==='boolean')
}
export function qualityAdviceVisible(event:QualityAdviceEvent):boolean{return event.status==='pending'&&!event.readOnly}
export function qualityUpgradeBlocked(event:QualityAdviceEvent):boolean{return event.source==='webdev'&&!event.entitled&&event.upgradeBlocked===true}
export function applyQualityAdviceCommand(event:QualityAdviceEvent,command:QualityAdviceCommand):void {
 if(!qualityAdviceVisible(event)||!event.owner||!command||command.kind!=='decide'||Object.keys(command).some(key=>!['kind','decision'].includes(key))||!['accept','decline'].includes(command.decision)||command.decision==='accept'&&!event.entitled)throw new Error('模拟模型建议不可操作')
 event.status=command.decision==='accept'?'accepted':'declined'
}
