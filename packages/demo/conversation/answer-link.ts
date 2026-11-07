import type {Word} from '../i18n'
import {validLocalImageData} from '../local-image'

/** Recorded link cards are distinct from search citations and project artifacts. */
type LinkBase={title:string;url:string;description?:string;simulated?:true}
export type DeployScreenshot={status:'loading'|'error'}|{status:'ready';image:string}
export type AnswerLink=LinkBase&(
 | {kind:'web'}
 | {kind:'sandbox';status:'active'|'sleep'|'unavailable'}
 | {kind:'space';status:'visible'|'invisible'|'banned';published?:boolean;auditStatus?:'pending'|'approved'|'rejected'}
 | {kind:'deploy';status:'unpublished'|'published'|'banned';visibility:'visible'|'invisible';preview?:DeployScreenshot;editable?:true}
)
export type AnswerLinkCommand='wake'|'publish'|'make-public'|'make-private'

export function validAnswerLink(value:unknown):value is AnswerLink {
 if(!value||typeof value!=='object'||Array.isArray(value))return false
 const link=value as Record<string,unknown>
 if(Object.keys(link).some(key=>!['title','url','description','simulated','kind','status','visibility','published','auditStatus','preview','editable'].includes(key))||typeof link.title!=='string'||!link.title.trim()||link.title.length>300||typeof link.url!=='string'||link.url.length>2048||link.description!==undefined&&(typeof link.description!=='string'||link.description.length>1000)||link.simulated!==undefined&&link.simulated!==true)return false
 try{const url=new URL(link.url);if(!['http:','https:'].includes(url.protocol)||url.username||url.password)return false}catch{return false}
 if(link.preview!==undefined){
  if(link.kind!=='deploy'||!link.preview||typeof link.preview!=='object'||Array.isArray(link.preview))return false
  const preview=link.preview as Record<string,unknown>
  if(Object.keys(preview).some(key=>!['status','image'].includes(key))||(preview.status==='ready'?!validLocalImageData(preview.image):!['loading','error'].includes(String(preview.status))||preview.image!==undefined))return false
 }

 if(link.kind==='space')return ['visible','invisible','banned'].includes(String(link.status))&&link.visibility===undefined&&(link.published===undefined||typeof link.published==='boolean')&&(link.auditStatus===undefined||link.auditStatus==='pending'||link.auditStatus==='approved'||link.auditStatus==='rejected')
 if(link.published!==undefined||link.auditStatus!==undefined)return false
 if(link.kind==='web')return link.status===undefined&&link.visibility===undefined&&link.editable===undefined
 if(link.kind==='sandbox')return ['active','sleep','unavailable'].includes(String(link.status))&&link.visibility===undefined&&link.editable===undefined
 return link.kind==='deploy'&&['unpublished','published','banned'].includes(String(link.status))&&['visible','invisible'].includes(String(link.visibility))&&(link.editable===undefined||link.editable===true)
}

/** Commands update mock records only; they do not wake, publish or change a remote site. */
export function applyAnswerLinkCommand(link:AnswerLink,command:AnswerLinkCommand):void {
 if(!link.simulated)throw new Error('Only simulated link cards can be changed')
 if(link.kind==='sandbox'&&link.status==='sleep'&&command==='wake')link.status='active'
 else if(link.kind==='space'&&link.status==='invisible'&&command==='make-public')link.status='visible'
 else if(link.kind==='space'&&link.status==='visible'&&(!link.published||link.auditStatus==='rejected')&&command==='make-private')link.status='invisible'
 else if(link.kind==='deploy'&&link.status==='unpublished'&&command==='publish')link.status='published'
 else if(link.kind==='deploy'&&link.status==='published'&&link.visibility==='invisible'&&command==='make-public')link.visibility='visible'
 else if(link.kind==='deploy'&&link.status==='published'&&link.visibility==='visible'&&command==='make-private')link.visibility='invisible'
 else throw new Error('Link action is unavailable')
}

export function answerLinkLabel(link:AnswerLink):string {
 if(link.description&&link.kind!=='space'&&link.kind!=='deploy')return link.description
 if(link.kind==='deploy'&&link.status!=='published')return '私有网页'
 try{return new URL(link.url).hostname}catch{return ''}
}

export function answerLinkHint(link:AnswerLink):Word|undefined {
 if(link.kind==='sandbox')return link.status==='active'?'answerLinkTemporaryActive':link.status==='sleep'?'answerLinkTemporarySleep':'answerLinkTemporaryUnavailable'
 if((link.kind==='space'||link.kind==='deploy')&&link.status==='banned')return 'answerLinkBanned'
 return undefined
}

/** File-management rows show only the explicitly recorded status of the link. */
export function answerLinkStatusBadge(link:AnswerLink):Word|undefined {
 if(link.kind==='sandbox')return link.status==='active'?'answerLinkBadgeTemporary':link.status==='sleep'?'answerLinkBadgeSleeping':'answerLinkBadgeUnavailable'
 if(link.kind==='space')return link.status==='banned'?'answerLinkBadgeBlocked':link.status==='invisible'?'answerLinkBadgeUnavailable':link.published&&link.auditStatus==='pending'?'answerLinkBadgePending':link.published&&link.auditStatus==='approved'?'answerLinkBadgePublished':'answerLinkBadgePublic'
 if(link.kind==='deploy'&&link.status==='banned')return 'answerLinkBadgeBlocked'
 return undefined
}

/** UI actions derive from the record and the current answer's editability. */
export function answerLinkView(link:AnswerLink,actionable:boolean){
 const mutable=!!link.simulated&&actionable
 const canVisit=link.kind==='web'||link.kind==='sandbox'&&link.status==='active'||link.kind==='space'&&link.status==='visible'||link.kind==='deploy'&&link.status==='published'&&link.visibility==='visible'
 const primary:AnswerLinkCommand|undefined=mutable&&link.kind==='sandbox'&&link.status==='sleep'?'wake':mutable&&link.kind==='space'&&link.status==='invisible'?'make-public':mutable&&link.kind==='deploy'&&link.status==='unpublished'?'publish':mutable&&link.kind==='deploy'&&link.status==='published'&&link.visibility==='invisible'?'make-public':undefined
 const canMakePrivate=mutable&&(link.kind==='space'&&link.status==='visible'&&(!link.published||link.auditStatus==='rejected')||link.kind==='deploy'&&link.status==='published'&&link.visibility==='visible')
 return {canVisit,primary,canMakePrivate,canEdit:mutable&&link.kind==='deploy'&&link.editable===true&&link.status==='published',canCreatePermanent:mutable&&link.kind==='sandbox'&&link.status==='active'}
}
