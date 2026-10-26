import {createElement,useId,useLayoutEffect,useMemo,useRef,type ReactNode} from 'react'
import {text as t} from '../../../../../packages/demo/i18n'
import {markdownDocument,type MarkdownNode} from '../../../../../packages/demo/markdown'
import {observeMessageCollapse} from '../../../../../packages/demo/browser/message-collapse'
import {resolveMarkdownResource,type MarkdownResource as Resource,type MarkdownResources} from '../../../../../packages/demo/conversation/markdown-resources'
import {MarkdownResource} from './MarkdownResource'
import '../../../../../packages/demo/visual/message-content.css'

export function MessageText({text,role,attempt,resources={},onResource}:{text:string;role?:'user'|'assistant';attempt?:number;resources?:MarkdownResources;onResource?:(resource:Resource,trigger:HTMLElement)=>void}){
 const root=useRef<HTMLDivElement>(null),id=useId(),nodes=useMemo(()=>markdownDocument(text),[text])
 useLayoutEffect(()=>{if(root.current)return observeMessageCollapse(root.current)},[])
 function render(node:MarkdownNode):ReactNode{
  const children=node.text??node.children.map(render)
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
 return <div ref={root} className="th-message-text" data-message-expanded="false"><div className="th-message-viewport" id={id}><div className="th-message-content" data-message-content data-message-role={role} data-message-attempt={attempt}>{nodes.map(render)}</div></div><button type="button" className="th-message-toggle" data-message-toggle data-chat-disclosure aria-expanded="false" aria-controls={id}><span className="expand-label">{t('expandMessage')}</span><span className="collapse-label">{t('collapseMessage')}</span></button></div>
}
