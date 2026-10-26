import type {ConversationTimeline} from './presentation'
import {messagePlainText,messageSource,type MessageRole} from './message-text'
import {taskAtAttempt} from './attempts'

export interface ConversationSearchDocument {key:string;turnId:string;role:MessageRole;attempt:number;text:string;quotable:boolean}
export interface ConversationMatch {document:ConversationSearchDocument;start:number;end:number}
const cache=new Map<string,string>()
function plain(source:string):string{const cached=cache.get(source);if(typeof cached==='string')return cached;const value=messagePlainText(source);cache.set(source,value);if(cache.size>256)cache.delete(cache.keys().next().value!);return value}
export function conversationSearchDocuments(timeline:ConversationTimeline):ConversationSearchDocument[]{
 return timeline.flatMap(item=>{
  if(item.kind==='message')return [{key:item.id,turnId:item.id,role:'user' as const,attempt:0,text:plain(item.message.content),quotable:false}]
  const {task,response}=item.turn
  const documents:ConversationSearchDocument[]=[]
  for(const attempt of [...(task.attemptHistory??[]).map(item=>item.attempt),task.attempt]){
   const source=taskAtAttempt(task,attempt)!
   for(const role of ['user','assistant'] as const){
    const value=role==='assistant'&&attempt===task.attempt?response:messageSource(task,role,attempt)??''
    if(value)documents.push({key:task.id+':'+role+':'+attempt,turnId:task.id,role,attempt,text:plain(value),quotable:role==='user'||!['queued','running'].includes(source.status)&&!!messageSource(task,role,attempt)})
   }
  }
  return documents
 })
}
/** Literal matching preserves original UTF-16 offsets, including case-fold expansions. */
export function findConversationMatches(documents:ConversationSearchDocument[],query:string):ConversationMatch[]{
 const needle=query.trim().replace(/\s+/gu,' ')
 if(!needle)return []
 const escaped=needle.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),expression=new RegExp(escaped,'giu')
 return documents.flatMap(document=>Array.from(document.text.matchAll(expression),match=>({document,start:match.index!,end:match.index!+match[0].length})))
}
