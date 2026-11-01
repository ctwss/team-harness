import {text} from './i18n'
import type {IconName} from './icons'
import {sameAgentEmail,validAgentEmail,type AgentEmail} from './conversation/agent-email'

/** Browser-only mock context. Uploaded originals and image bytes are never persisted. */
export type AttachmentUpload={status:'uploading';progress?:number}|{status:'error';error?:string}
export type SkillRecording={recordingId:string;state:'processing'}|{recordingId:string;state:'completed';workflowName:string;durationMs:number;actionCount:number;screenshotCount:number}
export interface UserPlanAttachment {createdAt?:number}
export interface ChatAttachment {id:string;name:string;size:number;type:string;excerpt?:string;reconstructedText?:true;agentEmail?:AgentEmail;voice?:true;upload?:AttachmentUpload;recording?:SkillRecording;userPlan?:UserPlanAttachment}
/** The reader shows a recorded email subject; file lists retain the original filename. */
export function attachmentPreviewTitle(file:ChatAttachment):string{return file.agentEmail?file.agentEmail.subject||text('agentEmailNoSubject'):file.name}
/** File identity includes recorded content metadata, not only its potentially reused ID. */
export function sameAttachment(a:ChatAttachment,b:ChatAttachment):boolean{return a.id===b.id&&a.name===b.name&&a.size===b.size&&a.type===b.type&&a.excerpt===b.excerpt&&a.reconstructedText===b.reconstructedText&&a.recording?.recordingId===b.recording?.recordingId&&sameAgentEmail(a.agentEmail,b.agentEmail)}
export const MAX_CHAT_FILES=5
export const MAX_CHAT_FILE_SIZE=20*1024*1024
export const CHAT_CODE_EXTENSIONS=['py','js','jsx','ts','tsx','json','sh','go','java','css','html','sql','yaml','yml'] as const
export const CHAT_TEXT_EXTENSIONS=['txt','md','markdown','csv','log','tex',...CHAT_CODE_EXTENSIONS] as const
export const CHAT_FILE_ACCEPT=[...CHAT_TEXT_EXTENSIONS.map(extension=>'.'+extension),'image/*','audio/*','video/*','.pdf','.zip','.docx','.xlsx','.pptx'].join(',')
const textExtensions:ReadonlySet<string>=new Set(CHAT_TEXT_EXTENSIONS),codeExtensions:ReadonlySet<string>=new Set(CHAT_CODE_EXTENSIONS)
const extension=(name:string)=>name.toLowerCase().split('.').at(-1)??''
export function isChatTextFile(name:string):boolean{return name.includes('.')&&textExtensions.has(extension(name))}
export function attachmentReady(file:ChatAttachment):boolean{return file.upload===undefined&&file.recording?.state!=='processing'}
export function attachmentUploadLabel(file:ChatAttachment):string|undefined {
 const upload=file.upload
 return upload?.status==='uploading'?text('attachmentUploading')+(upload.progress===undefined?'':' · '+upload.progress+'%'):upload?.status==='error'?upload.error||text('attachmentUploadFailed'):undefined
}
export function validateAttachments(files:ChatAttachment[]):void {
 if(!Array.isArray(files)||files.length>MAX_CHAT_FILES||files.some(file=>!file||typeof file.id!=='string'||!file.id||typeof file.name!=='string'||!file.name||file.name.length>255||typeof file.type!=='string'||!Number.isFinite(file.size)||file.size<0||file.size>MAX_CHAT_FILE_SIZE&&(file.upload?.status!=='error'||file.size>Number.MAX_SAFE_INTEGER)||file.excerpt!==undefined&&(typeof file.excerpt!=='string'||file.excerpt.length>4000)||file.reconstructedText!==undefined&&(file.reconstructedText!==true||typeof file.excerpt!=='string'||!file.type.startsWith('text/')||new TextEncoder().encode(file.excerpt).length!==file.size)||file.agentEmail!==undefined&&(file.type!=='application/vnd.team-harness.agent-email+json'||!validAgentEmail(file.agentEmail))||file.voice!==undefined&&(file.voice!==true||!file.type.startsWith('audio/'))||file.upload!==undefined&&!validAttachmentUpload(file.upload)||file.recording!==undefined&&(file.type!=='application/zip'||!validSkillRecording(file.recording))||file.userPlan!==undefined&&(!/\.(md|markdown)$/i.test(file.name)||!validUserPlan(file.userPlan)))||new Set(files.map(file=>file.id)).size!==files.length)throw new Error(text('attachmentInvalid'))
}
function validUserPlan(value:unknown):value is UserPlanAttachment {
 if(!value||typeof value!=='object'||Array.isArray(value))return false
 const plan=value as Record<string,unknown>,created=plan.createdAt
 return Object.keys(plan).every(key=>key==='createdAt')&&(created===undefined||typeof created==='number'&&Number.isSafeInteger(created)&&created>0&&created<=8640000000000000)
}
function validAttachmentUpload(value:unknown):value is AttachmentUpload {
 if(!value||typeof value!=='object'||Array.isArray(value))return false
 const upload=value as Record<string,unknown>
 if(upload.status==='uploading')return Object.keys(upload).every(key=>key==='status'||key==='progress')&&(upload.progress===undefined||typeof upload.progress==='number'&&Number.isInteger(upload.progress)&&upload.progress>=0&&upload.progress<=100)
 return upload.status==='error'&&Object.keys(upload).every(key=>key==='status'||key==='error')&&(upload.error===undefined||typeof upload.error==='string'&&upload.error.length<=300)
}
/** In-flight or failed uploads may be displayed, but cannot be submitted as finished files. */
function validSkillRecording(value:unknown):value is SkillRecording {
 if(!value||typeof value!=='object'||Array.isArray(value))return false
 const recording=value as Record<string,unknown>
 if(typeof recording.recordingId!=='string'||!recording.recordingId||recording.recordingId.length>240)return false
 if(recording.state==='processing')return Object.keys(recording).every(key=>key==='recordingId'||key==='state')
 return recording.state==='completed'&&Object.keys(recording).every(key=>['recordingId','state','workflowName','durationMs','actionCount','screenshotCount'].includes(key))&&typeof recording.workflowName==='string'&&!!recording.workflowName.trim()&&recording.workflowName.length<=200&&['durationMs','actionCount','screenshotCount'].every(key=>typeof recording[key]==='number'&&Number.isSafeInteger(recording[key])&&Number(recording[key])>=0)
}
export function validateReadyAttachments(files:ChatAttachment[]):void {validateAttachments(files);if(files.some(file=>file.recording?.state==='processing'))throw new Error(text('recordingIncomplete'));if(files.some(file=>!attachmentReady(file)))throw new Error(text('attachmentUploadIncomplete'))}
/** Recording metadata belongs to the file card, not to a live capture service. */
export function skillRecordingPresentation(file:ChatAttachment){
 const recording=file.recording,legacy=/^workflow-recording-[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}\.zip$/i.test(file.name)
 if(!recording&&!legacy)return undefined
 if(recording?.state==='processing')return {state:'processing' as const,title:text('recordingProcessing'),subtitle:undefined}
 if(!recording)return {state:'legacy' as const,title:text('recordingLabel'),subtitle:undefined}
 const seconds=Math.floor(recording.durationMs/1000),hours=Math.floor(seconds/3600),minutes=Math.floor(seconds%3600/60),time=(hours?hours+':':'')+String(minutes).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0')
 return {state:'completed' as const,title:text('recordingLabel')+' · '+recording.workflowName,subtitle:time+' · '+text('recordingActions').replace('{count}',String(recording.actionCount))+' · '+text('recordingScreenshots').replace('{count}',String(recording.screenshotCount))}
}
export function fileSize(size:number):string {return size<1024?size+' B':size<1024*1024?Math.ceil(size/1024)+' KB':(size/1024/1024).toFixed(1)+' MB'}

/** File type artwork is shared by sent attachments and assistant result files. */
export function fileTypeIcon(file:ChatAttachment):{kind:string;icon:IconName} {
 const name=file.name.toLowerCase().split(/[?#]/,1)[0].split(/[/\\]/).at(-1)??'',type=file.type.toLowerCase()
 if(file.agentEmail)return {kind:'email',icon:'mail'}
 if(type.startsWith('audio/'))return {kind:'audio',icon:'microphone'}
 if(type.startsWith('video/'))return {kind:'video',icon:'play'}
 if(type.startsWith('image/'))return {kind:'image',icon:'image'}
 if(/\.(xlsx?|ods|csv|tsv)$/.test(name)||/spreadsheet|text\/(csv|tab-separated-values)/.test(type))return {kind:'spreadsheet',icon:'listChecks'}
 if(/\.(pptx?|odp|fodp|ppsx?|sldx)$/.test(name)||/presentation|powerpoint/.test(type))return {kind:'slides',icon:'artifacts'}
 if(/\.(docx?|odt|fodt|rtf)$/.test(name)||/wordprocessing|msword/.test(type))return {kind:'document',icon:'tasks'}
 if(/\.pdf$/.test(name)||type==='application/pdf')return {kind:'pdf',icon:'file'}
 if(/\.(png|jpe?g|gif|webp|avif|bmp|svg|ico)$/.test(name))return {kind:'image',icon:'image'}
 if(/\.(mp3|wav|ogg|m4a|flac|aac)$/.test(name))return {kind:'audio',icon:'microphone'}
 if(/\.(mp4|mov|webm|mkv|avi)$/.test(name))return {kind:'video',icon:'play'}
 if(/\.(zip|tar|gz|7z|rar)$/.test(name)||/application\/(zip|x-tar|gzip)/.test(type))return {kind:'archive',icon:'archive'}
 if(type==='text/uri-list'||/\.(url|webloc)$/.test(name))return {kind:'link',icon:'globe'}
 if(name==='dockerfile'||name.includes('.')&&codeExtensions.has(extension(name))||/^(text\/x-|application\/(javascript|json))/.test(type))return {kind:'code',icon:'fileCode'}
 if(/\.(md|markdown|txt|log|tex|vtt|srt)$/.test(name)||type.startsWith('text/'))return {kind:'text',icon:'tasks'}
 return {kind:'file',icon:'file'}
}

/** File cards use the recorded type and size, not the availability of its original bytes. */
export function fileCardPresentation(file:ChatAttachment){
 const visual=fileTypeIcon(file).kind
 const kind=['email','audio','video','spreadsheet','pdf','code','text'].includes(visual)?visual:file.type.startsWith('text/')?'text':'file'
 const label=text(kind==='email'?'agentEmailLabel':kind==='audio'?'fileCardAudio':kind==='video'?'fileCardVideo':kind==='spreadsheet'?'fileCardSpreadsheet':kind==='pdf'?'filePdf':kind==='code'?'fileCardCode':kind==='text'?'fileCardText':'fileCardFile')
 const size=file.size<1024?file.size+' B':file.size<1024*1024?(file.size/1024).toFixed(2)+' KB':(file.size/1024/1024).toFixed(2)+' MB'
 return {kind,label,size}
}

/** Render structured excerpts according to the recorded file type, without executing them. */
export function attachmentReaderKind(file:ChatAttachment):'csv'|'code'|'markdown'|'audio'|'video'|'html'|'latex'|'pdf'|'archive'|'office'|'agent-email' {
 if(file.agentEmail)return 'agent-email'
 if(file.type.startsWith('audio/'))return 'audio'
 if(file.type.startsWith('video/'))return 'video'
 if(/\.zip$/i.test(file.name))return 'archive'
 if(/\.(docx|xlsx|pptx)$/i.test(file.name))return 'office'
 if(file.type==='text/html'||/\.html?$/i.test(file.name))return 'html'
 if(file.type==='application/pdf'||/\.pdf$/i.test(file.name))return 'pdf'
 if(/\.tex$/i.test(file.name)||file.type==='application/x-tex'||file.type==='text/x-tex')return 'latex'
 if(file.type==='text/csv'||/\.csv$/i.test(file.name))return 'csv'
 if(file.name.includes('.')&&codeExtensions.has(extension(file.name))||/^(?:text\/x-|application\/(?:javascript|json))/.test(file.type))return 'code'
 return 'markdown'
}
/** RFC-style quoted cells; the input is an already bounded preview, not a file parser. */
export function attachmentCsv(source:string):string[][] {
 const rows:string[][]=[],row:string[]=[]
 let value='',quoted=false
 for(let i=0;i<source.length;i++){
  const char=source[i]
  if(char==='"'&&quoted&&source[i+1]==='"'){value+='"';i++}
  else if(char==='"'&&(quoted||!value))quoted=!quoted
  else if(!quoted&&(char===','||char==='\n'||char==='\r')){row.push(value);value='';if(char!==','){rows.push(row.splice(0));if(char==='\r'&&source[i+1]==='\n')i++}}
  else value+=char
 }
 if(value||row.length||!rows.length){row.push(value);rows.push(row)}
 return rows
}
