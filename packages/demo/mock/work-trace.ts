import type {Task,WorkTrace,WorkTraceItem} from '../model'
import {waitingForAnswer} from '../conversation/question'
import {text} from '../i18n'
import {updateContentEvent} from '../conversation/content-stream'

/** Advance a simulated ordinary task in the same ordered stream as recorded tasks. */
export function syncMockContent(task:Task):void {
 const stream=task.contentStream
 if(!stream||waitingForAnswer(task))return
 const existing=new Map(stream.items.map(event=>[event.id,event]))
 for(const group of buildMockWorkTrace(task)?.groups??[])for(const item of group.items){
  const previous=existing.get(item.id)
  // A question can pause and restart the scheduler; do not turn an already
  // completed operation back into a running one when execution resumes.
  if(item.type==='tool'&&item.status==='running'&&previous?.type==='tool'&&previous.status!=='running')continue
  updateContentEvent(stream,item)
  existing.set(item.id,item)
 }
 if(task.answer.text&&(!task.output||task.step>=3||task.status==='failed')&&!stream.items.some(item=>item.type==='answer'))updateContentEvent(stream,{id:task.id+':'+task.attempt+':answer',type:'answer'})
}

function buildMockWorkTrace(task:Task):WorkTrace|undefined {
 if(waitingForAnswer(task))return undefined
 // A teamwork turn shows its public process even when the reply carries no artifact.
 const recorded=!!task.output
 if(!task.delegations?.length&&(task.chatOnly||!recorded))return undefined
 const prefix=task.id+':'+task.attempt
 const revision=!!task.previousArtifactId,website=task.output==='website'
 const prepare=!recorded?'traceCollaboration':revision?'traceRevisionPrepare':website?'traceWebsitePrepare':'traceDocumentPrepare'
 const deliver=!recorded?'traceCollaboration':revision?'traceRevisionDeliver':website?'traceWebsiteDeliver':'traceDocumentDeliver'
 const read=!recorded?'traceInputs':revision?'traceRevisionRead':website?'traceWebsiteRead':'traceDocumentRead'
 const preview=revision?'traceRevisionPreview':website?'tracePreview':'traceDocumentPreview'
 const readItem:WorkTraceItem={id:prefix+':read',type:'tool',tool:'file',title:text(read),status:task.step>=2?'succeeded':'running',resources:{attachmentIds:(task.attachments??[]).map(file=>file.id)},output:{kind:'file',operation:'read',content:(task.attachments??[]).map(file=>file.name+'\n'+(file.excerpt??text('attachmentMetadata'))).join('\n\n').slice(0,32000)||text('traceRequestContext')+'\n'+task.prompt}}
 return {schema:1,groups:[
  {id:prefix+':prepare',title:text(prepare),items:[
   {id:prefix+':inputs',type:'chat',text:text('traceInputs')},
   ...(recorded&&task.step>=1?[readItem]:[])
  ]},
  ...(task.step>=2?[{id:prefix+':deliver',title:text(deliver),items:[
   ...(task.delegations?.length?[{id:prefix+':team',type:'tool' as const,tool:'team' as const,title:text('traceCollaboration'),status:'succeeded' as const,output:{kind:'team' as const,summary:task.delegations.map(member=>member.assignment).join('\n').slice(0,32000)}}]:[]),
   {id:prefix+':content',type:'chat' as const,text:text(task.delegations?.length?'traceCollaborationDetail':'traceContent')},
   ...(website&&!revision?[{id:prefix+':project',type:'card' as const,kind:'project' as const,title:text('traceProject'),summary:task.title},{id:prefix+':blueprint',type:'card' as const,kind:'blueprint' as const,title:text('traceBlueprint'),summary:text('demo'),items:[task.prompt.slice(0,500)]}]:[]),
   ...(task.development?.stage==='build'?[{id:prefix+':build',type:'tool' as const,tool:'terminal' as const,title:text('traceBuild'),status:task.status==='failed'?'failed' as const:task.status==='succeeded'?'succeeded' as const:'running' as const,output:{kind:'terminal' as const,command:'npm run build',output:text(task.status==='failed'?'traceBuildFailed':task.status==='succeeded'?'traceBuildComplete':'traceBuildRunning')}}]:[]),
   ...(recorded?[{id:prefix+':preview',type:'tool' as const,tool:website?'browser' as const:'file' as const,title:text(preview),status:task.status==='failed'?'failed' as const:task.status==='succeeded'?'succeeded' as const:'running' as const,resources:{artifactIds:task.status==='succeeded'?[task.artifactId??'artifact-'+task.id+'-'+task.attempt]:[]},output:website?{kind:'browser' as const,title:task.title,summary:text(task.status==='succeeded'?'tracePreviewComplete':'tracePreviewRunning')}:{kind:'file' as const,operation:'write' as const,content:task.prompt+'\n\n'+text('resultText')}}]:[])
  ]}]:[])
 ]}
}
