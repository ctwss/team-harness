/** Local-only data for the interactive focus-list sample, shared by both clients. */
export interface FocusList {schema:1;next:number;filter:'all'|'open'|'done';items:{id:number;title:string;done:boolean}[];timer:{remaining:number;endsAt?:number;itemId?:number}}
export type FocusAction={type:'add';title:string}|{type:'toggle'|'remove';id:number}|{type:'filter';filter:FocusList['filter']}|{type:'timer-start';now:number}|{type:'timer-pause';now:number}|{type:'timer-reset';now:number}|{type:'timer-link';id?:number}
export function focusFilterLabel(filter:FocusList['filter'],open:number,total:number,release:1|2,recordedCounts:boolean):string {
 if(filter==='all')return '全部'+(recordedCounts?' '+total:'')
 if(filter==='open')return '未完成'+(release===2?'（'+open+'）':recordedCounts?' '+open:'')
 return '已完成'
}
export const emptyFocusList=():FocusList=>({schema:1,next:1,filter:'all',items:[],timer:{remaining:1500}})
export function focusSeconds(state:FocusList,now:number):number{return state.timer.endsAt===undefined?state.timer.remaining:Math.max(0,Math.ceil((state.timer.endsAt-now)/1000))}
export function changeFocusList(state:FocusList,action:FocusAction):FocusList {
 if(action.type==='filter')return {...state,filter:action.filter}
 if(action.type==='timer-link')return action.id===undefined||state.items.some(item=>item.id===action.id)?{...state,timer:{...state.timer,itemId:action.id}}:state
 if(action.type==='timer-reset')return {...state,timer:{...state.timer,remaining:1500,endsAt:undefined}}
 if(action.type==='timer-pause')return {...state,timer:{...state.timer,remaining:focusSeconds(state,action.now),endsAt:undefined}}
 if(action.type==='timer-start'){const remaining=focusSeconds(state,action.now);return state.timer.endsAt!==undefined||remaining<=0?state:{...state,timer:{...state.timer,endsAt:action.now+remaining*1000}}}
 if(action.type==='add'){
  const title=action.title.trim()
  if(!title||title.length>160||state.items.length>=100)return state
  return {...state,next:state.next+1,items:[...state.items,{id:state.next,title,done:false}]}
 }
 return {...state,items:action.type==='remove'?state.items.filter(item=>item.id!==action.id):state.items.map(item=>item.id===action.id?{...item,done:!item.done}:item),...(action.type==='remove'&&state.timer.itemId===action.id?{timer:{...state.timer,itemId:undefined}}:{})}
}
export const FOCUS_LISTS_STORAGE_KEY='team-harness.focus-lists.v1'
function lists(storage:Pick<Storage,'getItem'>):Record<string,unknown> {
 try{const value=JSON.parse(storage.getItem(FOCUS_LISTS_STORAGE_KEY)??'{}');return value&&typeof value==='object'&&!Array.isArray(value)?value:{}}catch{return {}}
}
export function loadFocusList(storage:Pick<Storage,'getItem'>,scope:string):FocusList {
 try{
  const value=lists(storage)[scope] as FocusList|null
  if(value?.schema===1&&Number.isSafeInteger(value.next)&&value.next>0&&['all','open','done'].includes(value.filter)&&Array.isArray(value.items)&&value.items.length<=100&&value.items.every(item=>Number.isSafeInteger(item.id)&&item.id>0&&item.id<value.next&&typeof item.title==='string'&&item.title.length>0&&item.title.length<=160&&typeof item.done==='boolean')&&new Set(value.items.map(item=>item.id)).size===value.items.length){
   const timer=value.timer??{remaining:1500}
   if(Number.isSafeInteger(timer.remaining)&&timer.remaining>=0&&timer.remaining<=1500&&(timer.endsAt===undefined||Number.isFinite(timer.endsAt))&&(timer.itemId===undefined||value.items.some(item=>item.id===timer.itemId)))return {...value,timer}
  }
 }catch{/* Invalid local preview data is discarded, not executed. */}
 return emptyFocusList()
}
export function saveFocusList(storage:Pick<Storage,'getItem'|'setItem'>,scope:string,state:FocusList):void {storage.setItem(FOCUS_LISTS_STORAGE_KEY,JSON.stringify({...lists(storage),[scope]:state}))}
