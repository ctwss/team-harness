import {validateReadyAttachments,type ChatAttachment} from '../attachments'

/** Recorded social drafts and decisions never contact or publish to a platform. */
export interface SocialPostEvent {id:string;type:'social-post';actionId:string;postType:'post'|'story'|'reels';username:string;caption:string;media:ChatAttachment[];status:'draft'|'published'|'simulated-published';owner:boolean;readOnly?:boolean;permalink?:string}
export type SocialPostCommand={kind:'simulate-publish'}
const named=(value:unknown,max:number)=>typeof value==='string'&&!!value.trim()&&value.length<=max
const safeUrl=(value:string)=>{try{const url=new URL(value);return url.protocol==='https:'&&!!url.hostname&&!url.username&&!url.password}catch{return false}}
export function validSocialPost(event:SocialPostEvent):boolean {
 if(!event||typeof event!=='object'||Object.keys(event).some(key=>!['id','type','actionId','postType','username','caption','media','status','owner','readOnly','permalink'].includes(key))||!named(event.id,200)||event.type!=='social-post'||!named(event.actionId,200)||!['post','story','reels'].includes(event.postType)||!named(event.username,200)||typeof event.caption!=='string'||event.caption.length>5000||!Array.isArray(event.media)||event.media.length>10||!['draft','published','simulated-published'].includes(event.status)||typeof event.owner!=='boolean'||event.readOnly!==undefined&&typeof event.readOnly!=='boolean'||event.permalink!==undefined&&(event.status!=='published'||!named(event.permalink,2048)||!safeUrl(event.permalink)))return false
 const ids=new Set<string>()
 return event.media.every(file=>{try{validateReadyAttachments([file])}catch{return false};if(ids.has(file.id)||!file.type.startsWith('image/')&&!file.type.startsWith('video/'))return false;ids.add(file.id);return true})
}
export function applySocialPostCommand(event:SocialPostEvent,command:SocialPostCommand):void {
 if(event.status!=='draft'||!event.owner||event.readOnly||!event.media.length||!command||command.kind!=='simulate-publish'||Object.keys(command).length!==1)throw new Error('模拟发布不可操作')
 event.status='simulated-published'
}
