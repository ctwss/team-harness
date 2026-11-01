/** Recorded memory changes and an optional, explicitly local demonstration snapshot. */
export interface MemoryEntry {id:string;content:string;previous?:string;updatedAt?:number}
export type MemorySnapshot={kind:'summary';summary:string;edits:string[]}|{kind:'list';items:MemoryEntry[]}
export interface MemoryUpdateEvent {id:string;type:'memory-update';timestamp:number;brief?:string;created?:MemoryEntry[];updated?:MemoryEntry[];deleted?:MemoryEntry[];snapshot?:MemorySnapshot}

export function validMemoryUpdate(event:MemoryUpdateEvent):boolean {
 const bounded=(value:unknown,max:number)=>typeof value==='string'&&value.length<=max
 const entries=(items:unknown):items is MemoryEntry[]=>{
  if(!Array.isArray(items)||items.length>100)return false
  const ids=new Set<string>()
  return items.every(item=>{
   if(!item||typeof item!=='object'||Object.keys(item).some(key=>!['id','content','previous','updatedAt'].includes(key))||!bounded(item.id,200)||!item.id||ids.has(item.id)||!bounded(item.content,4000)||item.previous!==undefined&&!bounded(item.previous,4000)||item.updatedAt!==undefined&&!Number.isFinite(item.updatedAt))return false
   ids.add(item.id);return true
  })
 }
 if(!event||typeof event!=='object'||Object.keys(event).some(key=>!['id','type','timestamp','brief','created','updated','deleted','snapshot'].includes(key))||!bounded(event.id,200)||!event.id||event.type!=='memory-update'||!Number.isFinite(event.timestamp)||event.brief!==undefined&&!bounded(event.brief,4000)||event.created!==undefined&&!entries(event.created)||event.updated!==undefined&&!entries(event.updated)||event.deleted!==undefined&&!entries(event.deleted))return false
 const snapshot=event.snapshot
 if(snapshot===undefined)return true
 if(!snapshot||typeof snapshot!=='object')return false
 if(snapshot.kind==='summary')return Object.keys(snapshot).every(key=>['kind','summary','edits'].includes(key))&&bounded(snapshot.summary,32000)&&Array.isArray(snapshot.edits)&&snapshot.edits.length<=100&&snapshot.edits.every(edit=>bounded(edit,4000))
 if(snapshot.kind==='list')return Object.keys(snapshot).every(key=>['kind','items'].includes(key))&&entries(snapshot.items)
 return false
}

/** Copy nested collections before a local mock edit; Vue values can be proxies. */
export function copyMemorySnapshot(snapshot:MemorySnapshot):MemorySnapshot {
 return snapshot.kind==='summary'?{...snapshot,edits:[...snapshot.edits]}:{...snapshot,items:snapshot.items.map(item=>({...item}))}
}
