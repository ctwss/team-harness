import {text} from './i18n'
/** Read-only navigation data and fixed-pitch windowing shared by both clients. */
export interface TurnSummary {id:string;number:number;kind?:'turn'|'message'|'collaboration';prompt:string;response:string}
export function plainSummary(value:string):string {return value.replace(/^\s*(?:[-+*]|\d+[.)])\s+/gm,'').replace(/```[\s\S]*?(?:```|$)/g,' [代码] ').replace(/!?(\[([^\]]*)\])\([^)]*\)/g,'$2').replace(/<[^>]*>/g,'').replace(/[#*_`>|~]/g,'').replace(/\s+/g,' ').trim().slice(0,320)}
export function turnSummaries(turns:readonly {task:{id:string;prompt:string};response:string}[]):TurnSummary[]{return turns.map((turn,index)=>({id:turn.task.id,number:index+1,prompt:plainSummary(turn.task.prompt),response:plainSummary(turn.response)}))}
export const TURN_PITCH=10
export const TURN_INSET=6
export function turnWindow(count:number,offset:number,height:number,focused=-1):number[]{
 const start=Math.max(0,Math.floor((offset-TURN_INSET)/TURN_PITCH)-3),end=Math.min(count,Math.ceil((offset+height)/TURN_PITCH)+3)
 const indexes=Array.from({length:Math.max(0,end-start)},(_,i)=>start+i)
 if(focused>=0&&focused<count&&!indexes.includes(focused))indexes.push(focused)
 return indexes.sort((a,b)=>a-b)
}

export function turnNavigationLabel(item:TurnSummary):string{return item.kind==='message'?text('memberMessage'):item.kind==='collaboration'?text('collaborationRecord'):text('turnJump')+' '+item.number+' '+text('turnUnit')}
