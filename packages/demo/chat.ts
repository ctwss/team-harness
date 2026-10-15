import type { Snapshot,Task,ConversationWork,ChatEventStatus } from './model'
import {text,type Word} from './i18n'

export interface TaskActivityView {busy:boolean;paused:boolean;generating:boolean;defaultExpanded:boolean;summary:Word;events:NonNullable<Task['events']>}
/** A read-only projection of the current turn, without a fabricated workflow. */
export function taskActivity(task:Task):TaskActivityView {
 const busy=task.status==='queued'||task.status==='running'
 const paused=busy&&task.pausedAt!==undefined
 const generating=busy&&!paused
 const defaultExpanded=task.status==='failed'
 const summary:Word=paused?'waitingControl':task.status==='queued'?'queued':task.status==='running'?'chatStreaming':task.status==='succeeded'||task.status==='approved'?'chatSettled':task.status
 return {busy,paused,generating,defaultExpanded,summary,events:task.events??[{status:paused?'waitingControl':task.status,at:task.started}]}
}
export function activityEventLabel(status:ChatEventStatus):Word {return status==='succeeded'?'chatSettled':status}

export function presentChatTurn(data:Snapshot,task:Task) {
 const response=answerFor(data,task),activity=taskActivity(task)
 const statusLabel:Word=activity.paused?'waitingControl':activity.busy?'chatStreaming':task.status==='failed'?'chatFailed':task.status==='cancelled'?'chatInterrupted':'chatSettled'
 return {task,bot:data.bots.find(bot=>bot.id===task.botId),response,blocks:chatBlocks(response),busy:activity.busy,generating:activity.generating,statusLabel,activity}
}

/** Browser-only mock context. Raw files and image bytes are never persisted. */
export interface ChatAttachment {id:string;name:string;size:number;type:string;excerpt?:string}
export const MAX_CHAT_FILES=5
export const MAX_CHAT_FILE_SIZE=20*1024*1024
const textExtensions=/\.(txt|md|csv|json|log)$/i
export function validateAttachments(files:ChatAttachment[]):void {
 if(!Array.isArray(files)||files.length>MAX_CHAT_FILES||files.some(file=>!file||typeof file.id!=='string'||!file.id||typeof file.name!=='string'||!file.name||file.name.length>255||typeof file.type!=='string'||!Number.isFinite(file.size)||file.size<0||file.size>MAX_CHAT_FILE_SIZE||file.excerpt!==undefined&&(typeof file.excerpt!=='string'||file.excerpt.length>4000))||new Set(files.map(file=>file.id)).size!==files.length)throw new Error(text('attachmentInvalid'))
}
export async function readChatFiles(files:File[],existing:ChatAttachment[]=[]):Promise<ChatAttachment[]> {
 const next=[...existing]
 for(const file of files){
  if(!textExtensions.test(file.name)&&!file.type.startsWith('image/')&&file.type!=='application/pdf')throw new Error(text('attachmentType'))
  if(file.size>MAX_CHAT_FILE_SIZE)throw new Error(text('attachmentInvalid'))
  const id=[file.name,file.size,file.lastModified].join(':')
  if(next.some(item=>item.id===id))continue
  if(next.length>=MAX_CHAT_FILES)throw new Error(text('attachmentInvalid'))
  const excerpt=textExtensions.test(file.name)?await file.slice(0,16000).text():undefined
  next.push({id,name:file.name,size:file.size,type:file.type||'text/plain',...(excerpt===undefined?{}:{excerpt:excerpt.slice(0,4000)})})
 }
 validateAttachments(next)
 return next
}
export function fileSize(size:number):string {return size<1024?size+' B':size<1024*1024?Math.ceil(size/1024)+' KB':(size/1024/1024).toFixed(1)+' MB'}
export function conversationTasks(data:Snapshot,id:string):Task[]{
 const turns:Task[]=[],seen=new Set<string>()
 let task=data.tasks.find(item=>item.id===id)
 while(task&&!seen.has(task.id)){seen.add(task.id);turns.unshift(task);task=data.tasks.find(item=>item.id===task?.parentTaskId)}
 return turns
}
/** Stable UI scope for a draft across all turns in one conversation. */
export function conversationKey(data:Snapshot,id?:string):string {
 return id?conversationTasks(data,id)[0]?.id??id:'new'
}
export function conversationWork(data:Snapshot,id:string):ConversationWork|undefined {
 const root=conversationTasks(data,id)[0]
 return data.conversationWork.find(work=>work.rootTaskId===root?.id)
}
export function conversationFiles(data:Snapshot,id:string):ChatAttachment[] {
 const found=new Map<string,ChatAttachment>()
 for(const task of conversationTasks(data,id))for(const file of task.attachments??[])found.set(file.id,file)
 return [...found.values()]
}
/** Deterministic demo response, produced by the same task scheduler as its artifact. */
export function mockAnswer(data:Snapshot,task:Task):string {
 if(task.chatOnly)return text('chatQuickReply')+'\n\n'+task.prompt+'\n\n'+text('chatMockDisclosure')
 const bot=data.bots.find(item=>item.id===task.botId),machine=data.machines.find(item=>item.id===task.machineId)
 const prompt=task.prompt.slice(0,180),count=conversationTasks(data,task.id).length
 const context=(task.attachments??[]).map(file=>'- '+file.name+(file.excerpt?'：'+file.excerpt.trim().slice(0,160):'（'+text('attachmentMetadata')+'）')).join('\n')
 return (count>1?text('chatContinueReply'):text('chatFirstReply'))+'\n\n'+prompt+(context?'\n\n## '+text('chatContextHeading')+'\n'+context:'')+'\n\n## '+text('chatDeliveryHeading')+'\n'+(bot?.name??'Agent')+' · '+(bot?.provider??'DSH')+' @ '+(machine?.name??'')+'\n'+text('chatDeliveryReply')+'\n\n'+text('chatMockDisclosure')
}
export function answerFor(data:Snapshot,task:Task):string {return task.answer??(['succeeded','approved'].includes(task.status)?mockAnswer(data,task):'')}
export function streamedAnswer(data:Snapshot,task:Task,now:number):string {
 const full=mockAnswer(data,task),elapsed=now-task.started
 return full.slice(0,Math.floor(full.length*Math.max(0,Math.min(1,(elapsed-600)/7000))))
}
/** Safe subset: text, headings, list items and fenced code; no raw HTML execution. */
export function chatBlocks(value:string):{key:number;kind:'paragraph'|'heading'|'item'|'code';text:string}[]{
 const blocks:{key:number;kind:'paragraph'|'heading'|'item'|'code';text:string}[]=[]
 let code:string[]|undefined,codeKey=0,offset=0
 for(const line of value.split('\n')){
  const key=offset;offset+=line.length+1
  if(line.startsWith('```')){if(code){blocks.push({key:codeKey,kind:'code',text:code.join('\n')});code=undefined}else{code=[];codeKey=key}continue}
  if(code){code.push(line);continue}
  if(!line.trim())continue
  blocks.push(line.startsWith('## ')?{key,kind:'heading',text:line.slice(3)}:line.startsWith('- ')?{key,kind:'item',text:line.slice(2)}:{key,kind:'paragraph',text:line})
 }
 if(code)blocks.push({key:codeKey,kind:'code',text:code.join('\n')})
 return blocks
}
