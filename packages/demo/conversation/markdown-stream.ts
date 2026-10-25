import {fromMarkdown} from 'mdast-util-from-markdown'
import {gfm} from 'micromark-extension-gfm'
import {gfmFromMarkdown} from 'mdast-util-gfm'
import {math} from 'micromark-extension-math'
import {mathFromMarkdown} from 'mdast-util-math'
import type {Nodes} from 'mdast'

/** Repair one display block conservatively; stored/copy/export text stays exact. */
export function repairMarkdownTail(source:string):string {
 if(/^ {0,3}(`{3,}|~{3,})/m.test(source)||/^( {4}|\t)/.test(source))return source
 let repaired=source.replace(/(?<!\\)\[([^\]\n]+)\]\([^\)\n]*$/,'$1')
 let openCode=''
 const outsideCode=repaired.replace(/\\[\s\S]|`+|[^`\\]+/g,part=>{
  if(part.startsWith('\\'))return ' '.repeat(part.length)
  if(part[0]==='`'){if(!openCode)openCode=part;else if(part===openCode)openCode='';return ' '.repeat(part.length)}
  return openCode?' '.repeat(part.length):part
 })
 if(openCode)return repaired+openCode
 const closers:string[]=[]
 for(const mark of ['**','__','~~']){
  const escaped=mark.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')
  if((outsideCode.match(new RegExp(escaped,'g'))??[]).length%2)closers.unshift(mark)
 }
 return repaired+closers.join('')
}

export interface MarkdownChunk {id:string;source:string}
/** Stable top-level blocks keep earlier React/Vue nodes intact as the tail grows. */
export function markdownChunks(source:string,streaming=false):MarkdownChunk[]{
 const root=fromMarkdown(source,{extensions:[gfm(),math()],mdastExtensions:[gfmFromMarkdown(),mathFromMarkdown()]})
 const definitions:string[]=[]
 function collect(node:Nodes){
  if(node.type==='definition')definitions.push(source.slice(node.position!.start.offset,node.position!.end.offset))
  if('children' in node)for(const child of node.children)collect(child)
 }
 collect(root)
 const blocks=root.children.filter(node=>node.type!=='definition')
 return blocks.map((node,index)=>{
  const start=node.position!.start.offset??0,end=node.position!.end.offset??source.length
  const raw=source.slice(start,end),body=streaming&&index===blocks.length-1&&node.type!=='code'&&node.type!=='math'?repairMarkdownTail(raw):raw
  return {id:String(start),source:body+(definitions.length?'\n\n'+definitions.join('\n'):'')}
 })
}
