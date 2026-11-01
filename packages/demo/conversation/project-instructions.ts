/** Local project history snapshots; they do not change a real project's instructions. */
export interface InstructionVersion {id:string;createdAt:number;author:string;instruction:string}
export interface ProjectInstructionHistory {projectId:string;status:'loading'|'error'|'ready';canView:boolean;canEdit:boolean;versions:InstructionVersion[];hasMore?:boolean;simulated:true}
const named=(value:unknown,max:number)=>typeof value==='string'&&!!value.trim()&&value.length<=max
const timestamp=(value:unknown)=>typeof value==='number'&&Number.isSafeInteger(value)&&value>0&&value<=8640000000000000
export function validProjectInstructionHistories(value:unknown):value is ProjectInstructionHistory[]{
 if(!Array.isArray(value)||value.length>100||new Set(value.map(item=>item?.projectId)).size!==value.length)return false
 return value.every(history=>{
  if(!history||typeof history!=='object'||Array.isArray(history)||Object.keys(history).some(key=>!['projectId','status','canView','canEdit','versions','hasMore','simulated'].includes(key))||!named(history.projectId,240)||!['loading','error','ready'].includes(history.status)||typeof history.canView!=='boolean'||typeof history.canEdit!=='boolean'||history.canEdit&&!history.canView||history.simulated!==true||history.hasMore!==undefined&&typeof history.hasMore!=='boolean'||!Array.isArray(history.versions)||history.versions.length>100||history.status!=='ready'&&history.versions.length>0)return false
  const versions=history.versions
  return new Set(versions.map((item:InstructionVersion)=>item?.id)).size===versions.length&&versions.every((item:InstructionVersion,index:number)=>item&&typeof item==='object'&&!Array.isArray(item)&&Object.keys(item).every(key=>['id','createdAt','author','instruction'].includes(key))&&named(item.id,240)&&timestamp(item.createdAt)&&named(item.author,200)&&typeof item.instruction==='string'&&item.instruction.length<=12000&&(!index||versions[index-1].createdAt>=item.createdAt))
 })
}
export function appliedInstructionVersion(history:ProjectInstructionHistory,at?:number):InstructionVersion|undefined {
 if(history.status!=='ready')return undefined
 return at===undefined?history.versions[0]:history.versions.find(version=>version.createdAt<=at)
}
/** Restoring copies a past version; callers must re-check the current version and permission. */
export function restoreInstructionVersion(history:ProjectInstructionHistory,versionId:string,expectedHead:string,newId:string,now:number,author:string):void {
 if(!history.canView||!history.canEdit||history.status!=='ready'||history.versions.length>=100||history.versions[0]?.id!==expectedHead||history.versions[0]?.id===versionId||!named(newId,240)||history.versions.some(version=>version.id===newId)||!timestamp(now)||!named(author,200))throw new Error('Instruction history is unavailable or changed')
 const selected=history.versions.find(version=>version.id===versionId),head=history.versions[0]
 if(!selected||!head||head.createdAt>=8640000000000000)throw new Error('Instruction version is unavailable')
 history.versions.unshift({id:newId,createdAt:Math.max(now,head.createdAt+1),author,instruction:selected.instruction})
}
