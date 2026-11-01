const record=(value:unknown):value is Record<string,unknown>=>!!value&&typeof value==='object'&&!Array.isArray(value)
const same=(a:unknown,b:unknown)=>JSON.stringify(a)===JSON.stringify(b)
const sameExcept=(a:Record<string,unknown>,b:Record<string,unknown>,allowed:Set<string>)=>[...new Set([...Object.keys(a),...Object.keys(b)])].every(key=>allowed.has(key)||same(a[key],b[key]))

/** Table formatting can change borders and marks, never row order, text, spans or other cell data. */
export function tableFormattingPreservesContent(before:unknown,after:unknown):boolean {
 if(!Array.isArray(before)||!Array.isArray(after)||before.length!==after.length)return false
 const cellKeys=new Set(['border','borders','content']),contentKeys=new Set(['bold','fontStyle','underline','strike','text'])
 return before.every((row,index)=>Array.isArray(row)&&Array.isArray(after[index])&&row.length===after[index].length&&row.every((cell,column)=>{
  const next=after[index][column];if(!record(cell)||!record(next)||!sameExcept(cell,next,cellKeys))return false
  const content=record(cell.content)?cell.content:{},nextContent=record(next.content)?next.content:{}
  return (content.text??'')===(nextContent.text??'')&&sameExcept(content,nextContent,contentKeys)
 }))
}
const cellStyleKeys=new Set(['fill','border','borders','content'])
const cellTextStyleKeys=new Set(['text','fontFamily','fontSize','color','lineHeight','align','bold','fontStyle','underline','strike'])
/** A cell formatting operation cannot change its text, span or unrelated data. */
export function cellFormattingPreservesContent(before:unknown,after:unknown):boolean {
 if(!record(before)||!record(after)||!sameExcept(before,after,cellStyleKeys))return false
 const content=record(before.content)?before.content:{},next=record(after.content)?after.content:{}
 return (content.text??'')===(next.text??'')&&sameExcept(content,next,cellTextStyleKeys)
}
