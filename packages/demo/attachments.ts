import {text} from './i18n'

/** Browser-only mock context. Raw files and image bytes are never persisted. */
export interface ChatAttachment {id:string;name:string;size:number;type:string;excerpt?:string}
export const MAX_CHAT_FILES=5
export const MAX_CHAT_FILE_SIZE=20*1024*1024
export function validateAttachments(files:ChatAttachment[]):void {
 if(!Array.isArray(files)||files.length>MAX_CHAT_FILES||files.some(file=>!file||typeof file.id!=='string'||!file.id||typeof file.name!=='string'||!file.name||file.name.length>255||typeof file.type!=='string'||!Number.isFinite(file.size)||file.size<0||file.size>MAX_CHAT_FILE_SIZE||file.excerpt!==undefined&&(typeof file.excerpt!=='string'||file.excerpt.length>4000))||new Set(files.map(file=>file.id)).size!==files.length)throw new Error(text('attachmentInvalid'))
}
export function fileSize(size:number):string {return size<1024?size+' B':size<1024*1024?Math.ceil(size/1024)+' KB':(size/1024/1024).toFixed(1)+' MB'}
