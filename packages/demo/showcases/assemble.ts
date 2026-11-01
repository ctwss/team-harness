import type {Snapshot,Task,Artifact,Message,ConversationWork} from '../model'
import {developmentTodos} from '../development'
import {text} from '../i18n'
import type {ShowcaseExample as Example} from '../showcase-types'
import {fixedArtifactReference} from '../conversation/context'
import {recordedPromptTime} from '../mock/recorded-long-metadata'
import {taskAttachmentDetail} from '../conversation/attachment-reader'
import type {RecordedFileIdentity} from '../conversation/file-record'

/** Fill a caller-owned draft; the model persists only after success. Preserve existing samples. */
export function appendExamples(data:Snapshot,now:number,entries:readonly {key:string;title:string}[],bodies:Record<string,Example>):number {
 const existing=new Set([...data.tasks.map(t=>t.id),...data.conversations.map(c=>c.id)])
 let added=0
 for(const [index,example] of entries.entries()){
  const root='example-'+example.key,body=bodies[example.key]
  if(existing.has(root)){
   for(const [turnIndex,turn] of body.turns.entries()){
    const target=data.tasks.find(item=>item.id===(turnIndex?root+'-'+(turnIndex+1):root))
    // Catalog 6 replaces only the exact obsolete default commands, preserving edits.
    const legacy={schema:1,id:'r04b-provided-suggestions',commands:[{content:'将访谈整理为清晰的行动清单',commandType:'followup_requirement'},{content:'对比方案中的风险与约束'},{content:'为下次讨论准备材料'}]}
    if((data.showcaseCatalogVersion??0)<6&&example.key==='project'&&turn.key==='close'&&target?.prompt===turn.prompt&&JSON.stringify(target.suggestion)===JSON.stringify(legacy))target.suggestion=structuredClone(turn.suggestion)
    if(!turn.recoveryOf)continue
    const sourceIndex=body.turns.findIndex(item=>item.key===turn.recoveryOf),sourceId=sourceIndex?root+'-'+(sourceIndex+1):root
    const source=data.tasks.find(item=>item.id===sourceId)
    if(sourceIndex>=0&&target&&!target.recoveryOf&&source&&target.prompt===turn.prompt&&source.prompt===body.turns[sourceIndex].prompt)target.recoveryOf=sourceId
   }
   continue
  }
  const tasks:Task[]=[],artifacts:Artifact[]=[]
  const title=example.title
  const byKey=new Map<string,Task>(),deliveries=new Map<string,Artifact>()
  for(const [turnIndex,turn] of body.turns.entries()){
   const bot=data.bots.find(b=>b.id===(turn.bot??'developer'))??data.bots[0]
   const runtime=data.runtimes.find(r=>r.provider===bot?.provider)
   if(!bot||!runtime)throw new Error(text('runtimeMissing'))
   const id=turnIndex?root+'-'+(turnIndex+1):root,started=turn.startedAt??now-(entries.length-index)*3600000+(turn.startedOffset??turnIndex*12000)
   const finished=started+(turn.duration??8000)
   const status=turn.status??'succeeded',complete=status==='succeeded'||status==='approved'
   const previous=turn.deliverable?deliveries.get(turn.deliverable.key):artifacts.at(-1)
   const task:Task={id,title:turnIndex?turn.prompt:title,prompt:turn.prompt,botId:bot.id,machineId:runtime.machineId,runtimeId:runtime.id,status,started,step:complete?4:2,attempt:1,failFirst:status==='failed',answer:turn.answer,chatOnly:!turn.document&&!turn.development,events:[{status:'queued',at:started},{status:'running',at:started+2000},{status,at:finished}],...(turnIndex?{parentTaskId:tasks.at(-1)!.id}:{})}
   const recordedAt=recordedPromptTime(task);if(recordedAt!==undefined)task.recordedPromptAt=recordedAt
   if(turn.key)byKey.set(turn.key,task)
   if(turn.initiator){const author=data.bots.find(b=>b.id===turn.initiator);if(!author)throw new Error(text('missing'));task.initiator={id:author.id,name:author.name,kind:'bot'}}
   if(turn.recoveryOf){const source=byKey.get(turn.recoveryOf);if(!source)throw new Error(text('missing'));task.recoveryOf=source.id}
   if(turn.dependsOn)task.dependsOn=turn.dependsOn.map(key=>{const source=byKey.get(key);if(!source)throw new Error(text('missing'));return source.id})
   if(turn.milestone)task.milestone=turn.milestone
   if(turn.sources)task.references=turn.sources.map(key=>{const source=byKey.get(key),artifact=artifacts.find(a=>a.id===source?.artifactId);if(!artifact)throw new Error(text('noArtifact'));return fixedArtifactReference(root,artifact)})
   if(turn.answerContents)task.answerContents=turn.answerContents
   if(turn.workTrace)task.workTrace=structuredClone(turn.workTrace)
   if(turn.contentStream)task.contentStream=structuredClone(turn.contentStream)
   if(turn.messageFeature)task.messageFeature=turn.messageFeature
   if(turn.suggestion)task.suggestion=structuredClone(turn.suggestion)
   if(turn.attachments)task.attachments=turn.attachments.map(file=>({...file,size:new TextEncoder().encode(file.excerpt??'').length}))
   const fileIdentity=(record:Pick<RecordedFileIdentity,'fileId'|'origin'>)=>{const selection={taskId:id,attempt:task.attempt,fileId:record.fileId,origin:record.origin},detail=taskAttachmentDetail(task,selection);if(!detail)throw new Error(text('schemaError'));return {...selection,file:structuredClone(detail.file)}}
   if(turn.fileShares?.length)(data.fileShares??=[]).push(...turn.fileShares.map(record=>({...record,...fileIdentity(record)})))
   if(turn.fileFavorites?.length)(data.fileFavorites??=[]).push(...turn.fileFavorites.map(record=>({...record,...fileIdentity(record)})))
   if(turn.fileHistories?.length)(data.fileHistories??=[]).push(...turn.fileHistories.map(record=>({...record,...fileIdentity(record)})))
   if(turn.fileBriefs?.length)(data.fileBriefs??=[]).push(...turn.fileBriefs.map(record=>({...record,...fileIdentity(record)})))
   if(turn.teamwork)task.delegations=data.bots.filter(b=>b.id!==bot.id).map(b=>({botId:b.id,assignment:b.responsibility}))
   if(turn.development)task.development=turn.development
   if(turn.document||turn.development){
    task.output=turn.development?'website':'document';task.reviewRequired=turn.review===true
    if(previous)task.previousArtifactId=previous.id
    if(complete){
     const artifact:Artifact={id:'artifact-'+id,taskId:id,title:turn.deliverable?.title??turn.development?.name??example.title,kind:task.output,reviewRequired:turn.review===true,version:turn.deliverable?(previous?.version??0)+1:artifacts.length+1,approved:status==='approved',content:turn.document??turn.answer,created:finished,...(previous?{previousArtifactId:previous.id}:{}),...(turn.development?{development:turn.development}:{})}
     if(task.references)artifact.references=task.references
     task.artifactId=artifact.id;artifacts.push(artifact)
     if(turn.deliverable)deliveries.set(turn.deliverable.key,artifact)
    }
   }
   if(turn.annotation){
    const source=byKey.get(turn.annotation.source),artifact=artifacts.find(item=>item.id===source?.artifactId)
    if(!artifact)throw new Error(text('noArtifact'))
    const feedback={id:id+'-annotation',artifactId:artifact.id,target:'hero' as const,anchor:turn.annotation.anchor,content:turn.annotation.content,status:'resolved' as const,created:artifact.created+2000,revisionTaskId:id}
    data.feedback.push(feedback);task.feedbackIds=[feedback.id]
   }
   tasks.push(task)
  }
  data.conversations.push({id:root,title,coordinatorId:tasks[0].botId})
  data.tasks.push(...tasks);data.artifacts.push(...artifacts)
  const last=tasks.at(-1)!,development=last.development
  if(development||body.work){
   const work:ConversationWork={rootTaskId:root,goal:{title:development?.name??example.title,status:body.complete||development?.stage==='build'?'complete':'active'},plan:body.work??{revision:tasks.length,summary:example.title,items:['确认范围与信息层级','确认方向和页面','交付可预览版本']},todos:development?developmentTodos(development.stage,true):(body.work?.items??[]).map(title=>({title,status:body.complete?'done' as const:'active' as const}))}
   data.conversationWork.push(work)
  }
  for(const entry of body.messages??[]){
   const source=byKey.get(entry.after)
   if(!source)throw new Error(text('missing'))
   data.messages.push({id:root+'-message-'+entry.after,conversationId:root,author:entry.author,authorRef:{id:'member-liming',name:entry.author,kind:'human'},content:entry.content,created:source.events!.at(-1)!.at+1000})
  }
  if(body.discussion){
   const authorRef={id:'member-liming',name:'李明',kind:'human' as const}
   const message:Message={id:root+'-human',conversationId:root,author:'李明',authorRef,content:body.discussion,created:tasks[0].started+9000}
   data.messages.push(message)
  }
  if(body.feedback&&artifacts.length){
   const feedbackArtifact=artifacts.at(-2)??artifacts[0]
   const feedback={id:root+'-feedback',artifactId:feedbackArtifact.id,target:'hero' as const,anchor:{page:'home' as const,element:'home.title' as const},content:'标题改为“今天一起发现小惊喜”',status:body.feedback,created:feedbackArtifact.created+2000,...(body.feedback==='resolved'?{revisionTaskId:last.id}:{})}
   data.feedback.push(feedback)
   if(body.feedback==='resolved')last.feedbackIds=[feedback.id]
  }
  if(body.share&&artifacts.length){
   const sourceId=typeof body.share==='string'?byKey.get(body.share)?.artifactId:undefined
   const original=typeof body.share==='string'?artifacts.find(artifact=>artifact.id===sourceId):artifacts.find(artifact=>artifact.development?.stage==='build')??artifacts[0]
   if(!original)throw new Error(text('noArtifact'))
   const artifact:Artifact={...original,...(original.development?{development:{...original.development,changes:{...original.development.changes}}}:{})}
   data.shares.push({id:root+'-share',artifact,revoked:false})
  }
  added++
 }
 return added
}
