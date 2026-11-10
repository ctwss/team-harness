import {loadChunk} from '../../framework/chunks'
import type {RecordedTraceDetail,ToolOutput} from '../../../../../packages/demo/model'
import {ChatMarkdown} from './ChatMarkdown'
import type {toolDetail} from '../../../../../packages/demo/conversation/tool-detail'
import {latestArtifactFamilies} from '../../../../../packages/demo/artifacts/queries'
import {text as t} from '../../../../../packages/demo/i18n'
import {Icon} from '../../ui/Icon'
import {ConversationFiles,type ConversationFilesProps} from './ConversationFiles'
import {useEffect,useState} from 'react'
import {terminalRuns} from '../../../../../packages/demo/conversation/terminal-runs'
import {projectCodeDetail} from '../../../../../packages/demo/conversation/project-code'
import type {Artifact} from '../../../../../packages/demo/model'
import {ProjectCodeWorkspace} from './ProjectCodeWorkspace'
import {toolDetailIcon,toolLabel,toolSkillPath} from '../../../../../packages/demo/conversation/tool-label'
import {integrationResultFields,integrationResultTitle} from '../../../../../packages/demo/conversation/integration-read'
import {SlidesPreview} from './SlidesPreview'
import {PlanCard} from './PlanCard'
import {ScheduledTask} from './ScheduledTask'
import {AutomationTrigger} from './AutomationTrigger'
import {ProjectIntegrationDetail} from './ProjectIntegrationDetail'
import {WideResearch} from './WideResearch'
import {ImageGenerationWorkspace} from './ImageGenerationWorkspace'
import {planToolState} from '../../../../../packages/demo/conversation/plan-card'
import type {WorkCardHandler} from '../../../../../packages/demo/conversation/work-card-action'
import type {CanvasDraftMark} from '../../../../../packages/demo/conversation/canvas-mark'
import type {CanvasMarkPort} from '../../../../../packages/demo/browser/image-canvas-marks'
import {contentDiff} from '../../../../../packages/demo/artifacts/content'
import css from './ToolDetail.module.css'

export function ToolDetail({detail,projectPreview,onProjectMode,onWorkCard,conversationScope,onMark,canvasMarks,draft,...files}:{detail:ReturnType<typeof toolDetail>;projectPreview?:Artifact;onProjectMode?:(mode:'preview'|'settings'|'database')=>void;onWorkCard?:WorkCardHandler;conversationScope:string;onMark?:CanvasMarkPort;canvasMarks?:CanvasDraftMark[];draft?:string}&Omit<ConversationFilesProps,'uploads'|'families'>){
 if(!detail)return <p className="th-resource-empty">{t('toolUnavailable')}</p>
 if(detail.imageGeneration)return <ImageGenerationWorkspace event={detail.imageGeneration} videos={detail.canvasVideos} scope={JSON.stringify([conversationScope,detail.task.id,detail.task.attempt,detail.imageGeneration.id])} onOpen={files.onOpenFile?(file,trigger)=>{files.onOpenFile?.(file,{taskId:detail.task.id,attempt:detail.task.attempt,origin:'reply'},trigger)}:undefined} onGenerate={onWorkCard?(eventId,command)=>onWorkCard(eventId,{kind:'image-generation',childId:eventId,command}):undefined} onGenerateVideo={onWorkCard?(eventId,command)=>onWorkCard(eventId,{kind:'canvas-video-generation',childId:eventId,command}):undefined} onMark={onWorkCard?onMark:undefined} canvasMarks={canvasMarks} draft={draft}/>
 if(detail.projectIntegration)return <ProjectIntegrationDetail event={detail.projectIntegration} onAction={onWorkCard}/>
 if(detail.wideResearch)return <WideResearch key={detail.item.id} event={detail.wideResearch} workspace onAction={onWorkCard}/>
 if(projectCodeDetail(detail.recorded)){const scope=JSON.stringify(['tool',conversationScope,detail.task.id,detail.task.attempt,detail.item.id]);return <ProjectCodeWorkspace key={scope} workspace={detail.recorded.workspace} scrollScope={scope} version={detail.recorded.workspaceVersion} onPreview={projectPreview&&onProjectMode?()=>onProjectMode('preview'):undefined} onAdmin={projectPreview?.development?.expenseRelease&&onProjectMode?onProjectMode:undefined}/>}
 if(detail.recorded)return <RecordedToolDetail recorded={detail.recorded} id={detail.item.id}/>
 return <StandardToolDetail detail={detail} onWorkCard={onWorkCard} {...files}/>
}
function StandardToolDetail({detail,onWorkCard,...files}:{detail:NonNullable<ReturnType<typeof toolDetail>>;onWorkCard?:WorkCardHandler}&Omit<ConversationFilesProps,'uploads'|'families'>){
 const {item,group,artifacts,attachments,members,state,statusLabel,machineName}=detail
 const skillPath=toolSkillPath(item)
 return <section className="th-tool-detail" data-testid="tool-detail" data-tool-id={item.id} data-tool-kind={item.tool}>
  <div className="th-tool-heading"><span className="th-tool-glyph"><Icon name={toolDetailIcon(item)} size={20}/></span><div><h2>{toolLabel(item)}</h2><p><span data-state={state}>{statusLabel}</span> · {group.title}</p></div></div>
  {skillPath&&<p className="th-skill-path" data-testid="skill-path">{skillPath}</p>}
  {detail.integrationResult?<div className="th-integration-detail" data-testid="integration-detail"><small>{t('integrationMock')}</small><h3>{integrationResultTitle(detail.integrationResult)}</h3><dl>{integrationResultFields(detail.integrationResult).map(field=><div key={field.label}><dt>{field.label}</dt><dd>{field.value}</dd></div>)}</dl></div>:item.output&&<ToolOutputContent key={detail.task.id+':'+detail.task.attempt+':'+item.id} eventId={item.id} slideScope={JSON.stringify([detail.task.id,detail.task.attempt,item.id])} output={item.output} toolStatus={item.status} toolState={planToolState(item.status,state)} onWorkCard={planToolState(item.status,state)?undefined:onWorkCard}/>}
  {item.tool==='team'&&members.length>0&&<div className="th-tool-members">{members.map(member=><div className="th-tool-member" key={member.botId}><strong>{member.name}</strong><p>{member.assignment}</p></div>)}</div>}
  {artifacts.length+attachments.length>0?<ConversationFiles key={item.id} scope={item.id} compact {...files} onOpenFile={(file,source,trigger)=>files.onOpenFile?.(file,source??{taskId:detail.task.id,attempt:detail.task.attempt},trigger)??false} uploads={attachments} families={latestArtifactFamilies(artifacts)}/>:!item.output?<p className="th-resource-empty">{t(group.state==='running'?'toolPreparing':'toolNoOutput')}</p>:null}
  <details className="th-tool-record"><summary>{t('toolRecord')}</summary><dl><dt>{t('recordedAction')}</dt><dd>{toolLabel(item)}</dd><dt>{t('toolGroup')}</dt><dd>{group.title}</dd><dt>{t('machine')}</dt><dd>{machineName}</dd></dl></details>
 </section>
}

function RecordedToolDetail({recorded,id}:{recorded:RecordedTraceDetail;id:string}){
 return <section className="th-recorded-computer" data-testid="tool-detail" data-tool-id={id} data-tool-kind={recorded.kind}>
  {recorded.kind==='terminal'?<pre className="th-recorded-terminal" data-testid="tool-output" data-kind="terminal"><span className="th-terminal-prompt">{recorded.prompt}</span>{' '+recorded.command+'\n'}{terminalRuns(recorded.output).map(run=>run.wide?<span key={run.offset} className="th-terminal-wide" style={{width:run.cells+'ch'}}>{run.text}</span>:run.text)}{'\n'}<span className="th-terminal-prompt">{recorded.endPrompt}</span></pre>:recorded.kind==='search'?<RecordedSearch results={recorded.results}/>:<RecordedEditor path={recorded.path} content={recorded.content}/>}
 </section>
}
function RecordedSearch({results}:{results:Extract<RecordedTraceDetail,{kind:'search'}>['results']}){
 return <div className="th-recorded-search" data-testid="tool-output" data-kind="search">{results.map(result=><article key={result.url+':'+result.title}><a href={result.url} target="_blank" rel="noreferrer"><span className="th-search-favicon" aria-hidden="true">{new URL(result.url).hostname.replace(/^www\./,'').charAt(0).toUpperCase()}</span>{result.title}</a><p>{result.summary}</p></article>)}</div>
}
function RecordedEditor({path,content}:{path:string;content:string}){
 const key=path+'\0'+content,[result,setResult]=useState<{key:string;html?:string}>()
 useEffect(()=>{let active=true;if(path.endsWith('.py'))void loadChunk<typeof import('../../../../../packages/demo/browser/code-highlight')>('code-highlight').then(module=>module.highlightCode(content,'python','editor')).then(html=>{if(active)setResult({key,html})}).catch(()=>{if(active)setResult({key})});return()=>{active=false}},[key,path,content])
 const html=result?.key===key?result.html:undefined
 return <div className="th-recorded-editor" data-testid="tool-output" data-kind="file">{html?<div dangerouslySetInnerHTML={{__html:html}}/>:<pre>{content}</pre>}</div>
}

/** Compare only the two explicitly recorded versions; this is not an executable patch. */
function FileChangeDiff({before,after}:{before:string;after:string}){
 const result=contentDiff(before,after)
 return <section className={css.diff} data-testid="tool-file-diff" aria-label={t('contentChanges')}>
  {result.truncated&&<p role="status">{t('diffLimit')}</p>}
  {!result.lines.some(line=>line.kind!=='same')&&<p>{t('noContentChanges')}</p>}
  <div className={css.lines}>{result.lines.map((line,index)=><div key={index} data-kind={line.kind}><span aria-hidden="true">{line.before??''}</span><span aria-hidden="true">{line.after??''}</span><span aria-label={line.kind==='add'?'新增':line.kind==='remove'?'删除':undefined}>{line.kind==='add'?'+':line.kind==='remove'?'−':' '}</span><code>{line.text||' '}</code></div>)}</div>
 </section>
}

function ToolOutputContent({output,eventId,slideScope,toolStatus,toolState,onWorkCard}:{output:ToolOutput;eventId:string;slideScope:string;toolStatus:'running'|'succeeded'|'failed';toolState?:'failed'|'stopped';onWorkCard?:WorkCardHandler}){
 const [fileView,setFileView]=useState<'before'|'after'|'diff'>('after')
 switch(output.kind){
  case 'terminal':return <div className="th-tool-output" data-testid="tool-output" data-kind="terminal"><code className="th-terminal-command">$ {output.command}</code><pre>{output.output}</pre></div>
  case 'file':return <div className="th-tool-output" data-testid="tool-output" data-kind="file"><div className="th-output-toolbar"><small>{t(output.operation==='read'?'toolRead':'toolWrite')}</small>{output.before!==undefined&&<div role="group" aria-label={t('toolWrite')}><button aria-pressed={fileView==='before'} onClick={()=>setFileView('before')}>{t('beforeChange')}</button><button aria-pressed={fileView==='after'} onClick={()=>setFileView('after')}>{t('afterChange')}</button><button aria-pressed={fileView==='diff'} onClick={()=>setFileView('diff')}>{t('contentChanges')}</button></div>}</div>{fileView==='diff'&&output.before!==undefined?<FileChangeDiff before={output.before} after={output.content}/>:<ChatMarkdown text={fileView==='before'&&output.before!==undefined?output.before:output.content}/>}</div>
  case 'browser':return <div className="th-tool-output th-browser-output" data-testid="tool-output" data-kind="browser"><div className="th-browser-bar"><Icon name="browser" size={16}/><span>{output.query??output.title}</span></div>{output.url&&<a className="th-browser-location" href={output.url} target="_blank" rel="noopener noreferrer">{output.url}</a>}<p>{output.summary}</p>{output.results&&<div className="th-search-results" aria-label={t('recordedResults')}>{output.results.map((result,index)=><article key={result.url+':'+index}><small>{new URL(result.url).hostname}</small><a href={result.url} target="_blank" rel="noopener noreferrer">{result.title}</a><p>{result.summary}</p></article>)}</div>}</div>
  case 'team':return null
  case 'integration':return null
  case 'addon':return <div className="th-addon-detail" data-testid="tool-output" data-kind="addon"><small>{t('addonMock')}</small><h3>{output.title}</h3><ChatMarkdown text={output.resource?.content??''}/></div>
  case 'slides':return <SlidesPreview output={output} scope={slideScope} onAction={onWorkCard&&toolStatus==='succeeded'&&!toolState?command=>onWorkCard(eventId,{kind:'slide-edit',childId:eventId,command}):undefined}/>
  case 'plan':return <PlanCard eventId={eventId} output={output} toolState={toolState} onAction={onWorkCard}/>
  case 'schedule':return <ScheduledTask eventId={eventId} output={output} onAction={onWorkCard}/>
  case 'automation':return <AutomationTrigger output={output}/>
 }
}
