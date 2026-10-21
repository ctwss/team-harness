import {text} from '../i18n'
import {validateAttachments,MAX_CHAT_FILES,MAX_CHAT_FILE_SIZE,type ChatAttachment} from '../attachments'

import {rememberImages,chatFileId} from './image-files'
const textExtensions=/\.(txt|md|csv|json|log)$/i
export interface ChatFileIssue {name:string;message:string;file:File}
export interface ChatFileBatch {files:ChatAttachment[];errors:ChatFileIssue[]}
export interface ChatFileProgress {current:number;total:number;name:string}
/** Read files independently so one rejected file cannot discard the valid ones in the same batch. */
export async function readChatFilesPartial(files:File[],existing:ChatAttachment[]=[],onProgress?:(progress:ChatFileProgress)=>void):Promise<ChatFileBatch> {
 const next=[...existing],errors:ChatFileIssue[]=[],accepted:File[]=[]
 for(let index=0;index<files.length;index++){
  const file=files[index]
  onProgress?.({current:index+1,total:files.length,name:file.name})
  try{
   if(!textExtensions.test(file.name)&&!file.type.startsWith('image/')&&file.type!=='application/pdf')throw new Error(text('attachmentType'))
   if(file.size>MAX_CHAT_FILE_SIZE)throw new Error(text('attachmentInvalid'))
   const id=chatFileId(file)
   if(next.some(item=>item.id===id))continue
   if(next.length>=MAX_CHAT_FILES)throw new Error(text('attachmentInvalid'))
   const excerpt=textExtensions.test(file.name)?await file.slice(0,16000).text():undefined
   next.push({id,name:file.name,size:file.size,type:file.type||'text/plain',...(excerpt===undefined?{}:{excerpt:excerpt.slice(0,4000)})})
   accepted.push(file)
  }catch(error){errors.push({name:file.name,message:error instanceof Error?error.message:String(error),file})}
 }
 validateAttachments(next)
 rememberImages(accepted)
 return {files:next,errors}
}
export async function readChatFiles(files:File[],existing:ChatAttachment[]=[]):Promise<ChatAttachment[]> {
 const result=await readChatFilesPartial(files,existing)
 if(result.errors.length)throw new Error(result.errors[0].message)
 return result.files
}
