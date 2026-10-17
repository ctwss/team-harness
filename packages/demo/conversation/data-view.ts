import type {ChatAttachment} from '../attachments'
export interface ConversationData {name:string;headers:string[];rows:string[][];numeric:boolean;limited:boolean}
/** Small CSV excerpts only; quoted commas/newlines remain text, never markup. */
export function conversationData(files:readonly ChatAttachment[]):ConversationData|undefined{
 const file=files.find(file=>/\.csv$/i.test(file.name)&&file.excerpt)
 if(!file?.excerpt)return
 const excerptLimited=file.size>new TextEncoder().encode(file.excerpt).length
 const records:string[][]=[];let row:string[]=[],cell='',quoted=false
 for(let i=0;i<file.excerpt.length;i++){const ch=file.excerpt[i];if(ch==='"'){if(quoted&&file.excerpt[i+1]==='"'){cell+='"';i++}else quoted=!quoted}else if(!quoted&&(ch===','||ch==='\n')){row.push(cell.replace(/\r$/,''));cell='';if(ch==='\n'){records.push(row);row=[]}}else cell+=ch}
 if(quoted&&!excerptLimited)return
 row.push(cell.replace(/\r$/,''));if(!excerptLimited&&row.some(cell=>cell.length))records.push(row)
 const [headers,...rows]=records
 if(!headers||headers.length<2||rows.length===0||rows.some(row=>row.length!==headers.length))return
 const values=rows.slice(0,20).map(row=>row.slice(0,5))
 return {name:file.name,headers:headers.slice(0,5),rows:values,numeric:values.every(row=>row[1].trim()!==''&&Number.isFinite(Number(row[1]))&&Number(row[1])>=0),limited:excerptLimited||rows.length>20||headers.length>5}
}
export function dataRows(data:ConversationData,sorted:boolean){return sorted&&data.numeric?data.rows.slice().sort((a,b)=>Number(b[1])-Number(a[1])):data.rows}
