import {waitingForAnswer} from './question'
import type {Task,WorkTraceGroup,WorkTraceItem} from '../model'
import {text,type Word} from '../i18n'
import {projectTurnDelivery,type TurnDelivery} from './delivery'

export type WorkTraceState='running'|'waiting'|'stopped'|'failed'|'completed'
export interface WorkTraceGroupView {id:string;title:string;items:WorkTraceItem[];state:WorkTraceState;statusLabel:string;defaultVisibleIds:string[]}
const stateLabels:Record<WorkTraceState,Word>={running:'running',waiting:'waitingControl',stopped:'cancelled',failed:'failed',completed:'chatSettled'}
function groupState(task:Task,group:WorkTraceGroup,latest:boolean):WorkTraceState {
 const tools=group.items.filter((item):item is Extract<WorkTraceItem,{type:'tool'}>=>item.type==='tool')
 if(tools.some(item=>item.status==='failed'))return 'failed'
 if(tools.length&&tools.every(item=>item.status==='succeeded'))return 'completed'
 if(!tools.length&&!latest)return 'completed'
 if(task.status==='failed')return 'failed'
 if(task.status==='cancelled')return 'stopped'
 if(['queued','running'].includes(task.status))return task.pausedAt!==undefined||waitingForAnswer(task)?'waiting':'running'
 return tools.length?'stopped':'completed'
}
export function projectWorkTrace(task:Task,delivery:TurnDelivery=projectTurnDelivery(task)):WorkTraceGroupView[] {
 const groups=(task.workTrace?.schema===1?task.workTrace.groups:[]).filter(group=>group.items.length>0),latest=groups.length-1
 const final=delivery.canCollapse
 return groups.map((group,index)=>{
  const state=groupState(task,group,index===latest)
  let visible:WorkTraceItem[]=[]
  if(index===latest&&!final){
   let start=group.items.length-1
   for(let cursor=group.items.length-1;cursor>=0;cursor-=1){if(group.items[cursor].type==='chat'){start=cursor;break}}
   visible=group.items.slice(Math.max(0,start))
  }
  if(state==='failed'){
   const failed=group.items.findIndex(item=>item.type==='tool'&&item.status==='failed')
   if(failed>=0)visible=group.items.slice(Math.max(0,failed-1))
  }
  return {id:group.id,title:group.title,items:group.items,state,statusLabel:text(stateLabels[state]),defaultVisibleIds:visible.map(item=>item.id)}
 })
}
export type {WorkTraceGroup,WorkTraceItem}

type ToolItem=Extract<WorkTraceItem,{type:'tool'}>
export type WorkTraceBlock=Extract<WorkTraceItem,{type:'chat'}>|{id:string;type:'tools';items:ToolItem[];summary:string;visibleIds:string[];canToggle:boolean}

/** Narration stays in reading order; only consecutive tool records share a disclosure. */
export function workTraceBlocks(group:WorkTraceGroupView):WorkTraceBlock[] {
 const blocks:WorkTraceBlock[]=[]
 let batches=0
 for(const item of group.items){
  if(item.type==='chat'){blocks.push(item);continue}
  const previous=blocks.at(-1)
  if(previous?.type==='tools')previous.items.push(item)
  else blocks.push({id:batches++===0?group.id:group.id+':'+item.id,type:'tools',items:[item],summary:'',visibleIds:[],canToggle:false})
 }
 for(const block of blocks){
  if(block.type!=='tools')continue
  block.summary=completedToolSummary(block.items)
  // Keep the last completed tool tail until final delivery or a newer narration.
  block.visibleIds=block.items.filter(item=>group.defaultVisibleIds.includes(item.id)&&(group.state==='completed'||item.status!=='succeeded')).map(item=>item.id)
  block.canToggle=block.visibleIds.length<block.items.length
 }
 return blocks
}

/** Use saved operation semantics, rather than guessing from a tool title. */
export function toolIcon(item:Extract<WorkTraceItem,{type:'tool'}>):'terminal'|'team'|'tasks'|'edit'|'browser'|'search' {
 if(item.tool==='terminal'||item.tool==='team')return item.tool
 if(item.tool==='file')return item.output?.kind==='file'&&item.output.operation==='write'?'edit':'tasks'
 return item.output?.kind==='browser'&&item.output.query?'search':'browser'
}
export function workTraceSummary(task:Task):string {
 return completedToolSummary(task.workTrace?.groups.flatMap(group=>group.items)??[])
}
function completedToolSummary(items:readonly WorkTraceItem[]):string {
 const counts={search:0,browse:0,browser:0,read:0,write:0,file:0,terminal:0,team:0}
 for(const item of items){
  if(item.type!=='tool'||item.status!=='succeeded')continue
  const output=item.output
  if(item.tool==='browser')counts[output?.kind==='browser'&&output.query?'search':output?.kind==='browser'&&output.url?'browse':'browser']++
  else if(item.tool==='file')counts[output?.kind==='file'?output.operation==='write'?'write':'read':'file']++
  else counts[item.tool]++
 }
 const labels={search:'processSearchCount',browse:'processBrowseCount',browser:'processBrowserCount',read:'processReadCount',write:'processWriteCount',file:'processFileCount',terminal:'processTerminalCount',team:'processTeamCount'} as const
 return (Object.keys(counts) as (keyof typeof counts)[]).filter(key=>counts[key]>0).map(key=>text(labels[key]).replace('{count}',String(counts[key]))).join(' · ')
}
