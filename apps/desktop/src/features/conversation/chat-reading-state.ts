import type {ChatReadingStorage,ReadingPosition} from '../../../../../packages/demo/web-ui'

const key='team-harness.chat-reading.desktop.v1',limit=100
const positions=new Map<string,ReadingPosition>()
let loaded=false,generation=0,timer:ReturnType<typeof setTimeout>|undefined
function load(){
 if(loaded)return
 loaded=true
 try{
  const saved:unknown=JSON.parse(sessionStorage.getItem(key)??'[]')
  if(Array.isArray(saved))for(const entry of saved.slice(-limit)){
   if(!Array.isArray(entry)||typeof entry[0]!=='string'||!entry[0]||entry[0].length>4096)continue
   const value=entry[1] as ReadingPosition|undefined,reading=value?.reading
   if(typeof value?.following!=='boolean'||reading!==undefined&&(!reading||typeof reading.id!=='string'||!reading.id||reading.id.length>4096||typeof reading.offset!=='number'||!Number.isFinite(reading.offset)))continue
   if(!value.following&&!reading)continue
   positions.set(entry[0],{following:value.following,...(reading?{reading:{id:reading.id,offset:reading.offset}}:{})})
  }
 }catch{/* Continue with page-local reading state when storage is unavailable. */}
}
function flush(){
 clearTimeout(timer);timer=undefined
 try{sessionStorage.setItem(key,JSON.stringify([...positions].slice(-limit)))}catch{/* Reading still works without storage. */}
}
/** The adapter persists only semantic turn anchors and is invalidated on reset. */
export function createChatReadingStorage():ChatReadingStorage{
 const ownGeneration=generation
 return {
  load:scope=>{if(ownGeneration!==generation)return;load();return positions.get(scope)},
  save:(scope,position)=>{if(ownGeneration!==generation||!scope)return;load();positions.delete(scope);positions.set(scope,position);while(positions.size>limit)positions.delete(positions.keys().next().value!);clearTimeout(timer);timer=setTimeout(flush,150)},
  flush:()=>{if(ownGeneration===generation)flush()},
 }
}
export function clearDesktopChatReading(){
 generation++;positions.clear();loaded=true;clearTimeout(timer);timer=undefined
 try{sessionStorage.removeItem(key)}catch{/* Storage is optional. */}
}
