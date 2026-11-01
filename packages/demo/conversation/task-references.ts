/** A separately recorded reference beside a user message, never a remote session lookup. */
export interface UserTaskReference {sessionId:string;title?:string;available:boolean;simulated:true}

export function validUserTaskReferences(value:unknown):value is UserTaskReference[] {
 if(!Array.isArray(value)||value.length>50)return false
 const ids=new Set<string>()
 for(const item of value){
  if(!item||typeof item!=='object'||Array.isArray(item)||Object.keys(item).some(key=>!['sessionId','title','available','simulated'].includes(key)))return false
  if(typeof item.sessionId!=='string'||!item.sessionId.trim()||item.sessionId.length>240||ids.has(item.sessionId))return false
  if(item.title!==undefined&&(typeof item.title!=='string'||!item.title.trim()||item.title.length>200)||typeof item.available!=='boolean'||item.simulated!==true)return false
  ids.add(item.sessionId)
 }
 return true
}
