import {createContext,memo,useContext,useMemo,type ComponentProps} from 'react'
import ReactMarkdown,{type Components,type ExtraProps} from 'react-markdown'
import {CodeBlock} from '@deepseek-ai/dsh-client-ui-primitives'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import rehypeKatex from 'rehype-katex'
import 'katex/dist/katex.min.css'
import {markdownChunks} from '../../../../../packages/demo/conversation/markdown-stream'
import {markdownHref} from '../../../../../packages/demo/markdown'
import {markdownLabels} from '../../ui/markdown-labels'
import {resourceAddress,resolveMarkdownResource,type MarkdownResources,type MarkdownResource as Resource} from '../../../../../packages/demo/conversation/markdown-resources'
import {MarkdownResource} from './MarkdownResource'

const plugins=[remarkGfm,remarkMath],rehype=[rehypeKatex]
interface ResourceScope {streaming:boolean;resources?:MarkdownResources;onResource?:(resource:Resource,trigger:HTMLElement)=>void}
const ResourceContext=createContext<ResourceScope>({streaming:false})
// Stable renderer types preserve the original resource button when preview state changes.
function MarkdownLink({href,children}:ComponentProps<'a'>){
 const {resources,onResource}=useContext(ResourceContext),resource=resolveMarkdownResource(href??'',resources)
 return resource&&onResource?<MarkdownResource key={href} resource={resource} onOpen={onResource}>{children}</MarkdownResource>:href&&!resourceAddress(href)?<a href={href} target="_blank" rel="noopener noreferrer">{children}</a>:<span className="th-resource-unavailable">{children}</span>
}
function MarkdownImage({src,alt}:ComponentProps<'img'>){
 const {resources,onResource}=useContext(ResourceContext),resource=resolveMarkdownResource(typeof src==='string'?src:'',resources)
 return resource&&onResource?<MarkdownResource key={src} resource={resource} image onOpen={onResource}>{alt}</MarkdownResource>:<span className="th-resource-unavailable">{alt}</span>
}
function MarkdownPre({node}:ComponentProps<'pre'>&ExtraProps){
  const {streaming}=useContext(ResourceContext)
  const code=node?.children.find(child=>child.type==='element'&&child.tagName==='code')
  if(!code||code.type!=='element')return null
  const text=code.children.map(child=>child.type==='text'?child.value:'').join('')
  const lang=String(code.properties.className??'').match(/language-([^,\s]+)/)?.[1]
  return <CodeBlock code={text} lang={lang} streaming={streaming} wrap={false} {...markdownLabels.code}/>
}
const components:Components={a:MarkdownLink,img:MarkdownImage,pre:MarkdownPre}
const Block=memo(function MarkdownBlock({source,streaming,resources,onResource}:{source:string;streaming:boolean;resources?:MarkdownResources;onResource?:(resource:Resource,trigger:HTMLElement)=>void}){
 const scope=useMemo(()=>({resources,onResource,streaming}),[resources,onResource,streaming])
 return <ResourceContext.Provider value={scope}><ReactMarkdown remarkPlugins={plugins} rehypePlugins={rehype} components={components} urlTransform={url=>resourceAddress(url)?url:markdownHref(url)??''}>{source}</ReactMarkdown></ResourceContext.Provider>
})
export function ChatMarkdown({text,streaming=false,incomplete=false,resources,onResource}:{text:string;streaming?:boolean;incomplete?:boolean;resources?:MarkdownResources;onResource?:(resource:Resource,trigger:HTMLElement)=>void}){
 const chunks=useMemo(()=>markdownChunks(text,streaming||incomplete),[text,streaming,incomplete])
 return <div className="th-chat-markdown" dir="auto">{chunks.map((chunk,index)=><Block key={chunk.id} source={chunk.source} streaming={streaming&&index===chunks.length-1} resources={resources} onResource={onResource}/>)}</div>
}
