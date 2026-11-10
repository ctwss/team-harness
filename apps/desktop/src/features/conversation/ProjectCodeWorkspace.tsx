import {loadChunk} from '../../framework/chunks'
import {useEffect,useLayoutEffect,useRef,useState} from 'react'
import {projectCodeFiles,toggleProjectFolder,type ProjectCodeWorkspace as Workspace} from '../../../../../packages/demo/conversation/project-code'
import type {CodeWorkspaceView} from '../../../../../packages/demo/artifacts/view-state'
import {copyBrowserText} from '../../../../../packages/demo/web-ui'
import {text as t} from '../../../../../packages/demo/i18n'
import {Icon} from '../../ui/Icon'
import {ChatMarkdown} from './ChatMarkdown'
import css from './ProjectCodeWorkspace.module.css'

/** File types are visual cues only; file identity and access remain model-owned. */
function ProjectFileIcon({path}:{path:string}){
 const name=path.split('/').pop()?.toLowerCase()??''
 const kind=name==='.gitignore'?'git':/\.tsx?$/.test(name)?'ts':/\.[cm]?jsx?$/.test(name)?'js':/\.json$/.test(name)?'json':/\.css$/.test(name)?'css':/\.(md|mdx)$/.test(name)?'document':name==='.npmrc'?'config':'file'
 return <span className={css.fileIcon} data-file-kind={kind} aria-hidden="true">{kind==='ts'?'TS':kind==='js'?'JS':kind==='json'?'{}':kind==='css'?'#':kind==='config'?'‹›':<Icon name={kind==='git'?'subagents':kind==='document'?'tasks':'file'} size={14}/>}</span>
}

/** Renders only project files supplied by the selected event or artifact. */
export function ProjectCodeWorkspace({workspace,scrollScope,onPreview,onAdmin,embedded=false,version,view,onView}:{workspace:Workspace;scrollScope:string;onPreview?:()=>void;onAdmin?:(mode:'settings'|'database')=>void;embedded?:boolean;version?:number;view?:CodeWorkspaceView;onView?:(view:CodeWorkspaceView)=>void}){
 const files=projectCodeFiles(workspace,version)
 const [local,setLocal]=useState<CodeWorkspaceView>({file:files[0].id,sourceView:false}),current=view??local
 const selected=files.find(file=>file.id===current.file)??files[0],source=selected.content,markdown=selected.language==='markdown',sourceView=current.sourceView,notice=embedded&&selected.embeddedNotice||selected.notice
 const horizontalSource=embedded
 const scrollIdentity=['project-code',scrollScope,workspace.id,version??null,selected.id,sourceView?'source':'preview']
 const expandedFolders=current.expandedFolders??[]
 const [result,setResult]=useState<{source:string;language:string;html?:string}>(),[copyState,setCopyState]=useState<'copied'|'failed'>()
 const timer=useRef<ReturnType<typeof setTimeout>|undefined>(undefined),alive=useRef(true),copyGeneration=useRef(0)
 useEffect(()=>{alive.current=true;return()=>{alive.current=false;clearTimeout(timer.current)}},[])
 useLayoutEffect(()=>{copyGeneration.current++;clearTimeout(timer.current);setCopyState(undefined)},[scrollScope,workspace.id,version,selected.id,source])
 useEffect(()=>{let active=true;const language=selected.language;void loadChunk<typeof import('../../../../../packages/demo/browser/code-highlight')>('code-highlight').then(module=>module.highlightCode(source,language,'editor')).then(html=>{if(active)setResult({source,language,html})}).catch(()=>{if(active)setResult({source,language})});return()=>{active=false}},[source,selected.language])
 const html=result?.source===source&&result.language===selected.language?result.html:undefined
 function change(patch:Partial<CodeWorkspaceView>){if(patch.file!==undefined&&patch.file!==selected.id)copyGeneration.current++;clearTimeout(timer.current);const next={...current,...patch};if(onView)onView(next);else setLocal(next);setCopyState(undefined)}
 async function copy(){const generation=++copyGeneration.current;clearTimeout(timer.current);setCopyState(undefined);const ok=await copyBrowserText(source);if(!alive.current||generation!==copyGeneration.current)return;setCopyState(ok?'copied':'failed');timer.current=setTimeout(()=>{if(generation===copyGeneration.current)setCopyState(undefined)},1200)}
 const select=(file:Workspace['files'][number])=>change({file:file.id,sourceView:false})
 return <section className={'th-project-code-workspace '+css.layout} data-testid="tool-detail" data-tool-kind="file" data-project-embedded={embedded?'true':undefined}>
  {!embedded&&<div className="th-project-code-toolbar"><button type="button" disabled={!onPreview} onClick={onPreview}><Icon name="browser" size={15}/> 预览</button><button type="button" aria-pressed="true">〈〉 代码</button><button type="button" disabled={!onAdmin} title={onAdmin?t('projectSettings'):'未采集此面板'} aria-label={onAdmin?t('projectSettings'):'设置未采集'} onClick={()=>onAdmin?.('settings')}><Icon name="settings" size={15}/></button><button type="button" disabled={!onAdmin} title={onAdmin?t('projectDatabase'):'未采集此面板'} aria-label={onAdmin?t('projectDatabase'):'数据库未采集'} onClick={()=>onAdmin?.('database')}>▤</button></div>}
  <div className="th-project-code-body"><aside className="th-project-code-tree" aria-label="已观察到的项目文件">{workspace.tree.map(entry=>{
   const direct=files.find(file=>file.path===entry.name),children=files.filter(file=>file.path.startsWith(entry.name+'/'))
   if(direct)return <button type="button" key={entry.name} className="th-project-tree-file" data-testid="project-code-file" data-code-file-id={direct.id} aria-current={selected.id===direct.id?'page':undefined} onClick={()=>select(direct)}><ProjectFileIcon path={entry.name}/>{entry.name}</button>
   if(!entry.folder)return <div key={entry.name}><ProjectFileIcon path={entry.name}/>{entry.name}</div>
   const expanded=expandedFolders.includes(entry.name)
   return <div key={entry.name}><button type="button" data-testid="project-code-folder" data-folder-name={entry.name} aria-expanded={expanded} onClick={()=>change(toggleProjectFolder(current,entry.name))}><span aria-hidden="true"><Icon name={expanded?'down':'chevron'} size={13}/></span>{entry.name}</button>{expanded&&(children.length?children.map(file=><small key={file.id} data-selected={selected.id===file.id||undefined}><button type="button" data-testid="project-code-file" data-code-file-id={file.id} aria-current={selected.id===file.id?'page':undefined} onClick={()=>select(file)}><ProjectFileIcon path={file.path}/>{file.path.slice(entry.name.length+1)}</button></small>):<small data-testid="project-folder-unrecorded">{t('projectFolderNotRecorded')}</small>)}</div>
  })}</aside>
   <div className="th-project-code-file" role="region" aria-label={'文件内容 · '+selected.path} tabIndex={0} data-resource-scroll={JSON.stringify(scrollIdentity)}><header><span className="th-project-file-heading"><span>{selected.path.split('/').map((part,index,all)=><span key={index}>{index>0?' / ':''}{index===all.length-1?<strong>{part}</strong>:part}</span>)}</span><span className="th-project-file-provenance" data-testid="project-code-provenance" title={notice}>{t('recordedLocal')}<span className="th-project-file-provenance-detail">{notice}</span></span></span><span className="th-project-file-actions">{markdown&&<button type="button" data-testid="project-code-preview-toggle" aria-label={sourceView?'显示预览':'显示代码'} title={sourceView?'显示预览':'显示代码'} onClick={()=>change({sourceView:!sourceView})}><Icon name={embedded?(sourceView?'eye':'codeXml'):(sourceView?'browser':'fileCode')} size={16}/></button>}<button type="button" data-testid="project-code-copy" aria-label={copyState==='copied'?t('chatCopied'):'复制文件内容'} title={copyState==='copied'?t('chatCopied'):'复制文件内容'} onClick={()=>void copy()}><Icon name={copyState==='copied'?'check':'copy'} size={16}/></button><button type="button" disabled aria-label="原文件未取得，不能下载" title="原文件未取得，不能下载"><Icon name="download" size={16}/></button></span></header>
    {markdown&&!sourceView?<div className="th-project-document" data-testid="project-code-markdown-preview"><ChatMarkdown text={source}/></div>:<div data-testid="tool-output" data-kind="file" data-format={markdown?'markdown':undefined} data-project-source={horizontalSource?'true':undefined} data-resource-scroll={horizontalSource?JSON.stringify([...scrollIdentity,'horizontal']):undefined} data-resource-scroll-axis={horizontalSource?'x':undefined} tabIndex={horizontalSource?0:undefined} role={horizontalSource?'region':undefined} aria-label={horizontalSource?'文件源码':undefined}>{html?<div dangerouslySetInnerHTML={{__html:html}}/>:<pre>{source.split('\n').map((line,index)=><span key={index}><i>{index+1}</i><code>{line||' '}</code></span>)}</pre>}</div>}
    <span className="th-project-copy-status" role="status">{copyState?t(copyState==='copied'?'chatCopied':'copyFailed'):''}</span>
   </div>
  </div>
 </section>
}
