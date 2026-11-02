import type {Snapshot,Task} from '../model'
import {text} from '../i18n'
import {validProjectCodeWorkspace,type ProjectCodeWorkspace} from './project-code'
const secretFields=new Set(['mode','stage','keys','result','importFrom'])

export interface TaskQuestion {
 schema:1;id:string;prompt:string;multiple:boolean
 options:{id:string;label:string;description?:string}[]
 /** Some observed single-choice cards send the choice immediately. */
 selectSends?:true
 /** Explicit source presentation for an in-flow or deferred question. */
 presentation?:'cascade'|'deferred'
 /** Recorded replies can be represented by the next conversation turn instead. */
 replyInNextTurn?:true
 introduction?:string
 preview?:{title:string;excerpt:string;project?:{id:string;title:string;tree:ProjectCodeWorkspace['tree'];file:{id:string;path:string;notice:string}}}
 /** A recorded mock request; its answer never grants local or API access. */
 approval?:{kind:'folder'|'file'|'terminal'|'workspace';device:string;target:string;purpose?:string}|{kind:'manus-api';actions:string[];description:string}|{kind:'media';description:string}|{kind:'data-control';source:string;sourceType:'tool'|'connector';requiredLevel:string;currentLevel?:string;detail?:{type:'text'|'file';content:string;filename?:string}}|{kind:'touchpoint';action:'call'|'sms';targets:string[]}
 /** A sensitive local terminal action linked to an explicit tool event. */
 terminalConfirmation?:{toolEventId:string;folder?:string;folderAttached?:boolean;readOnly?:boolean}
 /** Queue choices are local snapshots, not real provider capacity or model switching. */
 queue?:{status:'waiting'|'error';waitSeconds?:number;modes:{id:'lite'|'standard'|'max';waitSeconds?:number}[]}
 /** Names and simulated acknowledgements only; no secret values are accepted or stored. */
 secret?:{mode:'add'|'edit';stage:'request'|'pending';keys:string[];result?:'failed';importFrom?:string}
 response?:{selected:string[];text:string;at:number}
}
export function approvalTitle(kind:NonNullable<TaskQuestion['approval']>['kind']){
 const titles={folder:'approvalFolder',file:'approvalFile',terminal:'approvalTerminal',workspace:'approvalWorkspace','manus-api':'approvalApi',media:'approvalMedia','data-control':'dataControlTitle',touchpoint:'touchpointTitle'} as const
 return text(titles[kind])
}
export function approvalIcon(kind:NonNullable<TaskQuestion['approval']>['kind']):'terminal'|'folder'|'cable'|'artifacts'|'info'{return kind==='terminal'?'terminal':kind==='manus-api'?'cable':kind==='media'?'artifacts':kind==='data-control'||kind==='touchpoint'?'info':'folder'}
export function queueWaitText(seconds?:number){return seconds===undefined?text('queueCardUnknown'):seconds<=0?text('queueCardNoWait'):text('queueCardMinutes').replace('{minutes}',String(Math.ceil(seconds/60)))}
export function questionCardPresentation(question:TaskQuestion){return !!question.selectSends||question.presentation!==undefined}
/** A recorded project plan uses the same reader as other project files. */
export function questionProjectWorkspace(preview:NonNullable<TaskQuestion['preview']>):ProjectCodeWorkspace|undefined {
 const project=preview.project
 if(!project||typeof project!=='object'||!project.file||typeof project.file!=='object'||Object.keys(project).some(key=>!['id','title','tree','file'].includes(key))||Object.keys(project.file).some(key=>!['id','path','notice'].includes(key)))return
 const workspace={id:project.id,title:project.title,tree:project.tree,files:[{...project.file,content:'# '+preview.title+'\n\n'+preview.excerpt,language:'markdown' as const}]}
 if(!validProjectCodeWorkspace(workspace))return
 const root=project.file.path.split('/')[0]
 return workspace.tree.some(entry=>entry.name===root&&entry.folder===project.file.path.includes('/'))?workspace:undefined
}
export function secretAcknowledgement(key:string){return 'secret-placeholder:'+key}
export function activeQuestion(task:Task):TaskQuestion|undefined {
 const item=task.contentStream.items.find(item=>item.type==='question'&&!item.question.response)
 return item?.type==='question'?item.question:undefined
}
export function waitingForAnswer(task:Task){return !!activeQuestion(task)&&['queued','running'].includes(task.status)}
export function questionResponse(question:TaskQuestion,selected:string[],note:string){
 if(!Array.isArray(selected)||typeof note!=='string')throw new Error(text('questionInvalid'))
 const ids=new Set(selected),cleaned=note.trim()
 if(question.terminalConfirmation){
  if(cleaned||ids.size!==selected.length)throw new Error(text('questionInvalid'))
  if(selected.length===2&&ids.has('always')&&ids.has('terminal-confirm'))return {selected:['always','terminal-confirm'],text:''}
  if(selected.length!==1||!question.options.some(option=>option.id===selected[0])||selected[0]==='always'||selected[0]==='folder'&&!question.terminalConfirmation.folderAttached)throw new Error(text('questionInvalid'))
  return {selected:[selected[0]],text:''}
 }
 if(question.secret){
  if(cleaned||ids.size!==selected.length)throw new Error(text('questionInvalid'))
  if(selected.length===1&&ids.has('deny'))return {selected:['deny'],text:''}
  const expected=question.secret.keys.map(secretAcknowledgement)
  if(selected.length===expected.length+1&&ids.has('allow')&&expected.every(id=>ids.has(id)))return {selected:['allow',...expected],text:''}
  throw new Error(text('questionInvalid'))
 }
 if(question.approval?.kind==='media'){
  if(cleaned||ids.size!==selected.length)throw new Error(text('questionInvalid'))
  if(selected.length===1&&ids.has('deny'))return {selected:['deny'],text:''}
  if(selected.length===3&&ids.has('allow')&&ids.has('media-rights')&&ids.has('media-terms'))return {selected:['allow','media-rights','media-terms'],text:''}
  throw new Error(text('questionInvalid'))
 }
 if((question.approval||question.queue)&&(selected.length!==1||cleaned))throw new Error(text('questionInvalid'))
 if(selected.some(id=>typeof id!=='string'||!question.options.some(option=>option.id===id))||ids.size!==selected.length||!question.multiple&&selected.length>1||cleaned.length>1000||!selected.length&&!cleaned)throw new Error(text('questionInvalid'))
 return {selected:question.options.filter(option=>ids.has(option.id)).map(option=>option.id),text:cleaned}
}
export function questionResponseText(question:TaskQuestion){
 const response=question.response
 return response?[...question.options.filter(option=>response.selected.includes(option.id)).map(option=>option.label),response.text].filter(Boolean).join('；'):''
}
/** Locate a response represented as the next turn without changing the selected branch. */
export function questionFollowup(data:Pick<Snapshot,'tasks'>,taskId:string,questionId:string):Task|undefined {
 const task=data.tasks.find(item=>item.id===taskId),event=task?.contentStream.items.find(item=>item.type==='question'&&item.question.id===questionId)
 if(event?.type!=='question'||!event.question.replyInNextTurn||!event.question.response)return
 const prompt=questionResponseText(event.question),at=event.question.response.at
 return data.tasks.filter(item=>item.parentTaskId===taskId&&item.prompt===prompt&&item.started>=at).sort((a,b)=>b.started-a.started||b.id.localeCompare(a.id))[0]
}
export function validateQuestion(value:unknown):asserts value is TaskQuestion {
 if(!value||typeof value!=='object')throw new Error(text('schemaError'))
 const q=value as Partial<TaskQuestion>
 if(q.schema!==1||typeof q.id!=='string'||!q.id||q.id.length>200||typeof q.prompt!=='string'||!q.prompt.trim()||q.prompt.length>1000||typeof q.multiple!=='boolean'||!Array.isArray(q.options)||q.options.length>8)throw new Error(text('schemaError'))
 if(q.selectSends!==undefined&&(q.selectSends!==true||q.multiple)||q.replyInNextTurn!==undefined&&q.replyInNextTurn!==true||q.introduction!==undefined&&(typeof q.introduction!=='string'||q.introduction.length>2000)||q.preview!==undefined&&(!q.preview||typeof q.preview.title!=='string'||!q.preview.title||q.preview.title.length>255||typeof q.preview.excerpt!=='string'||q.preview.excerpt.length>4000))throw new Error(text('schemaError'))
 if(q.preview?.project!==undefined&&!questionProjectWorkspace(q.preview))throw new Error(text('schemaError'))
 if(q.presentation!==undefined&&(!['cascade','deferred'].includes(q.presentation)||q.approval!==undefined||q.queue!==undefined||q.secret!==undefined||q.presentation==='cascade'&&!q.options.length||q.options.length>0&&!q.multiple&&q.selectSends!==true))throw new Error(text('schemaError'))
 if(q.approval!==undefined){
  const a=q.approval,bounded=(value:unknown,max:number)=>typeof value==='string'&&value.trim().length>0&&value.length<=max
  const terminal=q.terminalConfirmation
  if(!a||typeof a!=='object'||!['folder','file','terminal','workspace','manus-api','media','data-control','touchpoint'].includes(a.kind)||q.multiple||q.selectSends!==true||q.replyInNextTurn!==undefined||q.preview!==undefined||q.introduction!==undefined||q.options.length!==(terminal?(terminal.folderAttached?4:3):a.kind==='touchpoint'?3:2)||q.options[0]?.id!=='allow'||q.options[1]?.id!=='deny'||(terminal||a.kind==='touchpoint')&&q.options[2]?.id!=='always'||terminal?.folderAttached&&q.options[3]?.id!=='folder')throw new Error(text('schemaError'))
  if(a.kind==='manus-api'){if(!Array.isArray(a.actions)||!a.actions.length||a.actions.length>8||a.actions.some(action=>!bounded(action,200))||new Set(a.actions).size!==a.actions.length||!bounded(a.description,2000))throw new Error(text('schemaError'))}
  else if(a.kind==='media'){if(!bounded(a.description,2000))throw new Error(text('schemaError'))}
  else if(a.kind==='data-control'){
   const detail=a.detail
   if(Object.keys(a).some(key=>!['kind','source','sourceType','requiredLevel','currentLevel','detail'].includes(key))||!bounded(a.source,200)||!['tool','connector'].includes(a.sourceType)||!bounded(a.requiredLevel,200)||a.currentLevel!==undefined&&!bounded(a.currentLevel,200)||detail!==undefined&&(!detail||typeof detail!=='object'||Object.keys(detail).some(key=>!['type','content','filename'].includes(key))||!['text','file'].includes(detail.type)||typeof detail.content!=='string'||detail.content.length>32000||detail.filename!==undefined&&!bounded(detail.filename,255)))throw new Error(text('schemaError'))
  }
  else if(a.kind==='touchpoint'){
   if(Object.keys(a).some(key=>!['kind','action','targets'].includes(key))||!['call','sms'].includes(a.action)||!Array.isArray(a.targets)||a.targets.length>20||a.targets.some(target=>!bounded(target,80)))throw new Error(text('schemaError'))
  }
  else if(!bounded(a.device,200)||!bounded(a.target,2000)||a.purpose!==undefined&&!bounded(a.purpose,2000))throw new Error(text('schemaError'))
 }
 if(q.terminalConfirmation!==undefined){
  const terminal=q.terminalConfirmation
  if(!terminal||typeof terminal!=='object'||Object.keys(terminal).some(key=>!['toolEventId','folder','folderAttached','readOnly'].includes(key))||q.approval?.kind!=='terminal'||typeof terminal.toolEventId!=='string'||!terminal.toolEventId.trim()||terminal.toolEventId.length>200||terminal.folder!==undefined&&(typeof terminal.folder!=='string'||!terminal.folder.trim()||terminal.folder.length>500)||terminal.folderAttached!==undefined&&typeof terminal.folderAttached!=='boolean'||terminal.folderAttached&&!terminal.folder||terminal.readOnly!==undefined&&typeof terminal.readOnly!=='boolean')throw new Error(text('schemaError'))
 }
 if(q.queue!==undefined){
  const queue=q.queue,options=q.options,validWait=(value:unknown)=>value===undefined||typeof value==='number'&&Number.isFinite(value)&&value>=0&&value<=604800
  if(!queue||typeof queue!=='object'||!['waiting','error'].includes(queue.status)||!validWait(queue.waitSeconds)||!Array.isArray(queue.modes)||queue.modes.length>3||queue.modes.some(mode=>!mode||!['lite','standard','max'].includes(mode.id)||!validWait(mode.waitSeconds))||new Set(queue.modes.map(mode=>mode.id)).size!==queue.modes.length||q.approval!==undefined||q.multiple||q.selectSends!==true||q.replyInNextTurn!==undefined||q.preview!==undefined||q.introduction!==undefined||options.length!==queue.modes.length+1||options[0]?.id!=='cancel'||queue.modes.some((mode,index)=>options[index+1]?.id!==mode.id))throw new Error(text('schemaError'))
 }
 if(q.secret!==undefined){
  const s=q.secret
  if(!s||typeof s!=='object'||Object.keys(s).some(key=>!secretFields.has(key))||!['add','edit'].includes(s.mode)||!['request','pending'].includes(s.stage)||!Array.isArray(s.keys)||s.keys.length<1||s.keys.length>6||s.keys.some(key=>typeof key!=='string'||!/^[A-Za-z_][A-Za-z0-9_]{0,79}$/.test(key))||new Set(s.keys).size!==s.keys.length||s.result!==undefined&&(s.result!=='failed'||!q.response||q.response.selected?.[0]!=='allow')||s.importFrom!==undefined&&(typeof s.importFrom!=='string'||!s.importFrom.trim()||s.importFrom.length>100)||q.approval!==undefined||q.queue!==undefined||q.multiple||q.selectSends!==true||q.replyInNextTurn!==undefined||q.preview!==undefined||q.introduction!==undefined||q.options.length!==2||q.options[0]?.id!=='allow'||q.options[1]?.id!=='deny'||s.stage==='pending'&&q.response!==undefined)throw new Error(text('schemaError'))
 }
 const ids=new Set<string>()
 for(const option of q.options){if(!option||typeof option.id!=='string'||!option.id||ids.has(option.id)||typeof option.label!=='string'||!option.label.trim()||option.label.length>200||option.description!==undefined&&(typeof option.description!=='string'||option.description.length>400))throw new Error(text('schemaError'));ids.add(option.id)}
 if(q.response){if(typeof q.response.text!=='string'||!Array.isArray(q.response.selected)||!Number.isFinite(q.response.at))throw new Error(text('schemaError'));questionResponse(q as TaskQuestion,q.response.selected,q.response.text)}
 else if(q.response!==undefined)throw new Error(text('schemaError'))
}
