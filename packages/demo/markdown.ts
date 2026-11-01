import { fromMarkdown } from 'mdast-util-from-markdown'
import { gfmFromMarkdown } from 'mdast-util-gfm'
import { gfm } from 'micromark-extension-gfm'
import type { Nodes } from 'mdast'
import {math} from 'micromark-extension-math'
import {mathFromMarkdown} from 'mdast-util-math'
import {resourceAddress} from './conversation/markdown-resources'

export interface MarkdownNode {
 key:string
 tag:'inline'|'text'|'p'|`h${1|2|3|4|5|6}`|'strong'|'em'|'del'|'code'|'pre'|'blockquote'|'ol'|'ul'|'li'|'a'|'br'|'hr'|'table'|'tr'|'td'|'span'|'math'|'img'
 text?:string
 inlineIndex?:number
 children:MarkdownNode[]
 href?:string
 language?:string
 start?:number
 checked?:boolean
 display?:boolean
}

/** Absolute navigation only; raw HTML is always displayed as inert text. */
export function markdownHref(value:string):string|undefined {
 try{const url=new URL(value);return ['https:','http:','mailto:'].includes(url.protocol)?url.href:undefined}
 catch{return undefined}
}

/** The plan editor falls back before unsupported Markdown can be normalized away. */
export function planMarkdownSupported(source:string):boolean {
 try{
  const root=fromMarkdown(source,{extensions:[gfm(),math()],mdastExtensions:[gfmFromMarkdown(),mathFromMarkdown()]})
  const unsupported=new Set(['table','html','image','imageReference','math','inlineMath','footnoteDefinition','footnoteReference','definition','linkReference'])
  const visit=(node:Nodes):boolean=>!unsupported.has(node.type)&&(!('children' in node)||node.children.every(visit))
  return visit(root)
 }catch{return false}
}

/** Standard CommonMark/GFM grammar; this projection never produces HTML strings. */
export function markdownDocument(source:string,formulas=false):MarkdownNode[]{
 const root=fromMarkdown(source,{extensions:[gfm(),...(formulas?[math()]:[])],mdastExtensions:[gfmFromMarkdown(),...(formulas?[mathFromMarkdown()]:[])]})
 const href=(value:string)=>resourceAddress(value)?value:markdownHref(value)
 const definitions=new Map<string,string>()
 function collectDefinitions(node:Nodes){
  if(node.type==='definition'&&!definitions.has(node.identifier))definitions.set(node.identifier,node.url)
  if('children' in node)for(const child of node.children)collectDefinitions(child)
 }
 collectDefinitions(root)
 function visit(node:Nodes):MarkdownNode {
  const key=node.type+':'+(node.position?.start.offset??0)
  const children='children' in node?node.children.map(visit):[]
  const base={key,children}
  switch(node.type){
   case 'text':case 'html':return {...base,tag:'text',text:node.value}
   case 'paragraph':return {...base,tag:'p'}
   case 'heading':return {...base,tag:`h${node.depth}`}
   case 'strong':return {...base,tag:'strong'}
   case 'emphasis':return {...base,tag:'em'}
   case 'delete':return {...base,tag:'del'}
   case 'inlineCode':return {...base,tag:'code',text:node.value}
   case 'code':return {...base,tag:'pre',text:node.value,language:node.lang??''}
   case 'blockquote':return {...base,tag:'blockquote'}
   case 'list':return {...base,tag:node.ordered?'ol':'ul',start:node.start??1}
   case 'listItem':return {...base,tag:'li',checked:node.checked??undefined}
   case 'link':return {...base,tag:'a',href:href(node.url)}
   case 'linkReference':return {...base,tag:'a',href:href(definitions.get(node.identifier)??'')}
   case 'image':case 'imageReference':{const url=node.type==='image'?node.url:definitions.get(node.identifier)??'';return resourceAddress(url)?{...base,tag:'img',href:url,text:node.alt??''}:{...base,tag:'text',text:node.alt??''}}
   case 'math':case 'inlineMath':return {...base,tag:'math',text:node.value,display:node.type==='math'}
   case 'break':return {...base,tag:'br'}
   case 'thematicBreak':return {...base,tag:'hr'}
   case 'table':return {...base,tag:'table'}
   case 'tableRow':return {...base,tag:'tr'}
   case 'tableCell':return {...base,tag:'td'}
   case 'definition':case 'footnoteDefinition':return {...base,tag:'text',text:''}
   case 'footnoteReference':return {...base,tag:'text',text:'['+node.label+']'}
   default:return {...base,tag:'span'}
  }
 }
 return root.children.map(visit)
}
