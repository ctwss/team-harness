import {createElement,useId,useLayoutEffect,useMemo,useRef,type ReactNode} from 'react'
import {text as t} from '../../../../../packages/demo/i18n'
import type {MarkdownNode} from '../../../../../packages/demo/markdown'
import {inlineMessageNodes} from '../../../../../packages/demo/conversation/message-inline-render'
import type {MessageInlineContents} from '../../../../../packages/demo/conversation/message-inline'
import type {VideoSettings as VideoSettingsData} from '../../../../../packages/demo/conversation/video-settings'
import {VideoSettings} from './VideoSettings'
import {observeMessageCollapse} from '../../../../../packages/demo/browser/message-collapse'
import {resolveMarkdownResource,type MarkdownResource as Resource,type MarkdownResources} from '../../../../../packages/demo/conversation/markdown-resources'
import {MarkdownResource} from './MarkdownResource'
import {GameTemplateReference} from './GameTemplateReference'
import {InlineMessageReference} from './InlineMessageReference'
import {ExecutionTargetRequest} from './ExecutionTargetRequest'
import type {ExecutionTargetRequest as TargetRequest} from '../../../../../packages/demo/conversation/execution-target'
import type {GameTemplateReference as Template} from '../../../../../packages/demo/conversation/game-template'
import '../../../../../packages/demo/visual/message-content.css'

export function MessageText({text,role,attempt,resources={},onResource,gameTemplate,targetRequest,inlineContents,videoSettings,onSession}:{text:string;role?:'user'|'assistant';attempt?:number;resources?:MarkdownResources;onResource?:(resource:Resource,trigger:HTMLElement)=>void;gameTemplate?:Template;targetRequest?:TargetRequest;inlineContents?:MessageInlineContents;videoSettings?:VideoSettingsData;onSession?:(id:string)=>void}){
 const root=useRef<HTMLDivElement>(null),id=useId(),{nodes,tags}=useMemo(()=>inlineMessageNodes(text,inlineContents),[text,inlineContents]),leadingTemplate=gameTemplate&&!inlineContents?.parts.some(part=>part.kind==='game')?gameTemplate:undefined
 useLayoutEffect(()=>{if(root.current)return observeMessageCollapse(root.current)},[])
 function render(node:MarkdownNode,insideLink=false):ReactNode{
  if(node.tag==='inline')return tags[node.inlineIndex??-1]?<InlineMessageReference key={node.key} tag={tags[node.inlineIndex!]} insideLink={insideLink} onSession={onSession} references={resources.references} onReference={onResource?(reference,trigger)=>onResource({kind:'reference',reference},trigger):undefined}/>:null
  const children=node.text??node.children.map(child=>render(child,insideLink||node.tag==='a'))
  if(node.tag==='text')return children
  if(node.tag==='a'||node.tag==='img'){
   const resource=resolveMarkdownResource(node.href??'',resources)
   if(resource&&onResource)return <MarkdownResource key={node.key+node.href} resource={resource} image={node.tag==='img'} onOpen={onResource}>{children}</MarkdownResource>
   if(node.tag==='a'&&node.href?.match(/^(https?:|mailto:)/))return <a key={node.key} href={node.href} target="_blank" rel="noopener noreferrer">{children}</a>
   return <span key={node.key}>{children}</span>
  }
  if(node.tag==='table')return <div key={node.key} style={{overflowX:'auto'}}><table><tbody>{children}</tbody></table></div>
  if(node.tag==='math')return <span key={node.key}>{node.text}</span>
  if(node.tag==='li'&&node.checked!==undefined)return <li key={node.key}><input type="checkbox" checked={node.checked} disabled aria-label={t('todo')}/>{children}</li>
  return createElement(node.tag,{key:node.key,...(node.tag==='ol'?{start:node.start}:{})},node.tag==='br'||node.tag==='hr'?undefined:children)
 }
 return <div ref={root} className="th-message-text" data-message-expanded="false">{targetRequest&&<ExecutionTargetRequest request={targetRequest}/>}<div className="th-message-viewport" id={id}><div className="th-message-content" data-message-content data-message-role={role} data-message-attempt={attempt} data-inline-template={leadingTemplate?'true':undefined}>{leadingTemplate&&<GameTemplateReference template={leadingTemplate}/>}{nodes.map(node=>render(node))}</div></div><button type="button" className="th-message-toggle" data-message-toggle data-chat-disclosure aria-expanded="false" aria-controls={id}><span className="expand-label">{t('expandMessage')}</span><span className="collapse-label">{t('collapseMessage')}</span></button>{videoSettings&&<VideoSettings settings={videoSettings}/>}</div>
}
