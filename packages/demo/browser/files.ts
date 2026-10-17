import {text} from '../i18n'
import {validateAttachments,MAX_CHAT_FILES,MAX_CHAT_FILE_SIZE,type ChatAttachment} from '../attachments'

import {rememberImages,chatFileId} from './image-files'
const textExtensions=/\.(txt|md|csv|json|log)$/i
export async function readChatFiles(files:File[],existing:ChatAttachment[]=[]):Promise<ChatAttachment[]> {
 const next=[...existing]
 for(const file of files){
  if(!textExtensions.test(file.name)&&!file.type.startsWith('image/')&&file.type!=='application/pdf')throw new Error(text('attachmentType'))
  if(file.size>MAX_CHAT_FILE_SIZE)throw new Error(text('attachmentInvalid'))
  const id=chatFileId(file)
  if(next.some(item=>item.id===id))continue
  if(next.length>=MAX_CHAT_FILES)throw new Error(text('attachmentInvalid'))
  const excerpt=textExtensions.test(file.name)?await file.slice(0,16000).text():undefined
  next.push({id,name:file.name,size:file.size,type:file.type||'text/plain',...(excerpt===undefined?{}:{excerpt:excerpt.slice(0,4000)})})
 }
 validateAttachments(next)
 rememberImages(files)
 return next
}
