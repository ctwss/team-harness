const key='team-harness.project-scroll.desktop.v1'
const limit=200
const positions=new Map<string,number>()
let loaded=false,timer:ReturnType<typeof setTimeout>|undefined
const projectKey=(value:string)=>value.startsWith('["project-code",')&&value.length<=4096

/** Keep only project-file positions in this browser tab, not document contents. */
export function projectScrollPositions(){
 if(!loaded){
  loaded=true
  try{
   const saved:unknown=JSON.parse(sessionStorage.getItem(key)??'[]')
   if(Array.isArray(saved))for(const item of saved.slice(-limit))if(Array.isArray(item)&&typeof item[0]==='string'&&projectKey(item[0])&&typeof item[1]==='number'&&Number.isFinite(item[1])&&item[1]>=0)positions.set(item[0],item[1])
  }catch{/* Storage may be unavailable or invalid; reading still works in memory. */}
 }
 return positions
}
export function flushProjectScroll(){
 clearTimeout(timer);timer=undefined
 try{sessionStorage.setItem(key,JSON.stringify([...positions].filter(([name])=>projectKey(name)).slice(-limit)))}catch{/* Preserve the in-memory position if storage is unavailable. */}
}
export function scheduleProjectScroll(name:string){
 if(!projectKey(name))return
 const value=positions.get(name)
 if(value!==undefined){positions.delete(name);positions.set(name,value)}
 clearTimeout(timer);timer=setTimeout(flushProjectScroll,150)
}
export function clearProjectScroll(){
 positions.clear();clearTimeout(timer);timer=undefined
 try{sessionStorage.removeItem(key)}catch{/* Storage is optional. */}
}
