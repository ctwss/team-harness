import { useState } from 'react'
import { Button } from '@deepseek-ai/dsh-client-ui-primitives'
import type { UIProps } from '../framework/ui-face'
import { executionBlock, feedbackTargets, isCurrentArtifact, pendingTasks, type Artifact, type FeedbackTarget, type Snapshot } from '../../../../packages/demo/model'
import { text, type Word } from '../../../../packages/demo/i18n'
import { sampleFiles } from '../../../../packages/demo/experience'
import { Icon } from './Icon'
import css from './Experience.module.css'
import { Select } from './Select'
import { RuntimeList } from './Connections'

function TaskLinks({data,ids,go}: {data:Snapshot;ids:string[];go:UIProps['go']}) {
 const selected=new Set(ids)
 return <div className={css.links}>{ids.length?data.tasks.filter(t=>selected.has(t.id)).map(task=><button key={task.id} onClick={()=>go({page:'task',id:task.id})}><Icon name="tasks" size={17}/><span>{task.title}<small>{text(task.status)}</small></span><Icon name="chevron" size={15}/></button>):<p className={css.muted}>{text('empty')}</p>}</div>
}
export function Inbox(props:UIProps){
 const data=props.useData(s=>s)
 const tasks=pendingTasks(data)
 const machines=data.machines.filter(m=>m.control==='requested')
 return <div className={css.page}><span className={css.eyebrow}>{text('workspace')}</span><h1>{text('inbox')}</h1><p className={css.muted}>{text('inboxDesc')}</p><div className={css.inbox}>
 {machines.map(m=><button key={m.id} onClick={()=>props.go({page:'machines',id:m.id})}><span className={css.symbol}><Icon name="machines"/></span><span><strong>{text('takeoverItem')}</strong><small>{m.name}</small></span><Icon name="chevron"/></button>)}
 {tasks.map(task=><button key={task.id} onClick={()=>props.go({page:'task',id:task.id})}><span className={css.symbol}><Icon name={task.status==='failed'?'retry':'check'}/></span><span><strong>{text(task.status==='failed'?'failureItem':'reviewItem')}</strong><small>{task.title}</small></span><Icon name="chevron"/></button>)}
 {!tasks.length&&!machines.length&&<div className={css.empty}><Icon name="check" size={32}/><p>{text('inboxEmpty')}</p></div>}
 </div></div>
}
export function BotDetail(props:UIProps){
 const data=props.useData(s=>s),route=props.useRoute(s=>s)
 const bot=data.bots.find(b=>b.id===route.id)
 if(!bot)return <Missing {...props}/>
 const machine=data.machines.find(m=>m.id===bot.defaultMachineId),peers=new Set(bot.collaborators)
 return <div className={css.page}><Back {...props} page="team"/><div className={css.profile}><span className={css.avatar} style={{background:bot.color}}>{bot.name[0]}</span><div><span className={css.eyebrow}>{text('longLivedBot')}</span><h1>{bot.name}</h1><p>{bot.role}</p></div><span className={css.pill}>{text(bot.enabled?'enabled':'disabled')}</span></div>
 <div className={css.columns}><section className={css.card}><h2>{text('responsibility')}</h2><p>{bot.responsibility}</p><div className={css.tags}>{bot.capabilities.map(cap=><span key={cap}>{cap}</span>)}</div><dl><dt>{text('engine')}</dt><dd>{bot.provider} · {text(bot.provider==='DSH'?'nativeEngine':'cliEngine')}</dd><dt>{text('defaultMachine')}</dt><dd>{bot.provider} @ <button className={css.link} onClick={()=>props.go({page:'machines',id:machine?.id})}>{machine?.name}</button></dd></dl><div className={css.actions}><Button variant="outline" onClick={()=>void props.bot(bot.id)}>{text(bot.enabled?'disable':'enable')}</Button><Button variant="primary" disabled={!!executionBlock(data,bot.id,bot.defaultMachineId)} onClick={()=>{props.actions.bot(bot.id);props.actions.machine(bot.defaultMachineId);props.go({page:'overview'})}}>{text('start')}<Icon name="forward" size={16}/></Button></div></section>
 <section className={css.card}><h2>{text('memoryTitle')}</h2><p>{bot.memory}</p><h2>{text('collaborators')}</h2><div className={css.links}>{data.bots.filter(b=>peers.has(b.id)).map(peer=><button key={peer.id} onClick={()=>props.go({page:'team',id:peer.id})}><span className={css.miniAvatar} style={{background:peer.color}}>{peer.name[0]}</span><span>{peer.name}<small>{peer.role}</small></span><Icon name="chevron" size={15}/></button>)}</div></section></div>
 <section className={css.card}><h2>{text('relatedTasks')}</h2><TaskLinks data={data} ids={data.tasks.filter(t=>t.botId===bot.id).map(t=>t.id)} go={props.go}/></section></div>
}
function Back({go,page}:Pick<UIProps,'go'>&{page:'team'|'machines'}){return <Button onClick={()=>go({page})}><Icon name="back" size={16}/>{text('back')}</Button>}
function Missing(props:UIProps){return <div className={css.page}><h1>{text('missing')}</h1><Button onClick={()=>props.go({page:'overview'})}>{text('returnHome')}</Button></div>}
export function MachineDetail(props:UIProps){
 const [tab,setTab]=useState<Word>('machineOverview'),[file,setFile]=useState(0)
 const data=props.useData(s=>s),route=props.useRoute(s=>s),machine=data.machines.find(m=>m.id===route.id)
 if(!machine)return <Missing {...props}/>
 const tasks=data.tasks.filter(t=>t.machineId===machine.id),active=tasks.filter(t=>['queued','running'].includes(t.status))
 return <div className={css.page}><Back {...props} page="machines"/><div className={css.profile}><span className={css.symbol}><Icon name="machines" size={30}/></span><div><span className={css.eyebrow}>{text('machineWorkspace')}</span><h1>{machine.name}</h1><p>{machine.host} · {text(machine.link==='local'?'localLink':'remoteLink')}</p></div><span className={css.pill}>{text(machine.connectionError?'failed':machine.connected?'ready':'offline')}</span></div>
 <p className={css.muted}>{text('connectionHint')}</p><div className={css.tabs} role="tablist" aria-label={text('machineWorkspace')}>{(['machineOverview','files','terminal','screen'] as const).map(key=><button key={key} role="tab" id={'machine-tab-'+key} aria-controls="machine-panel" aria-selected={tab===key} onClick={()=>setTab(key)}>{text(key)}</button>)}</div>
 <section id="machine-panel" role="tabpanel" aria-labelledby={'machine-tab-'+tab} className={css.card}>
 {tab==='machineOverview'&&<><h2>{text('runtimeList')}</h2><p className={css.muted}>{text('runtimeHint')}</p><RuntimeList {...props} machineId={machine.id}/><div className={css.columns}><div><h2>{text('connection')}</h2><p>{text(machine.connectionError?'connectionFailureHint':machine.connected?'ready':'offline')}</p><code>{machine.path}</code><div className={css.actions}><Button variant="outline" onClick={()=>void props.machine(machine.id)}>{text(machine.connected?'disconnect':'connect')}</Button><Button variant="outline" onClick={()=>void props.connectionFailure(machine.id)}>{text('connectionFailure')}</Button></div></div><div><h2>{text('executionStatus')}</h2><p>{active.length?`${active.length} ${text('active')}`:text('noRunning')}</p><p className={css.muted}>{machine.system} · {machine.location}</p></div></div><h2>{text('runtimeSessions')}</h2><TaskLinks data={data} ids={tasks.map(t=>t.id)} go={props.go}/></>}
 {tab==='files'&&<><p className={css.muted}>{text('sampleFile')}</p><div className={css.fileLayout}><div className={css.fileList}>{sampleFiles.map((item,i)=><button key={item.path} aria-pressed={file===i} onClick={()=>setFile(i)}><Icon name="folder" size={15}/>{item.path}</button>)}</div><pre>{sampleFiles[file].content}</pre></div></>}
 {tab==='terminal'&&<><p className={css.muted}>{text('sampleTerminal')}</p><pre className={css.terminal}>{'$ workspace '+machine.path+'\n[demo] '+text(machine.connected?'ready':'offline')+'\n'+tasks.map(task=>'['+text(task.status)+'] '+task.title+'\n  '+text('attempt')+': '+task.attempt).join('\n')}</pre></>}
 {tab==='screen'&&<><div className={css.screen}><div className={css.screenBar}><i/><i/><i/><span>{text('screenSample')}</span></div><div className={css.screenBody}><Icon name="build" size={38}/><h2>Starlight workspace</h2><p>{machine.control==='human'?text('controlHuman'):machine.control==='requested'?text('controlHint'):text('controlIdle')}</p><code>{machine.path}</code></div></div><div className={css.actions}>{machine.control==='idle'?<Button variant="outline" disabled={!machine.connected} onClick={()=>void props.control(machine.id,'request')}>{text('requestControl')}</Button>:machine.control==='requested'?<Button variant="primary" disabled={!machine.connected} onClick={()=>void props.control(machine.id,'take')}>{text('takeControl')}</Button>:<Button variant="primary" disabled={!machine.connected} onClick={()=>void props.control(machine.id,'release')}>{text('releaseControl')}</Button>}</div></>}
 </section></div>
}
export function TaskWorkspace(props:UIProps&{taskId:string}){
 const [tab,setTab]=useState<Word>('taskDiscussion'),[draft,setDraft]=useState('')
 const data=props.useData(s=>s),task=data.tasks.find(t=>t.id===props.taskId)
 if(!task)return null
 const artifact=data.artifacts.find(a=>a.id===task.artifactId),previous=data.artifacts.find(a=>a.id===task.previousArtifactId)
 const messages=data.messages.filter(m=>m.taskId===task.id)
 return <section className={css.taskWorkspace}><div className={css.tabs} role="tablist" aria-label={text('taskContext')}>{(['taskDiscussion','changes','deliverables'] as const).map(key=><button key={key} id={'task-tab-'+key} aria-controls="task-panel" role="tab" aria-selected={tab===key} onClick={()=>setTab(key)}>{text(key)}</button>)}</div><div id="task-panel" role="tabpanel" aria-labelledby={'task-tab-'+tab}>
 {tab==='taskDiscussion'&&<><p className={css.muted}>{text('taskNote')}</p>{messages.map(m=><article className={css.message} key={m.id}><strong>{m.author}</strong><p>{m.content}</p></article>)}<div className={css.reply}><textarea aria-label={text('taskReply')} placeholder={text('taskNote')} maxLength={2000} value={draft} onChange={e=>setDraft(e.target.value)}/><Button variant="outline" disabled={!draft.trim()} onClick={async()=>{if(await props.message(draft,task.id))setDraft('')}}>{text('send')}</Button></div></>}
 {tab==='changes'&&<><p className={css.muted}>{text('safeScenario')} · src/App.tsx</p><pre className={css.diff}><span>- {'<h1>'}{previous?.presentation?.headline??previous?.title??text('previewTitle')}{'</h1>'}</span>{'\n'}<strong>+ {'<h1>'}{artifact?.presentation?.headline??artifact?.title??text('waiting')}{'</h1>'}</strong>{'\n'}<span>- {'<button>'}{previous?.presentation?.action??text('previewAction')}{'</button>'}</span>{'\n'}<strong>+ {'<button>'}{artifact?.presentation?.action??text('previewAction')}{'</button>'}</strong></pre>{artifact&&<Button variant="outline" onClick={()=>{props.actions.selected(artifact.id);props.actions.preview(true)}}>{text('reviewFeedback')}</Button>}</>}
 {tab==='deliverables'&&<><p className={css.muted}>{text('revisionHistory')}</p>{previous&&<article className={css.version}><span>v{previous.version} · {text('previousVersion')}</span><p>{previous.title}</p><Button variant="outline" onClick={()=>{props.actions.selected(previous.id);props.go({page:'artifacts'})}}>{text('open')}</Button></article>}{artifact?<article className={css.version}><span>v{artifact.version} · {text('currentVersion')}</span><p>{artifact.title}</p><Button variant="outline" data-preview-open={artifact.id} onClick={()=>{props.actions.selected(artifact.id);props.actions.preview(true)}}>{text('open')}</Button></article>:<p>{text('waiting')}</p>}</>}
 </div></section>
}
export function ReviewPanel(props:UIProps&{artifact:Artifact;target:FeedbackTarget;onTarget:(target:FeedbackTarget)=>void}){
 const {artifact,target,onTarget:setTarget}=props
 const data=props.useData(s=>s)
 const [draft,setDraft]=useState(''),[bot,setBot]=useState('developer')
 const comments=data.feedback.filter(f=>f.artifactId===artifact.id),previous=data.artifacts.find(a=>a.id===artifact.previousArtifactId)
 const latest=isCurrentArtifact(data,artifact)
 const editable=latest&&!artifact.approved&&!comments.some(f=>f.revisionTaskId)
 return <section className={css.review} data-testid="artifact-review"><div className={css.reviewTitle}><Icon name="activity" size={17}/><h2>{text('reviewFeedback')}</h2><span>v{artifact.version}</span></div><p className={css.muted}>{text(editable?'reviewHint':'reviewReadonly')}</p>
 {previous&&<div className={css.compare}><strong>{text('compare')}</strong><small>v{previous.version} → v{artifact.version}</small><del>{previous.presentation?.headline??previous.title} · {previous.presentation?.action??text('previewAction')}</del><p>{artifact.presentation?.headline??artifact.title} · {artifact.presentation?.action??text('previewAction')}</p><small>{text('revisionReady')}</small></div>}
 {editable&&<><div className={css.targets} aria-label={text('pickTarget')}>{feedbackTargets.map(key=><button key={key} aria-pressed={target===key} onClick={()=>setTarget(key)}><Icon name={key==='code'?'build':key==='action'?'arrow':'sparkles'} size={14}/>{text(key)}</button>)}</div><div className={css.targetPreview} data-target={target}><span>{text('feedbackAt')} · {text(target)}</span><strong>{target==='hero'?artifact.presentation?.headline??artifact.title:target==='action'?artifact.presentation?.action??text('previewAction'):target==='code'?'<main> · src/App.tsx':artifact.presentation?.summary??text('previewSub')}</strong></div><textarea aria-label={text('feedbackInput')} maxLength={2000} value={draft} onChange={e=>setDraft(e.target.value)} placeholder={text('feedbackInput')}/><Button variant="outline" disabled={!draft.trim()} onClick={async()=>{if(await props.feedback(artifact.id,target,draft))setDraft('')}}>{text('saveFeedback')}</Button></>}
 <div className={css.comments}>{comments.map(f=><article key={f.id}><small>{text(f.target)} · {text(f.status==='open'?'openFeedback':f.status)}</small><p>{f.content}</p>{f.revisionTaskId&&<button className={css.link} onClick={()=>props.go({page:'task',id:f.revisionTaskId})}>{text('linkedTask')}<Icon name="forward" size={13}/></button>}</article>)}</div>
 {editable&&comments.some(f=>f.status==='open')&&<div className={css.submit}><label>{text('reviewer')}<Select label={text('reviewer')} value={bot} onChange={setBot} options={data.bots.map(b=>({id:b.id,label:b.name+' · '+b.provider,disabled:!b.enabled}))}/></label><Button variant="primary" onClick={()=>void props.revise(artifact.id,bot)}>{text('sendReview')}<Icon name="arrow" size={14}/></Button></div>}
 </section>
}
