import {useEffect,useRef,useState} from 'react'
import {Modal} from '@deepseek-ai/dsh-client-ui-primitives'
import {observeReferenceHover} from '../../../../../packages/demo/browser/reference-hover'
import {inlinePartText,type MessageInlineTag} from '../../../../../packages/demo/conversation/message-inline'
import type {ContextReference} from '../../../../../packages/demo/conversation/context'
import {text as t,type Word} from '../../../../../packages/demo/i18n'
import {Icon} from '../../ui/Icon'
import {GameTemplateReference} from './GameTemplateReference'
import {ImageAnnotationReference} from './ImageAnnotationReference'
import {VideoReference} from './VideoReference'
import '../../../../../packages/demo/visual/message-inline.css'
import '../../../../../packages/demo/visual/reference-hover.css'

const ownerLabel={official:'inlineSkillOwnerOfficial',user:'inlineSkillOwnerUser',team:'inlineSkillOwnerTeam',project:'inlineSkillOwnerProject',device:'inlineSkillOwnerDevice'} satisfies Record<string,Word>
type SkillTag=Extract<MessageInlineTag,{kind:'skill'}>
function InlineSkillReference({tag}:{tag:SkillTag}){
 const root=useRef<HTMLSpanElement>(null),[open,setOpen]=useState(false)
 useEffect(()=>root.current?observeReferenceHover(root.current):undefined,[])
 const owner=tag.owner?t(ownerLabel[tag.owner]):''
 const content=<><Icon name={tag.icon??'sparkles'} size={14}/><span>{tag.name}</span></>
 return <span ref={root} data-inline-kind="skill" data-reference-hover-anchor={tag.canOpen||tag.description||tag.owner||tag.icon?'':undefined} data-hover-kind="skill" data-hover-title={tag.name} data-hover-summary={tag.description} data-hover-owner={owner} data-hover-owner-kind={tag.owner} data-hover-skill-icon={tag.icon}>
  {tag.canOpen?<button type="button" className="th-inline-tag th-inline-tag-button" data-reference-open onClick={()=>setOpen(true)}>{content}</button>:<span className="th-inline-tag">{content}</span>}
  <Modal open={open&&tag.canOpen} title={t('inlineSkillDetails')} onClose={()=>setOpen(false)} headless backdropBlur={false} className="th-inline-skill-dialog"><div data-testid="inline-skill-dialog"><header><h2>{tag.name}</h2><button type="button" aria-label={t('close')} onClick={()=>setOpen(false)}><Icon name="close" size={18}/></button></header>{tag.description&&<p>{tag.description}</p>}{owner&&<p>{owner}</p>}<small>{t('inlineSkillMock')}</small></div></Modal>
 </span>
}
function InlineSessionReference({tag,onSession}:{tag:Extract<MessageInlineTag,{kind:'session'}>;onSession?:(id:string)=>void}){
 const root=useRef<HTMLSpanElement>(null)
 useEffect(()=>root.current?observeReferenceHover(root.current):undefined,[])
 const content=<><Icon name="activity" size={14}/><span>{tag.title}</span></>
 return <span ref={root} data-inline-kind="session" data-inline-session={tag.sessionId} data-reference-hover-anchor data-hover-title={tag.title} data-hover-summary={tag.summary}>{tag.available&&onSession?<button type="button" className="th-inline-tag th-inline-tag-button" data-reference-open onClick={()=>onSession(tag.sessionId)}>{content}</button>:<span className="th-inline-tag">{content}</span>}</span>
}
function InlineQuoteReference({tag,references,onReference}:{tag:Extract<MessageInlineTag,{kind:'quote'}>;references?:readonly ContextReference[];onReference?:(reference:ContextReference,trigger:HTMLElement)=>void}){
 const root=useRef<HTMLSpanElement>(null),reference=references?.find(item=>item.id===tag.referenceId&&item.summary===tag.quote)
 useEffect(()=>root.current?observeReferenceHover(root.current):undefined,[])
 const content=<><Icon name={reference?.kind==='message'?'activity':'file'} size={14}/><span>{tag.label}</span></>
 return <span ref={root} data-inline-kind="quote" data-inline-quote={tag.referenceId} data-reference-hover-anchor data-hover-kind="quote" data-hover-title={reference?.title??tag.label} data-hover-summary={tag.quote} data-hover-prefix={tag.source?.prefix} data-hover-suffix={tag.source?.suffix}>{reference&&onReference?<button type="button" className="th-inline-tag th-inline-tag-button" data-reference-open onClick={event=>onReference(reference,event.currentTarget)}>{content}</button>:<span className="th-inline-tag">{content}</span>}</span>
}
export function InlineMessageReference({tag,insideLink=false,onSession,references,onReference}:{tag:MessageInlineTag;insideLink?:boolean;onSession?:(id:string)=>void;references?:readonly ContextReference[];onReference?:(reference:ContextReference,trigger:HTMLElement)=>void}){
 if(insideLink)return <span data-inline-kind={tag.kind}>{inlinePartText(tag)}</span>
 if(tag.kind==='video-reference')return <VideoReference tag={tag}/>
 if(tag.kind==='game')return <GameTemplateReference template={tag.template}/>
 if(tag.kind==='image-annotation')return <ImageAnnotationReference tag={tag}/>
 if(tag.kind==='skill')return <InlineSkillReference tag={tag}/>
 if(tag.kind==='session')return <InlineSessionReference tag={tag} onSession={onSession}/>
 if(tag.kind==='quote')return <InlineQuoteReference tag={tag} references={references} onReference={onReference}/>
 const label=inlinePartText(tag),icon=tag.kind==='local-file'?(tag.directory?'folder':'file'):tag.mention==='agent'?'sparkles':'team'
 return <span className="th-inline-tag" data-inline-kind={tag.kind} title={tag.kind==='local-file'?(tag.devicePath||label):label}><Icon name={icon} size={14}/><span>{label}</span></span>
}
