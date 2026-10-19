import type {DocumentRange} from '../artifacts/content'
/** Accept only unambiguous, exact source text. Never guess offsets through Markdown formatting. */
export function selectedDocumentRange(root:HTMLElement,content:string):DocumentRange|undefined{
 const selection=root.ownerDocument.getSelection()
 if(!selection||selection.isCollapsed||!selection.anchorNode||!selection.focusNode||!root.contains(selection.anchorNode)||!root.contains(selection.focusNode))return undefined
 const text=selection.toString();if(!text.trim()||text.length>600)return undefined
 const element=selection.anchorNode.nodeType===1?selection.anchorNode as Element:selection.anchorNode.parentElement
 let block=element as HTMLElement|null
 while(block&&!block.hasAttribute('data-document-start'))block=block.parentElement
 if(!block||!block.contains(selection.focusNode))return undefined
 const start=Number(block.dataset.documentStart),end=Number(block.dataset.documentEnd),source=content.slice(start,end),offset=source.indexOf(text)
 if(offset<0||source.indexOf(text,offset+1)!==-1)return undefined
 return {start:start+offset,end:start+offset+text.length}
}
