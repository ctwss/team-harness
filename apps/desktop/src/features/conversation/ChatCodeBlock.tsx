import {loadChunk} from '../../framework/chunks'
import {useEffect,useRef,useState} from 'react'
import {CodeBlock} from '@deepseek-ai/dsh-client-ui-primitives'
import {CodeToolbar} from '@deepseek-ai/dsh-client-ui-primitives/src/CodeToolbar.tsx'
import {copyBrowserText} from '../../../../../packages/demo/web-ui'
import {markdownLabels} from '../../ui/markdown-labels'

/** Keep DSH's streaming renderer; settled chat uses the shared cross-client palette. */
export function ChatCodeBlock({code,lang,streaming}:{code:string;lang?:string;streaming:boolean}){
 const source=code.endsWith('\n')?code.slice(0,-1):code,language=lang??'',key=language+'\0'+source
 const [result,setResult]=useState<{key:string;html?:string}>(),[copied,setCopied]=useState(false)
 const timer=useRef<ReturnType<typeof setTimeout>>(),alive=useRef(true)
 useEffect(()=>{alive.current=true;return()=>{alive.current=false;clearTimeout(timer.current)}},[])
 useEffect(()=>{
  if(streaming)return
  let active=true
  void loadChunk<typeof import('../../../../../packages/demo/browser/code-highlight')>('code-highlight').then(module=>module.highlightCode(source,language)).then(html=>{if(active)setResult({key,html})}).catch(()=>{if(active)setResult({key})})
  return()=>{active=false}
 },[key,language,source,streaming])
 async function copy(){
  if(!await copyBrowserText(source)||!alive.current)return
  clearTimeout(timer.current);setCopied(true);timer.current=setTimeout(()=>setCopied(false),1000)
 }
 const current=!streaming&&result?.key===key?result:undefined
 const labels=markdownLabels.code
 const toolbarLabels={...labels.toolbarLabels!,codeLabel:lang||labels.toolbarLabels!.codeLabel}
 return <div className="th-chat-code-container" data-markdown-loading={!streaming&&!current||undefined}>{!current?.html?<CodeBlock code={code} lang={lang} streaming={streaming} wrap={false} {...labels} toolbarLabels={toolbarLabels}/>:<div className="md-code-block" data-code-wrap="false"><CodeToolbar lang={lang} labels={toolbarLabels} copyLabel={labels.copyLabel} copiedLabel={labels.copiedLabel} copied={copied} wrapped={false} onCopy={()=>void copy()}/><div className="th-chat-code-highlight" data-code-block-content dangerouslySetInnerHTML={{__html:current.html}}/></div>}</div>
}
