import type {Task,WorkTrace,WorkTraceItem} from '../model'
import {text} from '../i18n'

/** Public demo events follow the existing scheduler; the kinds describe simulated work. */
export function mockWorkTrace(task:Task):WorkTrace|undefined {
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
   ...(task.development?.stage==='build'?[{id:prefix+':build',type:'tool' as const,tool:'terminal' as const,title:text('traceBuild'),status:task.status==='failed'?'failed' as const:task.status==='succeeded'?'succeeded' as const:'running' as const,output:{kind:'terminal' as const,command:'npm run build',output:text(task.status==='failed'?'traceBuildFailed':task.status==='succeeded'?'traceBuildComplete':'traceBuildRunning')}}]:[]),
   {id:prefix+':preview',type:'tool' as const,tool:website?'browser' as const:'file' as const,title:text(preview),status:task.status==='failed'?'failed' as const:task.status==='succeeded'?'succeeded' as const:'running' as const,resources:{artifactIds:task.status==='succeeded'?[task.artifactId??'artifact-'+task.id+'-'+task.attempt]:[]},output:website?{kind:'browser' as const,title:task.title,summary:text(task.status==='succeeded'?'tracePreviewComplete':'tracePreviewRunning')}:{kind:'file' as const,operation:'write' as const,content:task.prompt+'\n\n'+text('resultText')}}
  ]}]:[])
 ]}
}
