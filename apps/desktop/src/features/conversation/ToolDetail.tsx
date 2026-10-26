import type {ToolOutput} from '../../../../../packages/demo/model'
import {ChatMarkdown} from './ChatMarkdown'
import type {toolDetail} from '../../../../../packages/demo/conversation/tool-detail'
import {latestArtifactFamilies} from '../../../../../packages/demo/artifacts/queries'
import {text as t} from '../../../../../packages/demo/i18n'
import {Icon} from '../../ui/Icon'
import {ConversationFiles,type ConversationFilesProps} from './ConversationFiles'
import {useState} from 'react'

export function ToolDetail({detail,...files}:{detail:ReturnType<typeof toolDetail>}&Omit<ConversationFilesProps,'uploads'|'families'>){
 if(!detail)return <p className="th-resource-empty">{t('toolUnavailable')}</p>
 const {item,group,artifacts,attachments,members,state,statusLabel,machineName}=detail
 return <section className="th-tool-detail" data-testid="tool-detail" data-tool-id={item.id} data-tool-kind={item.tool}>
  <div className="th-tool-heading"><span className="th-tool-glyph"><Icon name={item.tool==='terminal'?'terminal':item.tool==='team'?'team':item.tool==='browser'?'browser':'tasks'} size={20}/></span><div><h2>{item.title}</h2><p><span data-state={state}>{statusLabel}</span> · {group.title}</p></div></div>
  {item.output&&<ToolOutputContent key={detail.task.id+':'+detail.task.attempt+':'+item.id} output={item.output}/>}
  {item.tool==='team'&&members.length>0&&<div className="th-tool-members">{members.map(member=><div className="th-tool-member" key={member.botId}><strong>{member.name}</strong><p>{member.assignment}</p></div>)}</div>}
  {artifacts.length+attachments.length>0?<ConversationFiles key={item.id} scope={item.id} compact {...files} uploads={attachments} families={latestArtifactFamilies(artifacts)}/>:!item.output?<p className="th-resource-empty">{t(group.state==='running'?'toolPreparing':'toolNoOutput')}</p>:null}
  <details className="th-tool-record"><summary>{t('toolRecord')}</summary><dl><dt>{t('recordedAction')}</dt><dd>{item.title}</dd><dt>{t('toolGroup')}</dt><dd>{group.title}</dd><dt>{t('machine')}</dt><dd>{machineName}</dd></dl></details>
 </section>
}

function ToolOutputContent({output}:{output:ToolOutput}){
 const [before,setBefore]=useState(false)
 switch(output.kind){
  case 'terminal':return <div className="th-tool-output" data-testid="tool-output" data-kind="terminal"><code className="th-terminal-command">$ {output.command}</code><pre>{output.output}</pre></div>
  case 'file':return <div className="th-tool-output" data-testid="tool-output" data-kind="file"><div className="th-output-toolbar"><small>{t(output.operation==='read'?'toolRead':'toolWrite')}</small>{output.before!==undefined&&<div role="group" aria-label={t('toolWrite')}><button aria-pressed={before} onClick={()=>setBefore(true)}>{t('beforeChange')}</button><button aria-pressed={!before} onClick={()=>setBefore(false)}>{t('afterChange')}</button></div>}</div><ChatMarkdown text={before&&output.before!==undefined?output.before:output.content}/></div>
  case 'browser':return <div className="th-tool-output th-browser-output" data-testid="tool-output" data-kind="browser"><div className="th-browser-bar"><Icon name="browser" size={16}/><span>{output.query??output.title}</span></div>{output.url&&<a className="th-browser-location" href={output.url} target="_blank" rel="noopener noreferrer">{output.url}</a>}<p>{output.summary}</p>{output.results&&<div className="th-search-results" aria-label={t('recordedResults')}>{output.results.map((result,index)=><article key={result.url+':'+index}><small>{new URL(result.url).hostname}</small><a href={result.url} target="_blank" rel="noopener noreferrer">{result.title}</a><p>{result.summary}</p></article>)}</div>}</div>
  case 'team':return null
 }
}
