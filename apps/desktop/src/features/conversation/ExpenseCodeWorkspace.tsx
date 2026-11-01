import {useEffect,useRef,useState} from 'react'
import {recordedExpenseSource,recordedExpenseTodo,recordedExpenseTree} from '../../../../../packages/demo/mock/recorded-expense-tool'
import type {RecordedTraceDetail} from '../../../../../packages/demo/model'
import type {ExpenseCodeView} from '../../../../../packages/demo/artifacts/view-state'
import {copyBrowserText} from '../../../../../packages/demo/web-ui'
import {text as t} from '../../../../../packages/demo/i18n'
import {Icon} from '../../ui/Icon'
import {ChatMarkdown} from './ChatMarkdown'

export function ExpenseCodeWorkspace({recorded,onPreview,embedded=false,release,view,onView}:{recorded:Extract<RecordedTraceDetail,{kind:'file'}>;onPreview?:()=>void;embedded?:boolean;release?:1|2|3;view?:ExpenseCodeView;onView?:(view:ExpenseCodeView)=>void}){
 const [local,setLocal]=useState<ExpenseCodeView>({file:'policy',sourceView:false}),current=view??local
 const [result,setResult]=useState<{source:string;html?:string}>(),[copyState,setCopyState]=useState<'copied'|'failed'>()
 const timer=useRef<ReturnType<typeof setTimeout>|undefined>(undefined),alive=useRef(true)
 const todoAvailable=embedded&&release===3,showTodo=todoAvailable&&current.file==='todo',sourceView=current.sourceView
 const source=showTodo?recordedExpenseTodo:recordedExpenseSource(recorded),language=showTodo?'markdown':'typescript'
 useEffect(()=>{alive.current=true;return()=>{alive.current=false;clearTimeout(timer.current)}},[])
 useEffect(()=>{let active=true;void import('../../../../../packages/demo/browser/code-highlight').then(module=>module.highlightCode(source,language,'editor')).then(html=>{if(active)setResult({source,html})}).catch(()=>{if(active)setResult({source})});return()=>{active=false}},[source,language])
 const html=result?.source===source?result.html:undefined
 function change(patch:Partial<ExpenseCodeView>){const next={...current,...patch};if(onView)onView(next);else setLocal(next);setCopyState(undefined)}
 async function copy(){const ok=await copyBrowserText(source);if(!alive.current)return;clearTimeout(timer.current);setCopyState(ok?'copied':'failed');timer.current=setTimeout(()=>setCopyState(undefined),1200)}
 return <section className="th-expense-code-workspace" data-testid="tool-detail" data-tool-kind="file">
  {!embedded&&<div className="th-expense-code-toolbar"><button type="button" disabled={!onPreview} onClick={onPreview}><Icon name="browser" size={15}/> 预览</button><button type="button" aria-pressed="true">〈〉 代码</button><button type="button" disabled title="未采集此面板" aria-label="设置未采集"><Icon name="settings" size={15}/></button><button type="button" disabled title="未采集此面板" aria-label="数据库未采集">▤</button></div>}
  <div className="th-expense-code-body"><aside className="th-expense-code-tree" aria-label="已观察到的项目文件">{recordedExpenseTree.map(name=>name==='TODO.md'&&todoAvailable?<button type="button" key={name} className="th-expense-tree-file" data-testid="expense-todo-file" aria-current={showTodo?'page':undefined} onClick={()=>{if(!showTodo)change({file:'todo',sourceView:false})}}><span>▤</span>{name}</button>:<div key={name} data-selected={name==='lib'&&!showTodo||undefined}><span>{['.expo','app','assets','components','constants','drizzle','hooks','lib','scripts','server'].includes(name)?'›':'▤'}</span>{name}{name==='lib'&&<small data-selected={!showTodo||undefined}><button type="button" data-testid="expense-policy-file" aria-current={!showTodo?'page':undefined} onClick={()=>change({file:'policy',sourceView:false})}>expense-policy.ts</button></small>}</div>)}</aside>
   <div className="th-expense-code-file"><header><span>{showTodo?<strong>TODO.md</strong>:<>lib / <strong>expense-policy.ts</strong></>}</span><span className="th-expense-file-actions">{showTodo&&<button type="button" data-testid="expense-todo-toggle" aria-label={sourceView?'显示预览':'显示代码'} title={sourceView?'显示预览':'显示代码'} onClick={()=>change({sourceView:!sourceView})}><Icon name={sourceView?'browser':'fileCode'} size={16}/></button>}<button type="button" data-testid="expense-code-copy" aria-label={copyState==='copied'?t('chatCopied'):showTodo?'复制本地重建内容':'复制已观察代码片段'} title={copyState==='copied'?t('chatCopied'):showTodo?'复制本地重建内容':'复制已观察代码片段'} onClick={()=>void copy()}><Icon name={copyState==='copied'?'check':'copy'} size={16}/></button><button type="button" disabled aria-label="原文件未取得，不能下载" title="原文件未取得，不能下载"><Icon name="download" size={16}/></button></span></header>
    <p>{showTodo?'根据官方可见内容重建的 v3 本地模拟，未取得原文件。':embedded?'官方录屏中 v2 的片段，并非当前版本的完整文件。':'本地回放：仅记录了官方画面中的代码片段，并非完整文件。'}</p>
    {showTodo&&!sourceView?<div className="th-expense-document" data-testid="expense-todo-preview"><ChatMarkdown text={source}/></div>:<div data-testid="tool-output" data-kind="file" data-format={showTodo?'markdown':undefined}>{html?<div dangerouslySetInnerHTML={{__html:html}}/>:<pre>{source.split('\n').map((line,index)=><span key={index}><i>{index+1}</i><code>{line||' '}</code></span>)}</pre>}</div>}
    <span className="th-expense-copy-status" role="status">{copyState?t(copyState==='copied'?'chatCopied':'copyFailed'):''}</span>
   </div>
  </div>
 </section>
}
