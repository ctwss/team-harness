import type {Task,WorkTrace,WorkTraceItem} from '../model'
import {waitingForAnswer} from '../conversation/question'
import {text} from '../i18n'
import {manusScenarioTrace} from './manus-scenarios'

/** Public demo events follow the existing scheduler; the kinds describe simulated work. */
export function mockWorkTrace(task:Task):WorkTrace|undefined {
 const next=buildMockWorkTrace(task)
 const anchor=task.questionAfterItemId,old=task.workTrace
 if(!anchor||!old)return next
 const groups:WorkTrace['groups']=[],seen=new Set<string>()
 let found=false
 for(const group of old.groups){
  const items:WorkTraceItem[]=[]
  for(const item of group.items){items.push(item);seen.add(item.id);if(item.id===anchor){found=true;break}}
  if(items.length)groups.push({...group,items})
  if(found)break
 }
 if(!found)return next
 for(const group of next?.groups??[]){
  for(const item of group.items)if(item.type==='tool'&&seen.has(item.id)){
   const existing=groups.flatMap(saved=>saved.items).find(saved=>saved.id===item.id)
   if(existing?.type==='tool'&&existing.tool===item.tool)Object.assign(existing,item)
  }
  const items=group.items.filter(item=>!seen.has(item.id))
  if(!items.length)continue
  const last=groups.at(-1)
  if(last?.id===group.id)last.items.push(...items)
  else {
   let id=group.id,index=0
   while(groups.some(existing=>existing.id===id))id=group.id+':resumed:'+ ++index
   groups.push({...group,id,items})
  }
  for(const item of items)seen.add(item.id)
 }
 return {schema:1,groups}
}

function buildMockWorkTrace(task:Task):WorkTrace|undefined {
 if(waitingForAnswer(task))return undefined
 if(task.manusScenario)return manusScenarioTrace(task)
 if(task.chatOnly||!task.output)return undefined
 const prefix=task.id+':'+task.attempt
 const revision=!!task.previousArtifactId,website=task.output==='website'
 const prepare=revision?'traceRevisionPrepare':website?'traceWebsitePrepare':'traceDocumentPrepare'
 const deliver=revision?'traceRevisionDeliver':website?'traceWebsiteDeliver':'traceDocumentDeliver'
 const read=revision?'traceRevisionRead':website?'traceWebsiteRead':'traceDocumentRead'
 const preview=revision?'traceRevisionPreview':website?'tracePreview':'traceDocumentPreview'
 const readItem:WorkTraceItem={id:prefix+':read',type:'tool',tool:'file',title:text(read),status:task.step>=2?'succeeded':'running',resources:{attachmentIds:(task.attachments??[]).map(file=>file.id)},output:{kind:'file',operation:'read',content:(task.attachments??[]).map(file=>file.name+'\n'+(file.excerpt??text('attachmentMetadata'))).join('\n\n').slice(0,32000)||text('traceRequestContext')+'\n'+task.prompt}}
 return {schema:1,groups:[
  {id:prefix+':prepare',title:text(prepare),items:[
   {id:prefix+':inputs',type:'chat',text:text('traceInputs')},
   ...(task.step>=1?[readItem]:[])
  ]},
  ...(task.step>=2?[{id:prefix+':deliver',title:text(deliver),items:[
   ...(task.delegations?.length?[{id:prefix+':team',type:'tool' as const,tool:'team' as const,title:text('traceCollaboration'),status:'succeeded' as const,output:{kind:'team' as const,summary:task.delegations.map(member=>member.assignment).join('\n').slice(0,32000)}}]:[]),
   {id:prefix+':content',type:'chat' as const,text:text(task.delegations?.length?'traceCollaborationDetail':'traceContent')},
   ...(website&&!revision?[{id:prefix+':project',type:'card' as const,kind:'project' as const,title:text('traceProject'),summary:task.title},{id:prefix+':blueprint',type:'card' as const,kind:'blueprint' as const,title:text('traceBlueprint'),summary:text('demo'),items:[task.prompt.slice(0,500)]}]:[]),
   ...(task.development?.stage==='build'?[{id:prefix+':build',type:'tool' as const,tool:'terminal' as const,title:text('traceBuild'),status:task.status==='failed'?'failed' as const:task.status==='succeeded'?'succeeded' as const:'running' as const,output:{kind:'terminal' as const,command:'npm run build',output:text(task.status==='failed'?'traceBuildFailed':task.status==='succeeded'?'traceBuildComplete':'traceBuildRunning')}}]:[]),
   {id:prefix+':preview',type:'tool' as const,tool:website?'browser' as const:'file' as const,title:text(preview),status:task.status==='failed'?'failed' as const:task.status==='succeeded'?'succeeded' as const:'running' as const,resources:{artifactIds:task.status==='succeeded'?[task.artifactId??'artifact-'+task.id+'-'+task.attempt]:[]},output:website?{kind:'browser' as const,title:task.title,summary:text(task.status==='succeeded'?'tracePreviewComplete':'tracePreviewRunning')}:{kind:'file' as const,operation:'write' as const,content:task.prompt+'\n\n'+text('resultText')}}
  ]}]:[])
 ]}
}
