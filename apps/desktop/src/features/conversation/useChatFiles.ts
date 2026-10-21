import {useEffect,useRef,useState} from 'react'
import {readChatFilesPartial,type ChatFileIssue,type ChatFileProgress} from '../../../../../packages/demo/browser/files'
import {type ChatAttachment} from '../../../../../packages/demo/attachments'

/** A pending browser read cannot publish into a disposed composer. */
export function useChatFiles(files:ChatAttachment[],onChange:(files:ChatAttachment[])=>void,notify:(value:string)=>void){
 const [reading,setReading]=useState(false),[issues,setIssues]=useState<ChatFileIssue[]>([]),[failed,setFailed]=useState<File[]>([]),[progress,setProgress]=useState<ChatFileProgress>()
 const pending=useRef(false),alive=useRef(true)
 useEffect(()=>{alive.current=true;return()=>{alive.current=false}},[])
 const addFiles=async(selected:File[])=>{
  if(!selected.length||pending.current)return
  pending.current=true;setReading(true);setIssues([]);setFailed([])
  try{const result=await readChatFilesPartial(selected,files,value=>{if(alive.current)setProgress(value)});if(alive.current){onChange(result.files);setIssues(result.errors);setFailed(result.errors.map(item=>item.file))}}
  catch(error){if(alive.current)notify(error instanceof Error?error.message:String(error))}
  finally{pending.current=false;if(alive.current){setReading(false);setProgress(undefined)}}
 }
 const retry=()=>{if(failed.length)void addFiles(failed)}
 const dismiss=()=>{setIssues([]);setFailed([])}
 return {reading,pending,progress,issues,canRetry:failed.length>0,addFiles,retry,dismiss}
}
