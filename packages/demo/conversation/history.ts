import type {ConversationEntry} from './presentation'
export const HISTORY_WINDOW=60,HISTORY_PAGE=20
export interface HistoryRange {start:number;end:number}
export interface HistoryEntry {id:string;turnIds:string[]}
export interface ChatHistoryWindow {entries:()=>HistoryEntry[];range:()=>HistoryRange;render:(range:HistoryRange)=>Promise<void>}
export function historyEntries(entries:ConversationEntry[]):HistoryEntry[]{return entries.map(entry=>({id:entry.id,turnIds:entry.kind==='group'?entry.members.map(item=>item.id):[entry.id]}))}
export function historyRange(total:number,start=Math.max(0,total-HISTORY_WINDOW)):HistoryRange {start=Math.max(0,Math.min(start,Math.max(0,total-HISTORY_WINDOW)));return {start,end:Math.min(total,start+HISTORY_WINDOW)}}
export function historyForTurn(entries:HistoryEntry[],id?:string):HistoryRange {const index=id?entries.findIndex(entry=>entry.turnIds.includes(id)):-1;return historyRange(entries.length,index<0?undefined:index-Math.floor(HISTORY_WINDOW/2))}
export function shiftHistory(range:HistoryRange,total:number,direction:'earlier'|'later'):HistoryRange{return historyRange(total,range.start+(direction==='earlier'?-HISTORY_PAGE:HISTORY_PAGE))}
