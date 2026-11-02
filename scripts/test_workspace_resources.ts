import {installLongFixture} from './fixtures/legacy-showcases'
import assert from 'node:assert/strict'
import {DemoModel,STORAGE_KEY,type ToolOutput} from '../packages/demo/model'
import {archiveAttempt,attemptViews} from '../packages/demo/conversation/attempts'
import {conversationResources,toolDetail,toolNavigation,toolRecords} from '../packages/demo/conversation/tool-detail'
import {workspaceResource,rememberWorkspaceResource,rememberWorkspaceVisit,closeWorkspaceResource} from '../packages/demo/conversation/workspace-resources'
import {taskMarkdownResources,resolveMarkdownResource,attachmentHref} from '../packages/demo/conversation/markdown-resources'
import {jobActivityVisible,jobDetail,jobGroupDetail,jobResultView} from '../packages/demo/conversation/job-detail'
import {questionPreview,questionPreviewSummary} from '../packages/demo/conversation/question-preview'
import {validateQuestion} from '../packages/demo/conversation/question'
import {answerLinkDetail} from '../packages/demo/conversation/answer-link-reader'
import {attachmentDetail,resolveAttachmentSelection,uploadedAttachmentSelection} from '../packages/demo/conversation/attachment-reader'
import {conversationFiles} from '../packages/demo/conversation/queries'
import {attachmentKind,availableFileCategories,browseFileGroups,downloadFileGroups,recordedDownloads,fileLibraryView,saveFileLibraryView} from '../packages/demo/browser/file-library'
import {artifactArchive,recordedFileArchive,MAX_ARCHIVE_FILES} from '../packages/demo/browser/download'
import {fileNavigatorEntries,navigatorSelected} from '../packages/demo/conversation/file-navigator'
import {attachmentCopyContent,attachmentLocateRequest} from '../packages/demo/conversation/file-actions'

const memory=new Map<string,string>(),storage={getItem:(key:string)=>memory.get(key)??null,setItem:(key:string,value:string)=>{memory.set(key,value)}}
installLongFixture(storage)
const data=structuredClone(new DemoModel(storage,()=>100000,false).getSnapshot())
const artifact=data.artifacts[0],task=data.tasks.find(item=>item.id===artifact.taskId)!
const day=new Date(2026,2,9,12),today=new Date(day);today.setHours(0,0,0,0)
const yesterday=new Date(today);yesterday.setDate(yesterday.getDate()-1)
const batchDates=[today.getTime(),yesterday.getTime(),yesterday.getTime()-1].map((created,index)=>({key:'date-'+index,kind:'artifact' as const,artifact:{...artifact,id:'date-'+index,created}}))
assert.deepEqual(downloadFileGroups(batchDates,day.getTime()).map(group=>[group.id,group.items[0].key]),[['today','date-0'],['yesterday','date-1'],['earlier','date-2']],'download groups follow local calendar day boundaries')
assert.throws(()=>artifactArchive(Array(MAX_ARCHIVE_FILES+1).fill(artifact)),/Invalid artifact selection/,'archives reject selections beyond the displayed UI limit')
const completeText={id:'same',name:'example.txt',type:'text/plain',size:5,excerpt:'hello',reconstructedText:true as const},summaryText={id:'summary',name:'summary.txt',type:'text/plain',size:10,excerpt:'partial'}
const recordedBatch=recordedDownloads([], [completeText,summaryText], [{key:'attempt-1',taskId:task.id,taskTitle:task.title,attempt:1,file:completeText}])
assert.deepEqual(recordedBatch.map(item=>item.key),['upload:same','reply:attempt-1'],'same file id from upload and reply has distinct archive identity and summaries are excluded')
assert.equal(downloadFileGroups(recordedBatch,day.getTime())[0].id,'unknown','undated files do not get an invented timestamp')
const browseFamilies=batchDates.map(({artifact})=>({artifact,versions:[artifact]})),reply={key:'attempt-1',taskId:task.id,taskTitle:task.title,attempt:1,file:completeText}
assert.deepEqual(browseFileGroups([completeText],browseFamilies,[reply],[],true,day.getTime()).map(group=>[group.id,group.items.map(item=>item.key)]),[['today',['artifact:date-0']],['yesterday',['artifact:date-1']],['earlier',['artifact:date-2']],['unknown',['upload:same','reply:attempt-1']]],'the dialog groups only recorded dates and preserves upload/reply identities')
assert.deepEqual(browseFileGroups([completeText],browseFamilies,[reply],[],false,day.getTime()).map(group=>group.id),['uploads','generated','replies'],'the existing workspace keeps source groups')
const linksData=structuredClone(data),linksTask=linksData.tasks.find(item=>item.id===task.id)!
linksTask.answer.contents={schema:1,blocks:[{id:'same-link',type:'link',link:{kind:'web',title:'演示网页',url:'https://example.com/old'}}]}
const priorLink=archiveAttempt(linksTask);linksTask.attempt++;linksTask.attemptHistory=[priorLink]
linksTask.answer.contents={schema:1,blocks:[{id:'same-link',type:'link',link:{kind:'web',title:'演示网页',url:'https://example.com/new'}}]}
const linkRecords=conversationResources(linksData,linksTask.id).links
assert.equal(linkRecords.length,2);assert.notEqual(linkRecords[0].key,linkRecords[1].key,'links with the same block ID in different attempts remain distinct')
assert.equal(answerLinkDetail(linksData,linksTask.id,{taskId:linksTask.id,attempt:priorLink.attempt,itemId:'same-link'})?.link.url,'https://example.com/old','a historical link opens its own recorded attempt')
assert.equal(answerLinkDetail(linksData,'missing',{taskId:linksTask.id,attempt:priorLink.attempt,itemId:'same-link'}),undefined,'link readers do not cross conversations')
assert.deepEqual(browseFileGroups([],[],[],linkRecords,true,day.getTime()).map(group=>[group.id,group.items.length]),[['unknown',2]],'link cards without timestamps are not assigned invented dates')
assert.ok(availableFileCategories([],[],linkRecords).some(category=>category.id==='link'),'recorded links make their category available')
assert.ok(new TextDecoder().decode(recordedFileArchive(recordedBatch)).includes('hello'),'complete recorded text is archived')
assert.throws(()=>recordedFileArchive([{key:'summary',kind:'upload',file:summaryText}]),/Attachment is only a preview/,'partial summaries cannot be archived as originals')
assert.throws(()=>recordedFileArchive([recordedBatch[0],recordedBatch[0]]),/Invalid file selection/,'duplicate archive identities are rejected')
const categoryFiles=[['需求.pdf','application/pdf','document'],['统计.csv','text/csv','spreadsheet'],['方案.pptx','','slides'],['预览.png','','image'],['录音.mp3','audio/mpeg','media'],['main.ts','text/plain','code'],['网页.url','text/uri-list','link'],['归档.zip','application/zip','other']] as const
assert.deepEqual(categoryFiles.map(([name,type])=>attachmentKind({id:name,name,type,size:0})),categoryFiles.map(([, ,kind])=>kind),'file categories follow recorded type and extension')
assert.deepEqual(availableFileCategories(categoryFiles.map(([name,type])=>({id:name,name,type,size:0})),[{artifact:{...artifact,kind:'website'},versions:[artifact]}]).map(item=>item.id),['slides','document','spreadsheet','image','media','code','website','link','other'],'available categories have a stable source-oriented order')
saveFileLibraryView('legacy-pdf',{query:'',filter:'all',kind:'pdf',expanded:[]})
assert.equal(fileLibraryView('legacy-pdf').kind,'document','old PDF filter remains usable after categories are consolidated')
const trace=(output:string)=>({schema:1 as const,items:[{id:'same-id',type:'tool' as const,tool:'terminal' as const,title:'构建',status:'succeeded' as const,output:{kind:'terminal' as const,command:'build',output}}]})
task.attempt=1;task.status='failed';task.contentStream=trace('原始失败输出');task.attemptHistory=undefined
const first=archiveAttempt(task)
task.attempt=2;task.status='succeeded';task.contentStream=trace('新尝试输出');task.attemptHistory=[first]
const old={taskId:task.id,attempt:1,itemId:'same-id'},current={...old,attempt:2}
assert.equal(toolDetail(data,task.id,old)?.item.output?.kind,'terminal')
assert.deepEqual(toolDetail(data,task.id,old)?.item.output,{kind:'terminal',command:'build',output:'原始失败输出'})
assert.deepEqual(toolDetail(data,task.id,current)?.item.output,{kind:'terminal',command:'build',output:'新尝试输出'})
assert.equal(toolDetail(data,'missing',old),undefined,'resource resolution is limited to its conversation')
assert.deepEqual(toolNavigation(data,task.id,current).previous,old)
assert.deepEqual(toolNavigation(data,task.id,{...old,followLatest:true}).current,current)
assert.equal(task.status,'succeeded','reading historical records never changes execution state')
task.contentStream.items.push({...task.contentStream.items[0],id:'next-step'})
assert.deepEqual(toolNavigation(data,task.id,current).current,current,'a newly recorded step does not interrupt historical reading')
assert.equal(toolNavigation(data,task.id,{...old,followLatest:true}).current?.itemId,'next-step','only explicit latest following advances the reader')
task.contentStream.items.pop()

const generated={id:'generated-file',name:'结果.txt',type:'text/plain',size:5,excerpt:'hello'},mediaFile={id:'media-file',name:'示例.wav',type:'audio/wav',size:20},imageFile={id:'image-file',name:'示例.png',type:'image/png',size:20}
task.contentStream={schema:1,items:[{id:'generated-event',type:'resource',file:generated},{id:'generated-tool',type:'tool',tool:'file',title:'查看结果',status:'succeeded',resources:{attachmentIds:[generated.id]}},{id:'media-event',type:'media-generation',generationId:'speech-1',mediaType:'speech',status:'succeeded',file:mediaFile},{id:'image-event',type:'image-generation',images:[{id:'image-result',status:'succeeded',file:imageFile}]}]}
assert.equal(resolveMarkdownResource(attachmentHref(generated),taskMarkdownResources(task))?.kind,'attachment','a process link resolves a file emitted by this turn')
assert.equal(toolDetail(data,task.id,{taskId:task.id,attempt:2,itemId:'generated-tool'})?.attachments[0].id,generated.id,'tool details resolve the same emitted resource')
assert.equal(resolveMarkdownResource(attachmentHref(mediaFile),taskMarkdownResources(task))?.kind,'attachment','a media file resolves only from its actual recorded attempt')
assert.ok(conversationResources(data,task.id).replies.some(item=>item.file.id===mediaFile.id),'a generated media file is available in the conversation files')
assert.equal(resolveMarkdownResource(attachmentHref(imageFile),taskMarkdownResources(task))?.kind,'attachment')
assert.ok(conversationResources(data,task.id).replies.some(item=>item.file.id===imageFile.id),'a generated image is available in the conversation files')
const generatedAttempt=archiveAttempt(task)
task.attempt=3;task.contentStream={schema:1,items:[]};task.attemptHistory=[first,generatedAttempt]
assert.ok(attemptViews(task).find(item=>item.attempt===2)?.files.some(file=>file.id===mediaFile.id),'a generated media file remains in its archived attempt')
assert.ok(attemptViews(task).find(item=>item.attempt===2)?.files.some(file=>file.id===imageFile.id),'a generated image remains in its archived attempt')
assert.equal(resolveMarkdownResource(attachmentHref(mediaFile),taskMarkdownResources(task)),undefined,'a later attempt cannot claim a previous media file')
assert.equal(toolDetail(data,task.id,{taskId:task.id,attempt:2,itemId:'generated-tool'})?.attachments[0].id,generated.id,'historical tool details retain their own generated resources')
const attachment={taskId:task.id,attempt:2,fileId:generated.id},attachmentTab=workspaceResource(data,task.id,{kind:'attachment',selection:attachment})!
assert.equal(attachmentDetail(data,task.id,attachment)?.file.excerpt,'hello','an archived file keeps its attempt contents')
assert.equal(attachmentDetail(data,task.id,{...attachment,attempt:3}),undefined,'a newer attempt does not claim an earlier output')
assert.equal(attachmentDetail(data,'missing',attachment),undefined,'file readers cannot cross conversations')
assert.equal(attachmentTab.target.kind,'attachment');assert.notEqual(attachmentTab.id,workspaceResource(data,task.id,{kind:'attachment',selection:{...attachment,fileId:mediaFile.id}})?.id)
const conflict=structuredClone(data),conflictTask=conflict.tasks.find(item=>item.id===task.id)!,conflictAttempt=conflictTask.attemptHistory!.find(item=>item.attempt===2)!
conflictAttempt.contentStream!.items.push({id:'duplicate-file',type:'resource',file:{...generated,excerpt:'other'}})
assert.equal(attachmentDetail(conflict,task.id,attachment),undefined,'conflicting records do not resolve by first-match guessing')
assert.equal(resolveAttachmentSelection(conflict,task.id,{taskId:task.id,attempt:2},generated),undefined,'conflicts inside one origin cannot be selected by first-match guessing')
const uploads=structuredClone(data),uploadTask=uploads.tasks.find(item=>item.id===task.id)!,upload={id:'upload',name:'输入.txt',type:'text/plain',size:5,excerpt:'输入内容'}
uploadTask.attachments=[upload]
assert.deepEqual(uploadedAttachmentSelection(uploads,uploadTask.id,upload),{taskId:uploadTask.id,attempt:3,fileId:upload.id,origin:'upload'},'a unique uploaded file keeps its task and origin identity')
const replyFile={...upload,size:0,excerpt:'回复摘要'}
uploadTask.answer.contents={schema:1,blocks:[{id:'reply-file',type:'attachment',attachment:replyFile}]}
const uploadSelection={taskId:uploadTask.id,attempt:3,fileId:upload.id,origin:'upload' as const},replySelection={...uploadSelection,origin:'reply' as const}
assert.equal(attachmentDetail(uploads,uploadTask.id,{taskId:uploadTask.id,attempt:3,fileId:upload.id}),undefined,'conflicting upload and reply metadata cannot be read without a source')
assert.equal(attachmentDetail(uploads,uploadTask.id,uploadSelection)?.file.excerpt,'输入内容')
assert.equal(attachmentDetail(uploads,uploadTask.id,replySelection)?.file.excerpt,'回复摘要')
assert.equal(resolveMarkdownResource(attachmentHref(upload),taskMarkdownResources(uploadTask)),undefined,'an ambiguous Markdown ID cannot silently point to the upload or the reply')
const repeated=structuredClone(uploadTask);repeated.answer.contents={schema:1,blocks:[{id:'same-file',type:'attachment',attachment:upload}]}
assert.equal(resolveMarkdownResource(attachmentHref(upload),taskMarkdownResources(repeated))?.kind,'attachment','identical duplicate metadata remains addressable')
assert.equal(resolveAttachmentSelection(uploads,uploadTask.id,{taskId:uploadTask.id,attempt:3},replyFile)?.origin,'reply','matching recorded fields identify the reply source')
assert.notEqual(workspaceResource(uploads,uploadTask.id,{kind:'attachment',selection:uploadSelection})?.id,workspaceResource(uploads,uploadTask.id,{kind:'attachment',selection:replySelection})?.id,'conflicting origins keep separate reader identities')
const navigator=fileNavigatorEntries(uploads,uploadTask.id)
assert.equal(navigator.filter(item=>item.file.id===upload.id).length,2,'navigator keeps upload and reply origins distinct')
assert.equal(navigatorSelected(navigator,uploadSelection),navigator.find(item=>item.selection.origin==='upload'&&item.file.id===upload.id)?.key)
assert.equal(navigatorSelected(navigator,{...uploadSelection,origin:undefined}),undefined,'ambiguous origin cannot be highlighted by guessing')
assert.deepEqual(fileNavigatorEntries(uploads,'missing'),[],'navigator never crosses conversations')
assert.equal(attachmentLocateRequest(uploads,uploadTask.id,uploadSelection)?.role,'user')
assert.equal(attachmentLocateRequest(uploads,uploadTask.id,replySelection)?.role,'assistant')
assert.equal(attachmentLocateRequest(uploads,'missing',uploadSelection),undefined,'file location stays within its conversation')
assert.deepEqual(attachmentCopyContent(completeText),{content:'hello',label:'fileCopyContent'})
assert.deepEqual(attachmentCopyContent(summaryText),{content:'partial',label:'fileCopyExcerpt'},'a partial record is identified as an excerpt')
assert.equal(attachmentCopyContent({...completeText,name:'report.pdf',type:'application/pdf'}),undefined,'binary readers do not offer misleading text copies')
const longNavigator=structuredClone(data),longTemplate=longNavigator.tasks[0]
longNavigator.tasks=Array.from({length:1000},(_,index)=>({...longTemplate,id:'navigator-'+index,parentTaskId:index?'navigator-'+(index-1):undefined,attempt:1,attemptHistory:undefined,attachments:[{id:'file-'+index,name:'文件'+index+'.txt',type:'text/plain',size:1,excerpt:'a'}],contentStream:{schema:1,items:[]},answer:{text:''}}))
longNavigator.conversations=[{id:'navigator-0',title:'长会话文件',coordinatorId:'developer'}]
const longFiles=fileNavigatorEntries(longNavigator,'navigator-999')
assert.equal(longFiles.length,1000,'navigator preserves every file in a thousand-turn conversation')
assert.equal(longFiles.at(-1)?.selection.taskId,'navigator-999')
const later={...structuredClone(uploadTask),id:uploadTask.id+'-later',parentTaskId:uploadTask.id};uploads.tasks.push(later)
assert.equal(uploadedAttachmentSelection(uploads,later.id,upload),undefined,'a merged upload shared by multiple turns has no guessed source')
assert.equal(uploadedAttachmentSelection(uploads,'missing',upload),undefined,'uploaded readers remain within the conversation')
const projectFile=conversationFiles(data,'example-project-32').find(file=>file.id==='project-interviews')!
const projectUpload=uploadedAttachmentSelection(data,'example-project-32',projectFile)
assert.equal(projectUpload?.origin,'upload','the long history keeps its upload distinct from a reply summary with different recorded size')
assert.equal(attachmentDetail(data,'example-project-32',projectUpload)?.file.size,projectFile.size)
task.attempt=2;task.attemptHistory=[first];task.contentStream=trace('新尝试输出')

const a=workspaceResource(data,task.id,{kind:'artifact',artifactId:artifact.id})!
const nextArtifact={...artifact,id:artifact.id+'-next',version:artifact.version+1};data.artifacts.push(nextArtifact)
const b=workspaceResource(data,task.id,{kind:'artifact',artifactId:nextArtifact.id})!
assert.notEqual(a.id,b.id,'two fixed versions are independent readers')
const remembered=rememberWorkspaceResource(rememberWorkspaceResource([a],a),b)
assert.equal(remembered.length,2,'opening the same fixed resource does not duplicate it')
assert.equal(closeWorkspaceResource(remembered,b.id).next?.id,a.id)
const fileTab=workspaceResource(data,task.id,{kind:'panel',panel:'files',taskId:task.id})!
const tabs=[a,b,fileTab],history=[a.id,b.id,fileTab.id].reduce(rememberWorkspaceVisit,[] as string[])
const reopened=rememberWorkspaceVisit(history,a.id),closed=closeWorkspaceResource(tabs,a.id,reopened)
assert.deepEqual(reopened,[b.id,fileTab.id,a.id],'reopening a tab records a visit without changing its visual position')
assert.deepEqual(closed.resources.map(item=>item.id),[b.id,fileTab.id])
assert.equal(closed.next?.id,fileTab.id,'closing a reopened file returns to the most recently visited remaining resource')
assert.equal(workspaceResource(data,'missing',a.target),undefined)
const oldReader=workspaceResource(data,task.id,{kind:'tool',selection:old})!,newReader=workspaceResource(data,task.id,{kind:'tool',selection:current})!
assert.equal(rememberWorkspaceResource([oldReader],newReader).length,1,'one computer tab keeps its selected record')
const scoped=structuredClone(data),scopedTask=scoped.tasks.find(item=>item.id===task.id)!
scopedTask.contentStream={schema:1,items:[{id:'child',type:'job',jobId:'child-job',kind:'agent',title:'整理资料',agent:'示例',status:'running',detail:'本地任务描述',activity:[{id:'child-note',type:'chat',text:'先核对资料'}, {id:'child-tool',type:'tool',tool:'file',title:'读取输入',status:'running'}, {id:'child-status',type:'status-update',severity:'info',description:'继续处理'}]},{id:'q',type:'question',question:{schema:1,id:'q',multiple:false,prompt:'继续吗？',options:[{id:'yes',label:'继续'}],preview:{title:'实施方案',excerpt:'已记录的内容'}}}]}
const child={taskId:task.id,attempt:2,itemId:'child'},question={...child,itemId:'q'}
assert.equal(jobDetail(scoped,task.id,child)?.item.status,'running')
assert.deepEqual(jobDetail(scoped,task.id,child)?.activity.map(event=>event.type),['chat','tool','status-update'],'the child reader retains the recorded event types and order')
const groupedChild=structuredClone(scoped),groupedTask=groupedChild.tasks.find(item=>item.id===task.id)!,savedJob=groupedTask.contentStream!.items[0]
if(savedJob.type!=='job')throw new Error('expected child event')
assert.equal(jobActivityVisible({...savedJob,activity:undefined}),true,'a running agent can expose its status even before any events arrive')
assert.equal(jobActivityVisible({...savedJob,activity:undefined,status:'pending'}),true,'a pending agent can expose its status')
assert.equal(jobActivityVisible({...savedJob,activity:undefined,status:'queued'}),true,'a queued agent can expose its status')
assert.equal(jobActivityVisible({...savedJob,activity:undefined,status:'paused'}),false,'a paused job without events does not invent a process')
assert.equal(jobActivityVisible({...savedJob,activity:undefined,kind:'exec'}),false,'an execution without recorded activity does not invent a process')
assert.equal(jobActivityVisible({...savedJob,activity:undefined,status:'succeeded'}),false,'a completed job without events does not invent a disclosure')
assert.deepEqual(jobResultView({...savedJob,completionMarkdown:'已完成',resultPreview:'{"count":2}'}),{summary:'已完成',output:{kind:'json',content:'{\n  "count": 2\n}',collapsed:true}},'an agent completion and its raw JSON remain distinct')
assert.deepEqual(jobResultView({...savedJob,resultPreview:'{invalid'}),{summary:undefined,output:{kind:'markdown',content:'{invalid',collapsed:false}},'invalid JSON stays as its recorded text')
assert.deepEqual(jobResultView({...savedJob,kind:'exec',resultPreview:'exit 1'}),{output:{kind:'terminal',content:'本地任务描述\nexit 1',collapsed:false}},'execution detail and output remain literal and in source order')
assert.deepEqual(jobResultView({...savedJob,kind:'exec',resultPreview:undefined}),{output:{kind:'terminal',content:'本地任务描述',collapsed:false}},'an execution with only detail still has a result')
assert.equal(jobResultView({...savedJob,kind:'workflow',completionMarkdown:'仅代理显示',resultPreview:undefined}),undefined,'workflow output does not pretend that an agent completion belongs to it')
groupedTask.contentStream!.items[0]={id:'group',type:'job-group',title:'并行任务',jobs:[savedJob]}
assert.equal(jobDetail(groupedChild,task.id,child)?.item.jobId,'child-job','a grouped child opens the same scoped reader')
const groupSelection={...child,itemId:'group'}
assert.equal(jobGroupDetail(groupedChild,task.id,groupSelection)?.item.title,'并行任务')
assert.equal(workspaceResource(groupedChild,task.id,{kind:'job',selection:groupSelection})?.description,'并行任务','group readers keep their own resource identity')
const groupedHistory=archiveAttempt(groupedTask);groupedTask.attempt=3;groupedTask.contentStream={schema:1,items:[]};groupedTask.attemptHistory=[first,groupedHistory]
assert.equal(jobDetail(groupedChild,task.id,child)?.item.jobId,'child-job','a grouped child remains scoped to its archived attempt')
assert.equal(jobGroupDetail(groupedChild,task.id,groupSelection)?.item.title,'并行任务','a group remains scoped to its archived attempt')
assert.equal(jobDetail(groupedChild,'missing',child),undefined,'grouped child readers cannot cross conversations')
assert.equal(jobDetail(scoped,'missing',child),undefined,'child readers cannot cross conversations')
assert.equal(questionPreview(scoped,task.id,question)?.preview.excerpt,'已记录的内容')
assert.deepEqual(questionPreviewSummary('## 第一节\n\n正文\n\n## 第二节\n\n其他'),{heading:'第一节',body:'正文'})
assert.deepEqual(questionPreviewSummary('不含标题的摘录'),{body:'不含标题的摘录'})
const childTab=workspaceResource(scoped,task.id,{kind:'job',selection:child})!,questionTab=workspaceResource(scoped,task.id,{kind:'question',selection:question})!
assert.notEqual(childTab.id,questionTab.id,'child and question readers have independent identities')
const groupTab=workspaceResource(groupedChild,task.id,{kind:'job',selection:groupSelection})!
assert.equal(childTab.id,groupTab.id,'groups and children use one conversation job workspace')
const sharedJobTabs=rememberWorkspaceResource([groupTab],childTab)
assert.equal(sharedJobTabs.length,1,'opening a child updates the job workspace without accumulating duplicate tabs')
assert.ok(sharedJobTabs[0].target.kind==='job'&&sharedJobTabs[0].target.selection.itemId==='child','the reused tab keeps the selected child identity')
const savedChild=archiveAttempt(scopedTask);scopedTask.attempt=3;scopedTask.contentStream={schema:1,items:[]};scopedTask.attemptHistory=[first,savedChild]
assert.equal(jobDetail(scoped,task.id,child)?.item.jobId,'child-job','a prior attempt retains its child identity')
assert.equal(questionPreview(scoped,task.id,question)?.preview.title,'实施方案','a prior attempt retains its document')
const recordedStorage=new Map<string,string>(),recordedModel=new DemoModel({getItem:key=>recordedStorage.get(key)??null,setItem:(key,value)=>{recordedStorage.set(key,value)}},()=>100000,false)
const recorded=structuredClone(recordedModel.getSnapshot()),travel=recorded.tasks.find(item=>item.id==='example-manus-long-expense-4')!
const initial=recorded.tasks.find(item=>item.id==='example-manus-long-expense')!,latest=recorded.tasks.find(item=>item.id==='example-manus-long-expense-5')!
const planSelection={taskId:initial.id,attempt:1,itemId:'expense-recording:accounting-question'}
const planDetail=questionPreview(recorded,latest.id,planSelection)!
assert.match(planDetail.workspace?.files[0].content??'',/^# 费阅移动应用：实施方案\n\n## 产品与实现/,'the project plan uses the question title and recorded excerpt')
const planTab=workspaceResource(recorded,latest.id,{kind:'question',selection:planSelection})!
const firstArtifact=recorded.artifacts.find(item=>item.version===1&&item.projectCode?.id==='expense-project')!
assert.equal(planTab.id,workspaceResource(recorded,latest.id,{kind:'artifact',artifactId:firstArtifact.id})?.id,'the question and later artifact reuse one project tab')
const invalidPlan=structuredClone(planDetail.question)
invalidPlan.preview!.project!.file.path='missing/plan.md'
assert.throws(()=>validateQuestion(invalidPlan),'a project plan must refer to an observed root entry')
invalidPlan.preview!.project!.file.path='plan.md'
invalidPlan.preview!.project!.tree.find(entry=>entry.name==='plan.md')!.folder=true
assert.throws(()=>validateQuestion(invalidPlan),'a root file cannot be presented as a directory')
const receipt={taskId:travel.id,attempt:1,itemId:'expense-recording:receipt-example'}
assert.equal(jobDetail(recorded,travel.id,receipt)?.result?.includes('pnpm check'),true)
assert.equal(jobDetail(recorded,travel.id,receipt)?.steps.length,7,'captured child steps belong to the event')
assert.equal(jobDetail(recorded,'example-manus-long-expense',receipt),undefined,'a selected ancestor cannot expose future child events')
const invalidSteps=structuredClone(recorded)
const invalidChild=invalidSteps.tasks.find(item=>item.id===travel.id)!.contentStream!.items.find(item=>item.id===receipt.itemId)!
if(invalidChild.type!=='job')throw new Error('expected child event')
invalidChild.steps=['']
assert.throws(()=>new DemoModel({getItem:()=>JSON.stringify(invalidSteps),setItem:()=>{}},()=>100000,false,false),'invalid recorded child steps are rejected')
recordedModel.dispose()
const browser:ToolOutput={kind:'browser',title:'已保存查询',summary:'演示记录',query:'资源工作区',results:[{title:'参考',url:'https://example.org/reference',summary:'已保存的结果'}]}
task.contentStream.items[0]={id:'browser',type:'tool',tool:'browser',title:'查询',status:'succeeded',output:browser}
storage.setItem(STORAGE_KEY,JSON.stringify(data))
assert.doesNotThrow(()=>new DemoModel(storage,()=>100000,false))
browser.results![0].url='javascript:alert(1)'
storage.setItem(STORAGE_KEY,JSON.stringify(data))
assert.throws(()=>new DemoModel(storage,()=>100000,false),/格式/,'recorded result URLs must be safe web links')
console.log('PASS resource readers: fixed-version identity, deduplication, close selection, scoped attempt history, latest navigation and validated recorded links')
