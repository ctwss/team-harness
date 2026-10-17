import {MAX_CHAT_FILES,type ChatAttachment} from '../attachments'
// File handles stay in this tab only. No bytes, blob URLs or permissions enter storage/shares.
const images=new Map<string,File>()
export const chatFileId=(file:File)=>[file.name,file.size,file.lastModified].join(':')
export function rememberImages(files:File[]){for(const file of files){if(!file.type.startsWith('image/'))continue;const id=chatFileId(file);if(images.has(id))continue;images.set(id,file);while(images.size>MAX_CHAT_FILES)images.delete(images.keys().next().value!)}}
export function imageFile(file:ChatAttachment):File|undefined{return images.get(file.id)}
if(typeof window!=='undefined')window.addEventListener('pagehide',()=>images.clear())
