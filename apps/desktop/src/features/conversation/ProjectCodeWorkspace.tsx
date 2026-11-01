import {useEffect,useRef,useState} from 'react'
import type {ProjectCodeWorkspace as Workspace} from '../../../../../packages/demo/conversation/project-code'
import type {CodeWorkspaceView} from '../../../../../packages/demo/artifacts/view-state'
import {copyBrowserText} from '../../../../../packages/demo/web-ui'
import {text as t} from '../../../../../packages/demo/i18n'
import {Icon} from '../../ui/Icon'
import {ChatMarkdown} from './ChatMarkdown'

/** Renders only project files supplied by the selected event or artifact. */
export function ProjectCodeWorkspace({workspace,onPreview,embedded=false,version,view,onView}:{workspace:Workspace;onPreview?:()=>void;embedded?:boolean;version?:number;view?:CodeWorkspaceView;onView?:(view:CodeWorkspaceView)=>void}){
 const files=workspace.files.filter(file=>file.minVersion===undefined||embedded&&(version??0)>=file.minVersion)
 const [local,setLocal]=useState<CodeWorkspaceView>({file:files[0].id,sourceView:false}),current=view??local
 const selected=files.find(file=>file.id===current.file)??files[0],source=selected.content,markdown=selected.language==='markdown',sourceView=current.sourceView,notice=embedded&&selected.embeddedNotice||selected.notice
 const [result,setResult]=useState<{source:string;html?:string}>(),[copyState,setCopyState]=useState<'copied'|'failed'>()
 const timer=useRef<ReturnType<typeof setTimeout>|undefined>(undefined),alive=useRef(true)
 useEffect(()=>{alive.current=true;return()=>{alive.current=false;clearTimeout(timer.current)}},[])
 useEffect(()=>{let active=true;void import('../../../../../packages/demo/browser/code-highlight').then(module=>module.highlightCode(source,selected.language,'editor')).then(html=>{if(active)setResult({source,html})}).catch(()=>{if(active)setResult({source})});return()=>{active=false}},[source,selected.language])
 const html=result?.source===source?result.html:undefined
 function change(patch:Partial<CodeWorkspaceView>){const next={...current,...patch};if(onView)onView(next);else setLocal(next);setCopyState(undefined)}
 async function copy(){const ok=await copyBrowserText(source);if(!alive.current)return;clearTimeout(timer.current);setCopyState(ok?'copied':'failed');timer.current=setTimeout(()=>setCopyState(undefined),1200)}
 const select=(file:Workspace['files'][number])=>change({file:file.id,sourceView:false})
 return <section className="th-project-code-workspace" data-testid="tool-detail" data-tool-kind="file">
  {!embedded&&<div className="th-project-code-toolbar"><button type="button" disabled={!onPreview} onClick={onPreview}><Icon name="browser" size={15}/> 预览</button><button type="button" aria-pressed="true">〈〉 代码</button><button type="button" disabled title="未采集此面板" aria-label="设置未采集"><Icon name="settings" size={15}/></button><button type="button" disabled title="未采集此面板" aria-label="数据库未采集">▤</button></div>}
  <div className="th-project-code-body"><aside className="th-project-code-tree" aria-label="已观察到的项目文件">{workspace.tree.map(entry=>{
   const direct=files.find(file=>file.path===entry.name),children=files.filter(file=>file.path.startsWith(entry.name+'/'))
   return direct?<button type="button" key={entry.name} className="th-project-tree-file" data-testid="project-code-file" data-code-file-id={direct.id} aria-current={selected.id===direct.id?'page':undefined} onClick={()=>select(direct)}><span>▤</span>{entry.name}</button>:<div key={entry.name} data-selected={children.some(file=>file.id===selected.id)||undefined}><span>{entry.folder?'›':'▤'}</span>{entry.name}{children.map(file=><small key={file.id} data-selected={selected.id===file.id||undefined}><button type="button" data-testid="project-code-file" data-code-file-id={file.id} aria-current={selected.id===file.id?'page':undefined} onClick={()=>select(file)}>{file.path.slice(entry.name.length+1)}</button></small>)}</div>
  })}</aside>
   <div className="th-project-code-file"><header><span className="th-project-file-heading"><span>{selected.path.split('/').map((part,index,all)=><span key={index}>{index>0?' / ':''}{index===all.length-1?<strong>{part}</strong>:part}</span>)}</span><span className="th-project-file-provenance" data-testid="project-code-provenance" title={notice}>{t('recordedLocal')}<span className="th-project-file-provenance-detail">{notice}</span></span></span><span className="th-project-file-actions">{markdown&&<button type="button" data-testid="project-code-preview-toggle" aria-label={sourceView?'显示预览':'显示代码'} title={sourceView?'显示预览':'显示代码'} onClick={()=>change({sourceView:!sourceView})}><Icon name={sourceView?'browser':'fileCode'} size={16}/></button>}<button type="button" data-testid="project-code-copy" aria-label={copyState==='copied'?t('chatCopied'):'复制文件内容'} title={copyState==='copied'?t('chatCopied'):'复制文件内容'} onClick={()=>void copy()}><Icon name={copyState==='copied'?'check':'copy'} size={16}/></button><button type="button" disabled aria-label="原文件未取得，不能下载" title="原文件未取得，不能下载"><Icon name="download" size={16}/></button></span></header>
    {markdown&&!sourceView?<div className="th-project-document" data-testid="project-code-markdown-preview"><ChatMarkdown text={source}/></div>:<div data-testid="tool-output" data-kind="file" data-format={markdown?'markdown':undefined}>{html?<div dangerouslySetInnerHTML={{__html:html}}/>:<pre>{source.split('\n').map((line,index)=><span key={index}><i>{index+1}</i><code>{line||' '}</code></span>)}</pre>}</div>}
    <span className="th-project-copy-status" role="status">{copyState?t(copyState==='copied'?'chatCopied':'copyFailed'):''}</span>
   </div>
  </div>
 </section>
}
