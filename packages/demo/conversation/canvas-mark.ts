import {inlinePartText,validMessageInlineContents,type MessageInlineContents,type MessageInlineTag} from './message-inline'

export type CanvasMarkTag=Extract<MessageInlineTag,{kind:'image-annotation'}>
/** A draft mark is a local, image-relative object; it is never a live remote URL. */
export interface CanvasDraftMark {canvasScope:string;imageId:string;kind:'point'|'selection';x:number;y:number;width:number;height:number;tag:CanvasMarkTag}
const named=(value:unknown,max:number)=>typeof value==='string'&&!!value&&value.length<=max
const markPattern=/\[canvas-mark id="([A-Za-z0-9:_-]{1,200})" index="([1-9][0-9]{0,2})"\]/g
export function canvasMarkToken(mark:CanvasDraftMark):string{return `[canvas-mark id="${mark.tag.id}" index="${mark.tag.index}"]`}
export function cloneCanvasDraftMarks(marks:readonly CanvasDraftMark[]):CanvasDraftMark[]{return marks.map(mark=>({...mark,tag:{...mark.tag,...(mark.tag.bounds?{bounds:{...mark.tag.bounds}}:{})}}))}
export function validCanvasDraftMarks(value:unknown):value is CanvasDraftMark[]{
 if(!Array.isArray(value)||value.length>10)return false
 const ids=new Set<string>()
 for(const mark of value){
  if(!mark||typeof mark!=='object'||Array.isArray(mark)||Object.keys(mark).some(key=>!['canvasScope','imageId','kind','x','y','width','height','tag'].includes(key))||!named(mark.canvasScope,1000)||!named(mark.imageId,200)||!['point','selection'].includes(mark.kind)||![mark.x,mark.y,mark.width,mark.height].every(Number.isFinite)||mark.x<0||mark.y<0||mark.width<0||mark.height<0||mark.x+mark.width>1||mark.y+mark.height>1||mark.kind==='point'&&(mark.width!==0||mark.height!==0)||mark.kind==='selection'&&(!mark.width||!mark.height))return false
  const tag=mark.tag
  if(!tag||tag.kind!=='image-annotation'||!tag.index||tag.index>999||!/^[A-Za-z0-9:_-]{1,200}$/.test(tag.id)||ids.has(tag.id)||!validMessageInlineContents({schema:1,parts:[tag]},tag.name))return false
  ids.add(tag.id)
 }
 return true
}
/** Plain message text and rich parts are derived together from the edited draft. */
export function materializeCanvasMarks(draft:string,marks?:readonly CanvasDraftMark[]):{prompt:string;inlineContents?:MessageInlineContents}{
 if(marks===undefined)return {prompt:draft.trim()}
 if(!validCanvasDraftMarks(marks))throw new Error('画布标记不可用')
 const source=draft.trim(),parts:MessageInlineContents['parts']=[],used=new Set<string>();let offset=0,found=false
 for(const match of source.matchAll(markPattern)){
  const mark=marks.find(item=>item.tag.id===match[1]&&String(item.tag.index)===match[2]);if(!mark||used.has(match[1]))throw new Error('画布标记已失效，请删除后重新添加')
  if(match.index!>offset)parts.push({kind:'text',text:source.slice(offset,match.index)})
  parts.push(cloneCanvasDraftMarks([mark])[0].tag);used.add(mark.tag.id);offset=match.index!+match[0].length;found=true
 }
 if(!found)return {prompt:source}
 if(offset<source.length)parts.push({kind:'text',text:source.slice(offset)})
 const inlineContents:MessageInlineContents={schema:1,parts},prompt=parts.map(inlinePartText).join('')
 if(!validMessageInlineContents(inlineContents,prompt))throw new Error('画布标记不可用')
 return {prompt,inlineContents}
}
/** A generated reference-request suffix is still part of the same message. */
export function appendInlinePrompt(inlineContents:MessageInlineContents|undefined,original:string,expanded:string):MessageInlineContents|undefined {
 if(!inlineContents)return
 if(!validMessageInlineContents(inlineContents,original)||!expanded.startsWith(original))throw new Error('画布标记与消息不一致')
 if(expanded===original)return structuredClone(inlineContents)
 const next:MessageInlineContents={schema:1,parts:[...structuredClone(inlineContents.parts),{kind:'text',text:expanded.slice(original.length)}]}
 if(!validMessageInlineContents(next,expanded))throw new Error('画布标记与消息不一致')
 return next
}
