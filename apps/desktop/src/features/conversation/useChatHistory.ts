import {useLayoutEffect,useRef,useState} from 'react'
import {conversationEntries,type ConversationTimeline} from '../../../../../packages/demo/conversation/presentation'
import {historyEntries,historyForTurn,type ChatHistoryWindow,type HistoryRange} from '../../../../../packages/demo/conversation/history'
import {chatReadingAnchor,type ChatReadingStorage} from '../../../../../packages/demo/web-ui'

/** React commits the requested range before the scroll owner measures its anchors. */
export function useChatHistory(timeline:ConversationTimeline,scope:string,storage?:ChatReadingStorage){
 const entries=conversationEntries(timeline),metadata=historyEntries(entries)
 const [range,setRange]=useState(()=>historyForTurn(metadata,chatReadingAnchor(scope,storage)))
 const current=useRef({metadata,range})
 useLayoutEffect(()=>{current.current={metadata,range}},[metadata,range])
 const pending=useRef<(()=>void)[]>([])
 useLayoutEffect(()=>{pending.current.splice(0).forEach(resolve=>resolve())},[range])
 useLayoutEffect(()=>()=>{pending.current.splice(0).forEach(resolve=>resolve())},[])
 const history=useRef<ChatHistoryWindow>({entries:()=>current.current.metadata,range:()=>current.current.range,render:(next:HistoryRange)=>{
  if(next.start===current.current.range.start&&next.end===current.current.range.end)return Promise.resolve()
  return new Promise<void>(resolve=>{pending.current.push(resolve);setRange(next)})
 }})
 return {entries:entries.slice(range.start,range.end),range,history:history.current}
}
