import {useEffect,useRef,useState} from 'react'
import type {WorkTraceItem} from '../../../../../packages/demo/model'
import type {MarkdownResource,MarkdownResources} from '../../../../../packages/demo/conversation/markdown-resources'
import {copyBrowserText} from '../../../../../packages/demo/web-ui'
import {text as t} from '../../../../../packages/demo/i18n'
import {Icon} from '../../ui/Icon'
import {ChatMarkdown} from './ChatMarkdown'

export function JobSummary({item,onOpen,resources,onResource}:{item:Extract<WorkTraceItem,{type:'job-summary'}>;onOpen?:()=>void;resources?:MarkdownResources;onResource?:(resource:MarkdownResource,trigger:HTMLElement)=>void}){
 const [feedback,setFeedback]=useState<'copied'|'failed'>(),timer=useRef<ReturnType<typeof setTimeout>|undefined>(undefined),alive=useRef(true)
 useEffect(()=>{alive.current=true;return()=>{alive.current=false;clearTimeout(timer.current)}},[])
 async function copy(){
  const copied=await copyBrowserText(item.content)
  if(!alive.current)return
  clearTimeout(timer.current);setFeedback(copied?'copied':'failed')
  timer.current=setTimeout(()=>setFeedback(undefined),1200)
 }
 const author=<><Icon name="team" size={24}/><span>{item.agent}</span></>
 return <div className="th-job-summary" data-testid="job-summary" data-step-item-id={item.id} data-job-id={item.jobId}>
  {onOpen?<button type="button" className="th-job-author" data-testid="job-summary-author" aria-label={t('openChildSummary')+' · '+item.agent} onClick={onOpen}>{author}</button>:<div className="th-job-author">{author}</div>}
  <div className="th-job-summary-body"><ChatMarkdown text={item.content} resources={resources} onResource={onResource}/><button type="button" className="th-job-summary-copy" data-testid="job-summary-copy" aria-label={t(feedback==='copied'?'chatCopied':'copyChildSummary')} title={t(feedback==='copied'?'chatCopied':'copyChildSummary')} onClick={()=>void copy()}><Icon name={feedback==='copied'?'check':'copy'} size={18}/></button></div>
  <span className="th-job-summary-status" role="status">{feedback?t(feedback==='copied'?'chatCopied':'copyFailed'):''}</span>
 </div>
}
