import {attachmentReady,MAX_CHAT_FILES,type ChatAttachment} from '../attachments'
// Original media, PDF, Office, ZIP and HTML handles stay in this tab only; no bytes or URLs enter storage/shares.
const files=new Map<string,File>()
const htmlFiles=new Map<string,File>()
const fileIds=new WeakMap<File,string>()
const sessionId=Date.now().toString(36)+'-'+Math.random().toString(36).slice(2)
let fileSequence=0
/** Metadata is useful for duplicate selection, but is not a unique file identity. */
export const localFileKey=(file:File)=>[file.name,file.size,file.lastModified].join(':')
export function chatFileId(file:File):string {
 let id=fileIds.get(file)
 if(!id){id='local:'+file.lastModified+':'+sessionId+':'+ ++fileSequence;fileIds.set(file,id)}
 return id
}
/** Keep duplicate selection behavior for both old metadata IDs and new local IDs. */
export function sameLocalFileSelection(file:File,attachment:ChatAttachment):boolean {
 const key=localFileKey(file)
 return attachment.name===file.name&&attachment.size===file.size&&attachment.type===(file.type||'text/plain')&&(attachment.id===key||attachment.id.startsWith('local:'+file.lastModified+':'))
}
export function rememberFiles(input:File[]){for(const file of input){const store=/^(image|audio|video)\//.test(file.type)||file.type==='application/pdf'||/\.(zip|docx|xlsx|pptx)$/i.test(file.name)?files:file.type==='text/html'||/\.html?$/i.test(file.name)?htmlFiles:undefined;if(!store)continue;const id=chatFileId(file);if(store.has(id))continue;store.set(id,file);while(store.size>MAX_CHAT_FILES)store.delete(store.keys().next().value!)}}
export function localFile(file:ChatAttachment):File|undefined{
 if(!attachmentReady(file))return
 const raw=/^(image|audio|video)\//.test(file.type)||file.type==='application/pdf'||/\.(zip|docx|xlsx|pptx)$/i.test(file.name)?files.get(file.id):htmlFiles.get(file.id)
 return raw&&raw.name===file.name&&raw.size===file.size&&(raw.type||'text/plain')===file.type?raw:undefined
}
if(typeof window!=='undefined')window.addEventListener('pagehide',()=>{files.clear();htmlFiles.clear()})
