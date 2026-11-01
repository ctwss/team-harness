import {markdownDocument,type MarkdownNode} from '../markdown'
import type {MessageInlineContents,MessageInlineTag} from './message-inline'
import type {ContextReference} from './context'

export function inlineMessageNodes(plain:string,contents?:MessageInlineContents):{nodes:MarkdownNode[];tags:MessageInlineTag[]} {
 if(!contents)return {nodes:markdownDocument(plain),tags:[]}
 let prefix='\uE000TEAM-HARNESS-INLINE:'
 while(plain.includes(prefix))prefix+=':'
 const tags:MessageInlineTag[]=[],used=new Set<number>()
 const source=contents.parts.map(part=>{if(part.kind==='text')return part.text;const index=tags.push(part)-1;return prefix+index+'\uE001'}).join('')
 function split(node:MarkdownNode):MarkdownNode[]{
  if(node.tag!=='text'||!node.text?.includes(prefix))return [{...node,children:node.children.flatMap(split)}]
  const output:MarkdownNode[]=[],value=node.text
  let cursor=0,index=0
  while((index=value.indexOf(prefix,cursor))>=0){
   const end=value.indexOf('\uE001',index+prefix.length),number=end<0?NaN:Number(value.slice(index+prefix.length,end))
   if(end<0||!Number.isInteger(number)||number<0||number>=tags.length)break
   if(index>cursor)output.push({...node,key:node.key+':text:'+cursor,text:value.slice(cursor,index)})
   output.push({key:node.key+':inline:'+number,tag:'inline',inlineIndex:number,children:[]})
   used.add(number)
   cursor=end+1
  }
  if(cursor<value.length)output.push({...node,key:node.key+':text:'+cursor,text:value.slice(cursor)})
  return output
 }
 const nodes=markdownDocument(source).flatMap(split)
 // Markdown code or link destinations have no inline component slot; keep the original readable text.
 return used.size===tags.length?{nodes,tags}:{nodes:markdownDocument(plain),tags:[]}
}

/** Only a rendered, interactive inline reference replaces its legacy chip. */
export function visibleMessageReferences(plain:string,contents:MessageInlineContents|undefined,references:ContextReference[]):ContextReference[]{
 if(!contents?.parts.some(part=>part.kind==='quote'))return references
 const {nodes,tags}=inlineMessageNodes(plain,contents),inline=new Set<string>()
 function visit(node:MarkdownNode,insideLink=false){
  if(node.tag==='inline'&&!insideLink){const tag=tags[node.inlineIndex??-1];if(tag?.kind==='quote'&&references.some(reference=>reference.id===tag.referenceId&&reference.summary===tag.quote))inline.add(tag.referenceId)}
  for(const child of node.children)visit(child,insideLink||node.tag==='a')
 }
 for(const node of nodes)visit(node)
 return inline.size?references.filter(reference=>!inline.has(reference.id)):references
}
