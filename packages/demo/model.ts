import {validateAttachments,streamedAnswer,type ChatAttachment} from './chat'
import { text, type Word } from './i18n'
export const engines=['DSH','Codex','Claude Code'] as const
export type Engine=typeof engines[number]
export interface Runtime {id:string;machineId:string;provider:Engine;version:string;state:'ready'|'login-required'|'not-installed'}
export interface ConnectionInput {name:string;host:string;path:string;provider:Engine}
export type Page = 'overview'|'team'|'tasks'|'machines'|'infrastructure'|'artifacts'|'activity'|'settings'|'task'|'share'|'inbox'
export type Status = 'queued'|'running'|'succeeded'|'failed'|'cancelled'|'approved'
export interface Bot { id:string; name:string; role:string; provider:string; color:string; enabled:boolean; capabilities:string[]; defaultMachineId:string; collaborators:string[]; responsibility:string; memory:string }
export interface Machine { id:string; name:string; host:string; link:'local'|'remote'; system:string; location:string; connected:boolean; path:string; cpu:number; memory:string; connectionError:boolean; control:'idle'|'requested'|'human' }
export type ChatEventStatus=Status|'waitingControl'
export interface Task { id:string; title:string; prompt:string; botId:string; machineId:string; runtimeId?:string; status:Status; started:number; step:number; attempt:number; failFirst:boolean; chatOnly?:boolean; events?:{status:ChatEventStatus;at:number}[]; artifactId?:string; parentTaskId?:string; previousArtifactId?:string; feedbackIds?:string[]; pausedAt?:number; answer?:string; attachments?:ChatAttachment[] }
export interface ConversationWork {rootTaskId:string;goal?:{title:string;status:'active'|'paused'|'complete'};plan?:{revision:number;summary:string;items:string[]};todos:{title:string;status:'active'|'done'}[]}
export interface Artifact { id:string; taskId:string; title:string; version:number; approved:boolean; content:string; created:number; previousArtifactId?:string; presentation?:{headline:string;action:string;summary:string} }
export interface Feedback {id:string; artifactId:string; target:FeedbackTarget; content:string; status:'open'|'submitted'|'resolved'; created:number; revisionTaskId?:string}
export type FeedbackTarget = 'hero'|'action'|'layout'|'code'
export const feedbackTargets:FeedbackTarget[]=['hero','action','layout','code']
export interface Share { id:string; artifact:Artifact; revoked:boolean }
export interface Message { id:string; author:string; content:string; created:number; taskId?:string }
export interface Resource { id:string; name:string; kind:string; region:string; status:'ready'|'preparing'; load:number; acceptedAt?:number }
export interface Snapshot { schema:1; revision:number; bots:Bot[]; machines:Machine[]; runtimes:Runtime[]; tasks:Task[]; conversationWork:ConversationWork[]; artifacts:Artifact[]; resources:Resource[]; messages:Message[]; shares:Share[]; feedback:Feedback[]; theme:'light'|'dark'; notice:string }
export interface StoragePort { getItem(key:string):string|null; setItem(key:string,value:string):void }
export const STORAGE_KEY='team-harness.demo.v1'
function draftWork(prompt:string):{summary:string;items:string[];todo:string}|undefined {
 const subject=prompt.slice(0,100)
 if(/修复|fix/i.test(prompt))return {summary:'定位并修复：'+subject,items:['确认问题的触发条件','修复原因并验证相关交互'],todo:'确认问题的触发条件'}
 if(/优化|重构|继续/i.test(prompt))return {summary:'根据新要求调整现有方案',items:['检查现有实现与本轮要求','调整相关界面或内容','核对受影响的交互'],todo:'检查现有实现与本轮要求'}
 if(/设计|实现|实施|开发|制作|创建|搭建|build|create|implement/i.test(prompt))return {summary:'形成可预览的成果：'+subject,items:['整理需求与页面信息','完成可预览的实现','检查关键交互和交付内容'],todo:'整理需求与页面信息'}
 if(/计划|方案|研究|分析|检查|审查|review|plan/i.test(prompt))return {summary:'整理判断依据与建议：'+subject,items:['收集当前上下文','形成建议与下一步'],todo:'收集当前上下文'}
 return undefined
}
export function runtimeFor(data:Snapshot,botId:string,machineId:string):Runtime|undefined {
 const bot=data.bots.find(b=>b.id===botId)
 return data.runtimes.find(r=>r.machineId===machineId&&r.provider===bot?.provider)
}
export function executionBlock(data:Snapshot,botId:string,machineId:string):Word|undefined {
 if(!data.bots.some(b=>b.id===botId&&b.enabled))return 'unavailable'
 const machine=data.machines.find(m=>m.id===machineId)
 if(!machine?.connected)return 'runtimeOffline'
 if(machine.control!=='idle')return 'runtimeControlled'
 const runtime=runtimeFor(data,botId,machineId)
 if(!runtime||runtime.state==='not-installed')return 'runtimeMissing'
 if(runtime.state==='login-required')return 'runtimeLogin'
 return undefined
}
export function preferredMachine(data:Snapshot,botId:string):string {
 const bot=data.bots.find(b=>b.id===botId)
 if(bot&&!executionBlock(data,botId,bot.defaultMachineId))return bot.defaultMachineId
 return data.machines.find(machine=>!executionBlock(data,botId,machine.id))?.id??bot?.defaultMachineId??''
}
export function isCurrentArtifact(data:Snapshot,artifact:Artifact):boolean {
 return data.tasks.some(task=>task.id===artifact.taskId&&task.artifactId===artifact.id)&&!data.tasks.some(task=>task.previousArtifactId===artifact.id)
}
export function pendingTasks(data:Snapshot):Task[]{
 return data.tasks.filter(task=>task.status==='failed'||task.status==='succeeded'&&!data.tasks.some(child=>child.previousArtifactId===task.artifactId&&task.artifactId))
}
export function readPortableArtifact(payload:string|undefined):Artifact|undefined {
 if(!payload||payload.length>16000)return undefined
 let value:unknown
 try{value=JSON.parse(payload)}catch{return undefined}
 if(!value||typeof value!=='object'||!('id' in value)||typeof value.id!=='string'||!('taskId' in value)||typeof value.taskId!=='string'||!('title' in value)||typeof value.title!=='string'||!('content' in value)||typeof value.content!=='string'||!('version' in value)||typeof value.version!=='number'||!('approved' in value)||typeof value.approved!=='boolean'||!('created' in value)||typeof value.created!=='number')return undefined
 const presentation='presentation' in value?value.presentation:undefined
 if(presentation!==undefined&&(!presentation||typeof presentation!=='object'||!['headline','action','summary'].every(k=>typeof Reflect.get(presentation,k)==='string')))return undefined
 return {presentation:presentation as Artifact['presentation'],id:value.id,taskId:value.taskId,title:value.title,content:value.content,version:value.version,approved:value.approved,created:value.created}
}
export function seed():Snapshot {
 const taskId='task-demo'
 return {schema:1,revision:0,theme:'light',notice:'',
  bots:[
   {id:'designer',name:'Aria',role:'产品与设计',provider:'DSH',color:'#7969d5',enabled:true,defaultMachineId:'workstation',collaborators:['developer','reviewer'],responsibility:'梳理需求、设计信息层级，将确认后的方案交给 Nova。',memory:'记得团队偏好：清晰留白、暖灰配色，先设计再实施。',capabilities:['设计方案','任务交接','成果说明']},
   {id:'developer',name:'Nova',role:'前端开发',provider:'Codex',color:'#487baa',enabled:true,defaultMachineId:'remote',collaborators:['designer','reviewer'],responsibility:'根据设计实现页面，提交可预览版本并处理审核反馈。',memory:'沿用项目组件和样式规范，每轮修改保留成果版本。',capabilities:['代码实施','成果预览','失败重试']},
   {id:'reviewer',name:'Atlas',role:'代码与交付审核',provider:'Claude Code',color:'#38846c',enabled:true,defaultMachineId:'workstation',collaborators:['designer','developer'],responsibility:'检查交互、变更和交付说明，将问题批注交回负责人。',memory:'优先检查关键交互、窄屏布局和成果版本一致性。',capabilities:['检查变更','审核建议','交接']},
  ],
  machines:[
   {id:'workstation',name:'开发工作站',host:'shanghai-dev.local',link:'local',system:'Ubuntu 24.04',location:'本地 · 上海',connected:true,path:'/workspace/starlight',cpu:28,memory:'4.2 / 16 GB',connectionError:false,control:'idle'},
   {id:'remote',name:'远程构建机',host:'hk-dev.example',link:'remote',system:'Linux · ARM64',location:'远程 · 香港',connected:true,path:'/workspaces/starlight',cpu:16,memory:'2.1 / 8 GB',connectionError:false,control:'idle'},
   {id:'sandbox',name:'隔离预览环境',host:'preview.example',link:'remote',system:'Linux · x64',location:'测试环境',connected:false,path:'/preview/starlight',cpu:0,memory:'0 / 4 GB',connectionError:false,control:'idle'},
  ],
  runtimes:[
   {id:'runtime-local-dsh',machineId:'workstation',provider:'DSH',version:'演示环境',state:'ready'},
   {id:'runtime-local-codex',machineId:'workstation',provider:'Codex',version:'演示环境',state:'ready'},
   {id:'runtime-local-claude',machineId:'workstation',provider:'Claude Code',version:'演示环境',state:'ready'},
   {id:'runtime-remote-codex',machineId:'remote',provider:'Codex',version:'演示环境',state:'ready'},
   {id:'runtime-remote-claude',machineId:'remote',provider:'Claude Code',version:'演示环境',state:'login-required'},
   {id:'runtime-sandbox-dsh',machineId:'sandbox',provider:'DSH',version:'未检测到',state:'not-installed'},
   {id:'runtime-sandbox-codex',machineId:'sandbox',provider:'Codex',version:'演示环境',state:'ready'},
  ],
  tasks:[{id:taskId,title:'设计并实现星河产品官网',prompt:'设计一页清晰的产品官网，包含价值说明、团队协作和开始使用入口。',botId:'developer',machineId:'workstation',runtimeId:'runtime-local-codex',status:'succeeded',started:0,step:4,attempt:1,failFirst:false,events:[{status:'succeeded',at:0}],artifactId:'artifact-demo'}],
  conversationWork:[{rootTaskId:taskId,goal:{title:'设计并实现星河产品官网',status:'complete'},plan:{revision:1,summary:'围绕产品官网形成可预览成果',items:['整理页面内容与信息层级','实现页面并检查关键交互']},todos:[{title:'交付官网预览',status:'done'}]}],
  artifacts:[{id:'artifact-demo',taskId,title:'星河产品官网',version:1,approved:false,content:'设计与实施说明：导航、价值说明、团队协作与开始使用入口。成果为本地静态演示，不包含真实发布。',created:0}],
  resources:[
   {id:'app',name:'starlight-preview',kind:'预览应用',region:'开发环境',status:'ready',load:22},
   {id:'storage',name:'team-artifacts',kind:'对象存储',region:'演示资源',status:'ready',load:14},
   {id:'queue',name:'team-execution',kind:'执行队列',region:'演示资源',status:'ready',load:8},
  ],
  messages:[{id:'message-seed',author:'Aria',content:'官网的设计与实施版本已准备好。@Atlas 请检查交互与交付说明。',created:0}],
  shares:[],feedback:[]}
}
function isSnapshot(value:unknown):value is Snapshot {
 if(!value || typeof value!=='object')return false
 return 'schema' in value && value.schema===1 && 'revision' in value && typeof value.revision==='number' &&
 ['bots','machines','tasks','artifacts','resources','messages','shares'].every(key=>key in value && Array.isArray(Reflect.get(value,key))) &&
 'theme' in value && (value.theme==='light'||value.theme==='dark')
}
export class DemoModel {
 private state:Snapshot
 private listeners=new Set<()=>void>()
 private interval:ReturnType<typeof setInterval>|undefined
 private onStorage:((event:StorageEvent)=>void)|undefined
 private disposed=false
 constructor(private storage:StoragePort,private now:()=>number=Date.now,auto=true){
  this.state=this.read()??seed()
  if(auto){
   this.interval=setInterval(()=>this.advance(),400)
   if(typeof window!=='undefined'){
    this.onStorage=event=>{if(event.key===STORAGE_KEY){this.state=this.read()??seed();this.emit()}}
    window.addEventListener('storage',this.onStorage)
   }
   this.advance()
  }
 }
 getSnapshot=():Snapshot=>this.state
 subscribe=(listener:()=>void):(()=>void)=>{this.listeners.add(listener);return()=>this.listeners.delete(listener)}
 private read():Snapshot|undefined{
  const value=this.storage.getItem(STORAGE_KEY)
  if(!value)return undefined
  let parsed:unknown
  try{parsed=JSON.parse(value)}catch{throw new Error(text('storageError'))}
  if(!isSnapshot(parsed))throw new Error(text('schemaError'))
  const restored=parsed
  // Extend schema 1 additively so existing demo data is preserved.
  const defaults=seed()
  restored.bots=restored.bots.map(bot=>({...defaults.bots.find(b=>b.id===bot.id),...bot}))
  restored.machines=restored.machines.map(machine=>({...machine,host:machine.host??defaults.machines.find(m=>m.id===machine.id)?.host??machine.id,link:machine.link??defaults.machines.find(m=>m.id===machine.id)?.link??'remote',connectionError:machine.connectionError??false,control:machine.control??'idle'}))
  restored.runtimes??=defaults.runtimes.filter(runtime=>restored.machines.some(machine=>machine.id===runtime.machineId))
  if(!Array.isArray(restored.runtimes)||restored.runtimes.some(r=>!r||typeof r.id!=='string'||typeof r.version!=='string'||!restored.machines.some(m=>m.id===r.machineId)||!engines.includes(r.provider)||!['ready','login-required','not-installed'].includes(r.state)))throw new Error(text('schemaError'))
  if(new Set(restored.runtimes.map(r=>r.id)).size!==restored.runtimes.length||new Set(restored.runtimes.map(r=>r.machineId+'|'+r.provider)).size!==restored.runtimes.length)throw new Error(text('schemaError'))
  for(const task of restored.tasks)task.runtimeId??=runtimeFor(restored,task.botId,task.machineId)?.id
  for(const task of restored.tasks){
   if(task.answer!==undefined&&typeof task.answer!=='string')throw new Error(text('schemaError'))
   if(task.chatOnly!==undefined&&typeof task.chatOnly!=='boolean')throw new Error(text('schemaError'))
   if(task.events!==undefined&&(!Array.isArray(task.events)||task.events.some(event=>!event||!['queued','running','succeeded','failed','cancelled','approved','waitingControl'].includes(event.status)||typeof event.at!=='number')))throw new Error(text('schemaError'))
   if(task.attachments!==undefined)validateAttachments(task.attachments)
  }
  restored.feedback??=[]
  if(restored.conversationWork===undefined){const demo=restored.tasks.find(task=>task.id==='task-demo');restored.conversationWork=demo?[{...defaults.conversationWork[0],goal:{title:demo.title,status:['succeeded','approved'].includes(demo.status)?'complete' as const:'active' as const}}]:[]}
  if(!Array.isArray(restored.conversationWork)||restored.conversationWork.some(work=>!work||typeof work.rootTaskId!=='string'||!Array.isArray(work.todos)||work.todos.some(todo=>typeof todo.title!=='string'||!['active','done'].includes(todo.status))||work.goal&& (typeof work.goal.title!=='string'||!['active','paused','complete'].includes(work.goal.status))||work.plan&&(typeof work.plan.revision!=='number'||typeof work.plan.summary!=='string'||!Array.isArray(work.plan.items)||work.plan.items.some(item=>typeof item!=='string'))))throw new Error(text('schemaError'))
  if(!Array.isArray(restored.feedback)||restored.feedback.some(f=>!f||typeof f.id!=='string'||typeof f.artifactId!=='string'||!feedbackTargets.includes(f.target)||typeof f.content!=='string'||!['open','submitted','resolved'].includes(f.status)))throw new Error(text('schemaError'))
  return restored
 }
 private emit(){for(const listener of this.listeners)listener()}
 private update(fn:(state:Snapshot)=>void,notice=''){
  if(this.disposed)return
  const next=JSON.parse(JSON.stringify(this.read()??this.state)) as Snapshot
  fn(next);next.revision++;next.notice=notice
  this.storage.setItem(STORAGE_KEY,JSON.stringify(next));this.state=next;this.emit()
 }
 private id(prefix:string){return prefix+'-'+this.now().toString(36)+'-'+this.state.revision}
 notify(message:string){this.update(()=>{},message)}
 async create(prompt:string,botId='developer',machineId='workstation',failFirst=false,context?:{parentTaskId:string;previousArtifactId?:string},attachments:ChatAttachment[]=[]):Promise<string>{
  validateAttachments(attachments)
  const cleaned=prompt.trim()||(attachments.length?text('attachmentOnlyPrompt'):'')
  if(!cleaned||cleaned.length>2000)throw new Error(text('invalid'))
  let id=''
  this.update(s=>{
   const blocked=executionBlock(s,botId,machineId);if(blocked)throw new Error(text(blocked))
   const prior=s.tasks.find(t=>t.prompt===cleaned&&t.botId===botId&&t.machineId===machineId&&t.parentTaskId===context?.parentTaskId&&JSON.stringify(t.attachments??[])===JSON.stringify(attachments)&&['queued','running'].includes(t.status))
   if(prior){id=prior.id;return}
   id=this.id('task')
   const proposal=draftWork(cleaned)
   s.tasks.unshift({id,title:cleaned.slice(0,60),prompt:cleaned,botId,machineId,runtimeId:runtimeFor(s,botId,machineId)!.id,status:'queued',started:this.now(),step:0,attempt:1,failFirst,chatOnly:!proposal&&/[？?]$|^(你好|hi|hello|谢谢)/i.test(cleaned),events:[{status:'queued',at:this.now()}],answer:'',...(attachments.length?{attachments}:{}),...context})
   const parent=context?.parentTaskId?s.tasks.find(task=>task.id===context.parentTaskId):undefined
   let root=parent
   while(root?.parentTaskId)root=s.tasks.find(task=>task.id===root?.parentTaskId)
   const rootTaskId=root?.id??id
   const existing=s.conversationWork.find(work=>work.rootTaskId===rootTaskId)
   if(existing){
    if(proposal){existing.goal={title:root?.title??cleaned.slice(0,60),status:'active'};existing.plan={revision:(existing.plan?.revision??0)+1,summary:proposal.summary,items:proposal.items};existing.todos=[{title:proposal.todo,status:'active'}]}
   }else if(proposal){s.conversationWork.push({rootTaskId,goal:{title:cleaned.slice(0,60),status:'active'},plan:{revision:1,summary:proposal.summary,items:proposal.items},todos:[{title:proposal.todo,status:'active'}]})}
  },text('toastCreated'))
  return id
 }
 async stop(id:string){this.update(s=>{const task=s.tasks.find(t=>t.id===id);if(task&&['queued','running'].includes(task.status)){task.status='cancelled';task.events?.push({status:'cancelled',at:this.now()})}},text('toastStopped'))}
 async goalStatus(rootTaskId:string,status:'active'|'paused'){
  this.update(s=>{const work=s.conversationWork.find(item=>item.rootTaskId===rootTaskId);if(!work?.goal||work.goal.status==='complete')throw new Error(text('missing'));work.goal.status=status},text('toastSaved'))
 }
 async retry(id:string){
  this.update(s=>{const task=s.tasks.find(t=>t.id===id);if(!task)throw new Error(text('missing'));if(['queued','running'].includes(task.status))return
   const blocked=executionBlock(s,task.botId,task.machineId);if(blocked)throw new Error(text(blocked))
   task.runtimeId=runtimeFor(s,task.botId,task.machineId)!.id;task.attempt++;task.started=this.now();task.status='queued';task.events??=[];task.events.push({status:'queued',at:this.now()});task.step=0;delete task.pausedAt;delete task.artifactId;task.answer=''
  },text('toastCreated'))
 }
 async approve(id:string,artifactId?:string){this.update(s=>{const task=s.tasks.find(t=>t.id===id);const artifact=s.artifacts.find(a=>a.id===task?.artifactId);if(!task||!artifact||artifactId&&artifact.id!==artifactId)throw new Error(text('noArtifact'));if(!isCurrentArtifact(s,artifact))throw new Error(text('reviewReadonly'));if(s.feedback.some(f=>f.artifactId===artifact.id&&f.status!=='resolved'))throw new Error(text('reviewPending'));if(!artifact.approved){task.status='approved';task.events??=[];task.events.push({status:'approved',at:this.now()});artifact.approved=true}},text('toastApproved'))}
 async followup(id:string,prompt:string,attachments:ChatAttachment[]=[]):Promise<string>{
  const task=this.state.tasks.find(t=>t.id===id)
  if(!task)throw new Error(text('missing'))
  if(['queued','running'].includes(task.status))throw new Error(text('taskBusy'))
  return this.create(prompt,task.botId,task.machineId,false,{parentTaskId:id,previousArtifactId:task.artifactId},attachments)
 }
 async bot(id:string){this.update(s=>{const item=s.bots.find(b=>b.id===id);if(item)item.enabled=!item.enabled},text('toastSaved'))}
 async machine(id:string){this.update(s=>{const item=s.machines.find(m=>m.id===id);if(item){item.connected=!item.connected;item.connectionError=false}},text('toastConnected'))}
 async addConnection(input:ConnectionInput):Promise<string>{
  const name=input.name.trim(),host=input.host.trim().toLowerCase(),path=input.path.trim()
  if(!name||name.length>60||!host||host.length>120||! /^[a-z0-9][a-z0-9.:-]*$/.test(host)||!path.startsWith('/')||path.length>300||path.split('/').includes('..')||!engines.includes(input.provider))throw new Error(text('connectionInvalid'))
  let id=''
  this.update(s=>{
   const prior=s.machines.find(m=>m.host===host&&m.path===path)
   id=prior?.id??this.id('machine')
   if(prior){prior.connected=true;prior.connectionError=false}
   if(!prior)s.machines.push({id,name,host,path,link:'remote',system:'Linux · 演示环境',location:text('remoteLink'),connected:true,connectionError:false,control:'idle',cpu:0,memory:'—'})
   if(!s.runtimes.some(r=>r.machineId===id&&r.provider===input.provider))s.runtimes.push({id:this.id('runtime'),machineId:id,provider:input.provider,version:'演示环境',state:'ready'})
  },text('connectionAdded'));return id
 }
 async prepareRuntime(id:string){this.update(s=>{const runtime=s.runtimes.find(r=>r.id===id);if(!runtime)throw new Error(text('missing'));if(!s.machines.find(m=>m.id===runtime.machineId)?.connected)throw new Error(text('runtimeOffline'));runtime.state='ready';runtime.version='演示环境'},text('runtimePrepared'))}
 async connectionFailure(id:string){this.update(s=>{const item=s.machines.find(m=>m.id===id);if(!item)throw new Error(text('missing'));item.connected=false;item.connectionError=true},text('connectionFailureHint'))}
 async control(id:string,action:'request'|'take'|'release'){
  this.update(s=>{const item=s.machines.find(m=>m.id===id);if(!item)throw new Error(text('missing'))
   if(!item.connected)throw new Error(text('unavailable'))
   if(action==='request'){item.control='requested';for(const task of s.tasks)if(task.machineId===id&&['queued','running'].includes(task.status)&&task.pausedAt===undefined){task.pausedAt=this.now();task.events??=[];task.events.push({status:'waitingControl',at:this.now()})}}
   else if(action==='release'){item.control='idle';for(const task of s.tasks)if(task.machineId===id&&task.pausedAt!==undefined){task.started+=this.now()-task.pausedAt;delete task.pausedAt;task.events??=[];task.events.push({status:task.status,at:this.now()})}}
   else {if(item.control!=='requested'&&s.tasks.some(t=>t.machineId===id&&['queued','running'].includes(t.status)))throw new Error(text('controlBusy'));item.control='human'}
  },text('toastSaved'))
 }
 async feedback(artifactId:string,target:FeedbackTarget,content:string){
  const cleaned=content.trim();if(!feedbackTargets.includes(target)||!cleaned||cleaned.length>2000)throw new Error(text('invalid'))
  this.update(s=>{const artifact=s.artifacts.find(a=>a.id===artifactId);const task=s.tasks.find(t=>t.id===artifact?.taskId)
   if(!artifact||artifact.approved||!isCurrentArtifact(s,artifact))throw new Error(text('reviewReadonly'))
   if(s.feedback.some(f=>f.artifactId===artifactId&&f.revisionTaskId))throw new Error(text('taskBusy'))
   if(s.feedback.some(f=>f.artifactId===artifactId&&f.target===target&&f.content===cleaned&&f.status==='open'))return
   s.feedback.push({id:this.id('feedback'),artifactId,target,content:cleaned,status:'open',created:this.now()})
  },text('feedbackSaved'))
 }
 async revise(artifactId:string,botId:string):Promise<string>{
  let id=''
  this.update(s=>{const artifact=s.artifacts.find(a=>a.id===artifactId);if(!artifact)throw new Error(text('noArtifact'))
   const allComments=s.feedback.filter(f=>f.artifactId===artifactId)
   const comments=allComments.filter(f=>f.status!=='resolved')
   const prior=allComments.find(f=>f.revisionTaskId);if(prior?.revisionTaskId){id=prior.revisionTaskId;return}
   const task=s.tasks.find(t=>t.id===artifact.taskId)
   if(!task||!isCurrentArtifact(s,artifact)||artifact.approved)throw new Error(text('reviewReadonly'))
   if(!comments.length)throw new Error(text('feedbackRequired'))
   const blocked=executionBlock(s,botId,task.machineId);if(blocked)throw new Error(text(blocked))
   id=this.id('task');const prompt=text('revisionPrompt')+'\n'+comments.map(f=>text(f.target)+': '+f.content).join('\n')
   s.tasks.unshift({id,title:artifact.title+' · '+text('revisionLabel'),prompt,botId,machineId:task.machineId,runtimeId:runtimeFor(s,botId,task.machineId)!.id,status:'queued',started:this.now(),step:0,attempt:1,failFirst:false,parentTaskId:task.id,previousArtifactId:artifactId,feedbackIds:comments.map(f=>f.id)})
   for(const comment of comments){comment.status='submitted';comment.revisionTaskId=id}
   s.messages.push({id:this.id('message'),author:text('member'),content:prompt,created:this.now(),taskId:id})
  },text('reviewSubmitted'));return id
 }

 async deploy(id:string){this.update(s=>{const resource=s.resources.find(r=>r.id===id);if(resource&&resource.status!=='preparing'){resource.status='preparing';resource.acceptedAt=this.now()}},text('toastDeploy'))}
 async message(content:string,taskId?:string){if(!content.trim()||content.length>2000)throw new Error(text('invalid'));this.update(s=>s.messages.push({id:this.id('message'),author:text('member'),content:content.trim(),created:this.now(),taskId}),text('toastSent'))}
 async share(id:string):Promise<string>{
  let shareId=''
  this.update(s=>{const artifact=s.artifacts.find(a=>a.id===id);if(!artifact)throw new Error(text('noArtifact'));const prior=s.shares.find(g=>g.artifact.id===id&&!g.revoked);if(prior){shareId=prior.id;return}
   shareId=this.id('share');s.shares.push({id:shareId,artifact:{...artifact},revoked:false})
  },text('toastShare'));return shareId
 }
 async revoke(id:string){this.update(s=>{const share=s.shares.find(g=>g.id===id);if(share)share.revoked=true},text('toastRevoked'))}
 async theme(theme:'light'|'dark'){this.update(s=>{s.theme=theme},text('toastSaved'))}
 async reset(empty=false){const next=seed();if(empty){next.tasks=[];next.conversationWork=[];next.artifacts=[];next.messages=[];next.shares=[];next.feedback=[]}this.storage.setItem(STORAGE_KEY,JSON.stringify(next));this.state=next;this.emit()}
 advance(){
  if(this.disposed)return
  const latest=this.read()??this.state
  const taskChanges=latest.tasks.some(t=>['queued','running'].includes(t.status)&&t.pausedAt===undefined&&(Math.min(4,Math.floor((this.now()-t.started)/2000))!==t.step||t.answer!==streamedAnswer(latest,t,this.now())))
  const resources=latest.resources.some(r=>r.status==='preparing'&&this.now()-(r.acceptedAt??0)>=4000)
  if(!taskChanges&&!resources)return
  this.update(s=>{
   for(const task of s.tasks){
    if(!['queued','running'].includes(task.status)||task.pausedAt!==undefined)continue
    task.answer=streamedAnswer(s,task,this.now())
    task.step=Math.max(0,Math.min(4,Math.floor((this.now()-task.started)/2000)))
    const nextStatus=task.step===0?'queued':'running'
    if(task.status!==nextStatus){task.status=nextStatus;task.events??=[];task.events.push({status:nextStatus,at:this.now()})}
    if(task.failFirst&&task.attempt===1&&task.step>=2){task.status='failed';task.events??=[];task.events.push({status:'failed',at:this.now()});continue}
    if(task.step===4){
     task.status='succeeded'
     task.events??=[];task.events.push({status:'succeeded',at:this.now()})
     let root=task
     while(root.parentTaskId){const parent=s.tasks.find(item=>item.id===root.parentTaskId);if(!parent)break;root=parent}
     const work=s.conversationWork.find(item=>item.rootTaskId===root.id)
     if(work){if(work.goal)work.goal.status='complete';for(const todo of work.todos)todo.status='done'}
     if(task.chatOnly)continue
     const id='artifact-'+task.id+'-'+task.attempt;task.artifactId=id
     if(!s.artifacts.some(a=>a.id===id)){
      const previous=s.artifacts.find(a=>a.id===task.previousArtifactId)
      const comments=s.feedback.filter(f=>task.feedbackIds?.includes(f.id))
      s.artifacts.unshift({id,taskId:task.id,title:previous?.title??task.title,version:previous?previous.version+task.attempt:task.attempt,approved:false,content:task.prompt+'\n\n'+text('resultText'),created:this.now(),previousArtifactId:previous?.id,
       presentation:previous?{headline:comments.some(f=>f.target==='hero')?text('revisedHeadline'):previous.presentation?.headline??previous.title,action:comments.some(f=>f.target==='action')?text('revisedAction'):previous.presentation?.action??text('previewAction'),summary:comments.some(f=>f.target==='layout'||f.target==='code')?text('revisedSummary'):previous.presentation?.summary??text('previewSub')}:undefined})
      for(const comment of comments)comment.status='resolved'
     }
    }
   }
   for(const resource of s.resources)if(resource.status==='preparing'&&this.now()-(resource.acceptedAt??0)>=4000)resource.status='ready'
  })
 }
 dispose(){this.disposed=true;if(this.interval)clearInterval(this.interval);if(this.onStorage&&typeof window!=='undefined')window.removeEventListener('storage',this.onStorage);this.listeners.clear()}
}
export function downloadArtifact(artifact:Artifact):void {
 const url=URL.createObjectURL(new Blob(['# '+artifact.title+'\n\n'+artifact.content],{type:'text/markdown;charset=utf-8'}))
 const link=document.createElement('a');link.href=url;link.download='team-harness-'+artifact.id+'.md';link.click()
 setTimeout(()=>URL.revokeObjectURL(url),1000)
}

