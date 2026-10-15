import { fromMarkdown } from 'mdast-util-from-markdown'
import { gfmFromMarkdown } from 'mdast-util-gfm'
import { gfm } from 'micromark-extension-gfm'
import type { Nodes } from 'mdast'

export interface MarkdownNode {
 key:string
 tag:'text'|'p'|`h${1|2|3|4|5|6}`|'strong'|'em'|'del'|'code'|'pre'|'blockquote'|'ol'|'ul'|'li'|'a'|'br'|'hr'|'table'|'tr'|'td'|'span'
 text?:string
 children:MarkdownNode[]
 href?:string
 language?:string
 start?:number
 checked?:boolean
}

/** Absolute navigation only; raw HTML is always displayed as inert text. */
export function markdownHref(value:string):string|undefined {
 try{const url=new URL(value);return ['https:','http:','mailto:'].includes(url.protocol)?url.href:undefined}
 catch{return undefined}
}

/** Standard CommonMark/GFM grammar; this projection never produces HTML strings. */
export function markdownDocument(source:string):MarkdownNode[]{
 const root=fromMarkdown(source,{extensions:[gfm()],mdastExtensions:[gfmFromMarkdown()]})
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
   case 'link':return {...base,tag:'a',href:markdownHref(node.url)}
   case 'linkReference':return {...base,tag:'a',href:markdownHref(definitions.get(node.identifier)??'')}
   case 'image':case 'imageReference':return {...base,tag:'text',text:node.alt??''}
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
