import {useEffect,useRef,useState} from 'react'
import {readChatFiles} from '../../../../../packages/demo/browser/files'
import {type ChatAttachment} from '../../../../../packages/demo/attachments'

/** A pending browser read cannot publish into a disposed composer. */
export function useChatFiles(files:ChatAttachment[],onChange:(files:ChatAttachment[])=>void,notify:(value:string)=>void){
 const [reading,setReading]=useState(false),pending=useRef(false),alive=useRef(true)
 useEffect(()=>{alive.current=true;return()=>{alive.current=false}},[])
 const addFiles=async(selected:File[])=>{
  if(!selected.length||pending.current)return
  pending.current=true;setReading(true)
  try{const next=await readChatFiles(selected,files);if(alive.current)onChange(next)}
  catch(error){if(alive.current)notify(error instanceof Error?error.message:String(error))}
  finally{pending.current=false;if(alive.current)setReading(false)}
 }
 return {reading,pending,addFiles}
}
