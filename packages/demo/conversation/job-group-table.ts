import type {JobTraceItem} from '../model'

const object=(value:unknown):value is Record<string,unknown>=>value!==null&&typeof value==='object'&&!Array.isArray(value)
function parseObject(value:string|undefined):Record<string,unknown>|undefined {
 if(!value)return
 try{const parsed:unknown=JSON.parse(value);return object(parsed)?parsed:undefined}catch{return}
}

/** Follow the recorded uniform schema; do not infer columns from unlike results. */
export function jobTableColumns(jobs:readonly JobTraceItem[]):string[]|undefined {
 const schema=jobs[0]?.resultSchema
 if(!schema||jobs.some(job=>job.resultSchema!==schema))return
 const properties=parseObject(schema)?.properties
 if(!object(properties))return
 const columns=Object.keys(properties)
 return columns.length&&columns.length<=100?columns:undefined
}
export type JobTableCell={text:string;hint?:'truncated'|'too-large'}
export function jobTableCells(job:JobTraceItem,columns:string[]|undefined):JobTableCell[] {
 if(!columns)return [{text:job.resultPreview??'',hint:job.resultPreviewTruncated?'truncated':undefined}]
 const output=parseObject(job.resultPreview)
 return columns.map(column=>{
  const value=output&&Object.hasOwn(output,column)?output[column]:undefined
  const formatted=value==null?'':typeof value==='string'?value:JSON.stringify(value)
  if(job.status==='succeeded'&&!formatted&&!output&&job.resultPreview&&job.resultPreviewTruncated)return {text:'结果过大',hint:'too-large'}
  if(job.status==='succeeded'&&!formatted&&(!!job.resultPreview&&!output||job.resultPreviewTruncated))return {text:'—'}
  return {text:formatted??'',hint:formatted&&job.resultPreviewTruncated?'truncated':undefined}
 })
}

export const JOB_TABLE_ROW_HEIGHT=40
export const JOB_TABLE_VIEW_HEIGHT=420
/** Above 60 rows the original table virtualizes instead of discarding old rows. */
export function jobTableWindow(count:number,scrollTop:number){
 if(count<=60)return {start:0,end:count,top:0,bottom:0}
 const start=Math.max(0,Math.min(Math.max(0,count-Math.ceil(JOB_TABLE_VIEW_HEIGHT/JOB_TABLE_ROW_HEIGHT)),Math.floor(Math.max(0,scrollTop)/JOB_TABLE_ROW_HEIGHT)-3))
 const end=Math.min(count,start+Math.ceil(JOB_TABLE_VIEW_HEIGHT/JOB_TABLE_ROW_HEIGHT)+7)
 return {start,end,top:start*JOB_TABLE_ROW_HEIGHT,bottom:(count-end)*JOB_TABLE_ROW_HEIGHT}
}
