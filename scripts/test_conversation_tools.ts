import assert from 'node:assert/strict'
import {DemoModel,STORAGE_KEY,type Snapshot} from '../packages/demo/model'
import {presentConversation,presentChatTurn} from '../packages/demo/conversation/presentation'
import {forkComposer,emptyComposer,submissionSnapshot,consumeSubmission,readComposers,trySkillComposer} from '../packages/demo/browser/composers'
import {resolveBranch,validBranch} from '../packages/demo/conversation/branch'
import {appendReference,fileReference,wholeFileReference,messageReference,resolveReferences,validReferences,cloneReference} from '../packages/demo/conversation/context'
import {messagePlainText} from '../packages/demo/conversation/message-text'
import {conversationSearchDocuments,findConversationMatches} from '../packages/demo/conversation/search'
import {taskAtAttempt} from '../packages/demo/conversation/attempts'
import {referenceHref,resolveMarkdownResource} from '../packages/demo/conversation/markdown-resources'
import {editFileAnnotation,fileAnnotationMarks,fileAnnotationTarget} from '../packages/demo/conversation/file-annotation'
import {projectFileCopies,projectFileSaveState,validProjectFileCopies} from '../packages/demo/conversation/project-files'
import {conversationScope} from '../packages/demo/collaboration'

let now=100000
const values=new Map<string,string>(),storage={getItem:(key:string)=>values.get(key)??null,setItem:(key:string,value:string)=>{values.set(key,value)}}
const model=new DemoModel(storage,()=>now,false),initial=model.getSnapshot()
const fileSnapshot=structuredClone(initial),fileTask=fileSnapshot.tasks.find(task=>task.id==='example-project-32')!
const codeFile={id:'annotation-code',name:'report.py',size:15,type:'text/plain',excerpt:'hello\nworld\n'}
fileTask.attachments=[...(fileTask.attachments??[]),codeFile]
const fileSelection={taskId:fileTask.id,attempt:fileTask.attempt,fileId:codeFile.id,origin:'upload' as const}
const annotation=fileReference(fileSnapshot,fileTask.id,fileSelection,{start:6,end:11},'annotation-1','说明这一行')
assert.equal(annotation.summary,'world');assert.deepEqual(resolveReferences(fileSnapshot,fileTask.id,[annotation]),[])
assert.deepEqual(resolveMarkdownResource(referenceHref(annotation),{references:[annotation]}),{kind:'reference',reference:annotation})
assert.throws(()=>resolveReferences(fileSnapshot,'task-demo',[annotation]),/不可用/)
const stale=structuredClone(fileSnapshot);stale.tasks.find(task=>task.id===fileTask.id)!.attachments!.find(item=>item.id===codeFile.id)!.excerpt='hello\nother\n'
assert.throws(()=>resolveReferences(stale,fileTask.id,[annotation]),/不可用/)
const fileCopy=cloneReference(annotation);assert.equal(fileCopy.kind,'file');if(fileCopy.kind==='file'&&!fileCopy.wholeFile){fileCopy.file.name='changed';fileCopy.range.start=0};assert.equal(annotation.file.name,'report.py');assert.equal(annotation.range.start,6)
assert.throws(()=>fileReference(fileSnapshot,fileTask.id,{...fileSelection,origin:'reply'},{start:0,end:5},'bad'),/无效/)
assert.equal(fileAnnotationMarks(fileSnapshot,fileTask.id,fileSelection,codeFile,[annotation]).length,1)
const entire=wholeFileReference(fileSnapshot,fileTask.id,fileSelection,'entire-1')
assert.equal(entire.wholeFile,true);assert.equal(entire.summary,codeFile.name)
assert.deepEqual(resolveReferences(fileSnapshot,fileTask.id,[entire]),[])
assert.equal(fileAnnotationMarks(fileSnapshot,fileTask.id,fileSelection,codeFile,[entire]).length,0,'a whole-file quote is not a code annotation')
assert.throws(()=>editFileAnnotation([entire],entire.id,'','not an annotation'),/无法添加批注/)
assert.throws(()=>resolveReferences(fileSnapshot,'task-demo',[entire]),/不可用/)
assert.throws(()=>resolveReferences(stale,fileTask.id,[entire]),/不可用/)
assert.equal(validReferences([{...entire,range:{start:0,end:3}}]),false,'whole-file quotes cannot silently contain a fragment range')
assert.equal(validReferences([{...entire,summary:'different'}]),false,'whole-file metadata cannot claim unrecorded content')
const entireCopy=cloneReference(entire);if(entireCopy.kind==='file')entireCopy.file.name='changed';assert.equal(entire.file.name,codeFile.name)
const repeated=wholeFileReference(fileSnapshot,fileTask.id,fileSelection,'entire-2')
assert.deepEqual(appendReference([entire],repeated),[entire],'the same file keeps its original reference identity')
assert.equal(appendReference([{...entire,request:'保留已有要求'}],repeated)[0].request,'保留已有要求','requoting does not discard a pending request')
const renamedFile=structuredClone(fileSnapshot);renamedFile.tasks.find(task=>task.id===fileTask.id)!.attachments!.find(file=>file.id===codeFile.id)!.name='changed.py'
assert.throws(()=>appendReference([entire],wholeFileReference(renamedFile,fileTask.id,fileSelection,'entire-3')),/不可用/,'a reused file ID cannot silently replace an existing reference')
const metadataOnly={id:'metadata-only',name:'without-text.md',size:16,type:'text/markdown'}
fileTask.attachments!.push(metadataOnly)
const metadataReference=wholeFileReference(fileSnapshot,fileTask.id,{...fileSelection,fileId:metadataOnly.id},'metadata-only-reference')
assert.deepEqual(resolveReferences(fileSnapshot,fileTask.id,[metadataReference]),[],'a recorded file need not invent an excerpt to be referenced')
const projectSnapshot=structuredClone(fileSnapshot),projectScope=conversationScope(projectSnapshot,fileTask.id)
let projectConversation=projectSnapshot.conversations.find(item=>item.id===projectScope)
if(!projectConversation){projectConversation={id:projectScope,title:'本地测试项目',coordinatorId:'developer'};projectSnapshot.conversations.push(projectConversation)}
projectConversation.projectId='mock-project'
const completeText='# 本地完整文档',completeFile={id:'complete-markdown',name:'complete.md',size:new TextEncoder().encode(completeText).length,type:'text/markdown',excerpt:completeText,reconstructedText:true as const}
projectSnapshot.tasks.find(task=>task.id===fileTask.id)!.attachments!.push(completeFile)
const completeSelection={...fileSelection,fileId:completeFile.id}
assert.equal(projectFileSaveState(projectSnapshot,fileTask.id,completeSelection),'available')
assert.equal(projectFileSaveState(projectSnapshot,fileTask.id,{...fileSelection,fileId:metadataOnly.id}),'unavailable','a metadata-only file cannot be saved as a complete project copy')
const projectValues=new Map<string,string>([[STORAGE_KEY,JSON.stringify(projectSnapshot)]]),projectStorage={getItem:(key:string)=>projectValues.get(key)??null,setItem:(key:string,value:string)=>{projectValues.set(key,value)}}
const projectModel=new DemoModel(projectStorage,()=>now,false)
await assert.rejects(projectModel.saveProjectFile(fileTask.id,'other-project',completeSelection),/不可用/)
await projectModel.saveProjectFile(fileTask.id,'mock-project',completeSelection)
assert.equal(projectFileSaveState(projectModel.getSnapshot(),fileTask.id,completeSelection),'saved')
await assert.rejects(projectModel.saveProjectFile(fileTask.id,'mock-project',completeSelection),/不可用/,'a duplicate copy cannot silently replace a saved file')
const savedCopy=projectFileCopies(projectModel.getSnapshot(),fileTask.id)[0]
assert.equal(savedCopy.file.excerpt,completeText);assert.equal(savedCopy.simulated,true)
assert.equal(validProjectFileCopies([{...savedCopy,file:{...savedCopy.file,reconstructedText:undefined}}]),false)
const copiedSnapshot=structuredClone(projectModel.getSnapshot())
copiedSnapshot.tasks.find(task=>task.id===fileTask.id)!.attachments!.find(file=>file.id===completeFile.id)!.excerpt='已改变'
assert.equal(projectFileSaveState(copiedSnapshot,fileTask.id,completeSelection),'unavailable','a changed source cannot overwrite an existing copy')
assert.equal(projectFileCopies(copiedSnapshot,fileTask.id)[0].file.excerpt,completeText,'the saved mock copy is independent of its source')
const otherProject=structuredClone(projectModel.getSnapshot());otherProject.conversations.find(item=>item.id===projectScope)!.projectId='other-project'
assert.deepEqual(projectFileCopies(otherProject,fileTask.id),[],'copies are scoped to their recorded project')
const sameProject=structuredClone(projectModel.getSnapshot());sameProject.conversations.push({id:'another-conversation',title:'同一项目',coordinatorId:'developer',projectId:'mock-project'})
assert.equal(projectFileCopies(sameProject,'another-conversation')[0].file.excerpt,completeText,'another conversation in the same project can read its copy')
const reloadedProject=new DemoModel(projectStorage,()=>now,false);assert.equal(projectFileCopies(reloadedProject.getSnapshot(),fileTask.id)[0].file.excerpt,completeText)
projectModel.dispose();reloadedProject.dispose()
assert.equal((editFileAnnotation([annotation],annotation.id,'说明这一行','新的说明')[0] as typeof annotation).request,'新的说明')
assert.throws(()=>editFileAnnotation([annotation],annotation.id,'已过期','不能覆盖'),/无法添加批注/)
assert.deepEqual(editFileAnnotation([annotation],annotation.id,'说明这一行',null),[])
const ambiguous=structuredClone(fileSnapshot),ambiguousTask=ambiguous.tasks.find(task=>task.id===fileTask.id)!
ambiguousTask.contentStream={schema:1,items:[{id:'same-file',type:'resource',file:codeFile}]}
assert.equal(fileAnnotationTarget(ambiguous,fileTask.id,{taskId:fileTask.id,attempt:fileTask.attempt,fileId:codeFile.id},codeFile),undefined,'an unspecified upload/reply origin must not be guessed')
assert.equal(fileAnnotationTarget(ambiguous,fileTask.id,fileSelection,codeFile)?.origin,'upload','an explicitly selected upload remains available')
const htmlFile={id:'annotation-html',name:'page.html',size:50,type:'text/html',excerpt:'<main>\n<h1>标题</h1>\n</main>'}
fileTask.attachments!.push(htmlFile)
const htmlSelection={taskId:fileTask.id,attempt:fileTask.attempt,fileId:htmlFile.id,origin:'upload' as const}
assert.equal(fileAnnotationTarget(fileSnapshot,fileTask.id,htmlSelection,htmlFile),undefined,'HTML preview itself does not enable source annotation')
assert.equal(fileAnnotationTarget(fileSnapshot,fileTask.id,htmlSelection,htmlFile,true)?.origin,'upload','the recorded source view can enable HTML annotation')
const annotationStorage={getItem:(key:string)=>key===STORAGE_KEY?JSON.stringify(fileSnapshot):null,setItem:(_key:string,_value:string)=>{}}
const annotationModel=new DemoModel(annotationStorage,()=>now,false)
const annotationTurn=await annotationModel.converse(fileTask.id,'请解释这段代码','developer','workstation',[],[],[annotation],'auto')
assert.equal(annotationModel.getSnapshot().tasks.find(task=>task.id===annotationTurn)?.references?.[0].kind,'file','a file annotation follows the normal submission path')
annotationModel.dispose()
const legacy=structuredClone(initial);legacy.showcaseCatalogVersion=5
const final=legacy.tasks.find(task=>task.id==='example-project-32')!
final.suggestion={schema:1,id:'r04b-provided-suggestions',commands:[{content:'将访谈整理为清晰的行动清单',commandType:'followup_requirement'},{content:'对比方案中的风险与约束'},{content:'为下次讨论准备材料'}]}
storage.setItem(STORAGE_KEY,JSON.stringify(legacy));const upgraded=new DemoModel(storage,()=>now,false)
assert.ok(upgraded.getSnapshot().tasks.find(task=>task.id===final.id)!.suggestion!.commands[0].content.includes('本项目'))
final.suggestion.commands[0].content='用户自己的追问';storage.setItem(STORAGE_KEY,JSON.stringify(legacy));const edited=new DemoModel(storage,()=>now,false)
assert.equal(edited.getSnapshot().tasks.find(task=>task.id===final.id)!.suggestion!.commands[0].content,'用户自己的追问')
storage.setItem(STORAGE_KEY,JSON.stringify(initial));upgraded.dispose();edited.dispose()
const history=presentConversation(initial,'example-release-project-19'),messages=history.timeline.filter(item=>item.kind==='message').map(item=>item.id)
const skill={name:'模拟技能',version:'2',file:{id:'skill-file',name:'skill.md',size:4,type:'text/plain',excerpt:'data',reconstructedText:true as const},targets:[{scope:'personal' as const,installedVersion:'2'}],defaultScope:'personal' as const,simulated:true as const}
const skillDraft=trySkillComposer({...emptyComposer(),draft:'保留新任务草稿'},skill)
assert.equal(skillDraft.draft,'保留新任务草稿');assert.deepEqual(skillDraft.attachments,[skill.file])
assert.equal(trySkillComposer(skillDraft,skill).attachments.length,1,'reopening the same simulated skill does not duplicate its material')
assert.throws(()=>trySkillComposer(skillDraft,{...skill,file:{...skill.file,name:'other.md'}}),/不同文件/,'a reused file ID cannot silently select a different material')
assert.throws(()=>trySkillComposer(skillDraft,{...skill,targets:[{scope:'personal'}]}),/先模拟添加/,'an uninstalled mock skill cannot be tried')
const draft=forkComposer(history.turns.map(turn=>({task:turn.task,response:turn.response})),{...emptyComposer(),draft:'保留未发送要求'},messages)
assert.equal(draft.draft,'保留未发送要求')
assert.equal(draft.branch?.turns.length,19)
assert.equal(draft.branch?.messageIds?.length,2)
assert.equal(resolveBranch(initial,draft.branch!).length,19)
assert.equal(resolveBranch(initial,draft.branch!)[0].prompt,history.turns[0].task.prompt)
const forkTurns=history.turns.map(turn=>({task:turn.task,response:turn.response})),last=forkTurns.length-1
forkTurns[last]={...forkTurns[last],task:{...forkTurns[last].task,forkWorkspace:{deviceName:'本地设备',state:'ready',simulated:true}}}
const workspaceDraft=forkComposer(forkTurns,emptyComposer(),messages,'worktree')
assert.deepEqual(workspaceDraft.branch?.workspace,{deviceName:'本地设备',strategy:'worktree',simulated:true})
const workspaceSubmission=submissionSnapshot(workspaceDraft)
assert.notStrictEqual(workspaceSubmission.branch?.workspace,workspaceDraft.branch?.workspace,'nested workspace metadata must be detached from the draft')
assert.doesNotThrow(()=>structuredClone(workspaceSubmission.branch),'branch metadata is a cloneable submission snapshot')
const reactiveWorkspace=new Proxy(workspaceDraft.branch!.workspace!,{})
assert.throws(()=>structuredClone(reactiveWorkspace),'a reactive object cannot be directly cloned')
const reactiveSubmission=submissionSnapshot({...workspaceDraft,branch:{...workspaceDraft.branch!,workspace:reactiveWorkspace}})
assert.doesNotThrow(()=>structuredClone(reactiveSubmission.branch),'submission unwraps nested reactive workspace data')


assert.equal(resolveBranch(initial,workspaceDraft.branch!).length,19,'workspace selection does not alter inherited history')
forkTurns[last]={...forkTurns[last],task:{...forkTurns[last].task,forkWorkspace:{deviceName:'本地设备',state:'not-git',simulated:true}}}
assert.throws(()=>forkComposer(forkTurns,emptyComposer(),messages,'worktree'),/不可用/,'a non-Git workspace cannot select a worktree')
assert.equal(forkComposer(forkTurns,emptyComposer(),messages,'reuse').branch?.workspace?.strategy,'reuse')
forkTurns[last]={...forkTurns[last],task:{...forkTurns[last].task,forkWorkspace:{deviceName:'本地设备',state:'offline',simulated:true}}}
assert.throws(()=>forkComposer(forkTurns,emptyComposer(),messages,'reuse'),/不可用/,'an offline device cannot be reused')
assert.equal(validBranch({...draft.branch,workspace:{deviceName:'本地设备',strategy:'unsafe',simulated:true}}),false)

assert.ok(!validBranch({...draft.branch,turns:[draft.branch!.turns[0],draft.branch!.turns[0]]}))
assert.throws(()=>resolveBranch(initial,{...draft.branch!,messageIds:['missing']}),/不可用/)
assert.throws(()=>resolveBranch(initial,{...draft.branch!,conversationId:'task-demo'}),/不可用/)
assert.throws(()=>resolveBranch(initial,{...draft.branch!,turns:draft.branch!.turns.slice(-4)}),/不可用/)
const sent=submissionSnapshot(draft)
sent.branch!.turns[0].attempt=999
assert.equal(draft.branch!.turns[0].attempt,1)
assert.equal(consumeSubmission(draft,submissionSnapshot(draft)).branch,undefined)
assert.ok(consumeSubmission({...draft,branch:{...draft.branch!,title:'后来选择的来源'}},submissionSnapshot(draft)).branch)
storage.setItem('drafts',JSON.stringify({new:draft}))
assert.deepEqual(readComposers(storage,'drafts').new.branch,draft.branch)
const branchId=await model.converse(undefined,'在继承的项目基础上检查风险','developer','workstation',[],[],[],'chat',draft.branch)
assert.deepEqual(model.getSnapshot().tasks.find(task=>task.id===branchId)!.branch,draft.branch)
assert.throws(()=>readComposers({getItem:()=>JSON.stringify({new:{...draft,branch:{schema:8}}}),setItem(){}},'drafts'),/不可用/)
await assert.rejects(model.converse(branchId,'再次继承','developer','workstation',[],[],[],'chat',draft.branch),/不可用/)

const id=await model.create('生成需要验证的文档','developer','workstation',true)
now+=4200;model.advance()
const failed=model.getSnapshot().tasks.find(task=>task.id===id)!
assert.equal(failed.status,'failed')
assert.throws(()=>messageReference('running',{...failed,status:'running'},'assistant',{start:0,end:1}),/无效/)
const prompt=messagePlainText(failed.prompt),reference=messageReference(id,failed,'user',{start:0,end:prompt.length})
assert.ok(validReferences([reference]))
assert.deepEqual(resolveMarkdownResource(referenceHref(reference),{references:[reference]}),{kind:'reference',reference})
assert.deepEqual(resolveReferences(model.getSnapshot(),id,[reference]),[])
assert.throws(()=>resolveReferences(model.getSnapshot(),'task-demo',[reference]),/不可用/)
assert.throws(()=>resolveReferences(model.getSnapshot(),id,[{...reference,summary:'伪'.repeat(reference.summary.length)}]),/不可用/)
assert.ok(!validReferences([{...reference,range:{start:-1,end:2}}]))
const copied=cloneReference(reference);copied.range!.end=1
assert.equal(reference.range.end,prompt.length)
const old=structuredClone(failed)
const oldAnswer=messagePlainText(failed.answer??'')
assert.ok(oldAnswer.length>0)
const answerReference=messageReference(id,failed,'assistant',{start:0,end:Math.min(600,oldAnswer.length)})
await model.retry(id)
const retried=model.getSnapshot().tasks.find(task=>task.id===id)!
assert.equal(retried.attempt,2)
assert.equal(retried.answer,'')
assert.equal(taskAtAttempt(retried,1)!.answer,old.answer)
assert.deepEqual(taskAtAttempt(retried,1)!.workTrace,old.workTrace)
assert.deepEqual(taskAtAttempt(retried,1)!.events,old.events)
assert.deepEqual(resolveReferences(model.getSnapshot(),id,[reference]),[],'old attempt references remain fixed after retry')
assert.deepEqual(resolveReferences(model.getSnapshot(),id,[answerReference]),[],'an assistant quote still resolves to the original attempt while the retry runs')
now+=8100;model.advance()
const complete=model.getSnapshot().tasks.find(task=>task.id===id)!
assert.equal(complete.status,'succeeded')
assert.equal(complete.attemptHistory!.length,1)
assert.deepEqual(complete.attemptHistory![0].events,old.events,'new execution does not mutate the archived event array')
assert.equal(presentChatTurn(model.getSnapshot(),complete).attempts[0].answer,old.answer)
const restored=new DemoModel(storage,()=>now,false)
assert.deepEqual(restored.getSnapshot().tasks.find(task=>task.id===id)!.attemptHistory,complete.attemptHistory)
assert.deepEqual(resolveReferences(restored.getSnapshot(),id,[answerReference]),[],'an assistant quote survives retry and storage restoration')
const corrupt=structuredClone(restored.getSnapshot());corrupt.tasks.find(task=>task.id===id)!.attemptHistory![0].workTrace={schema:1,groups:[{id:'x',title:'x',items:[{id:'x',type:'tool',tool:'terminal',title:'x',status:'failed',output:{kind:'terminal',command:'x',output:42}}]}]} as unknown as typeof complete.workTrace
storage.setItem(STORAGE_KEY,JSON.stringify(corrupt));assert.throws(()=>new DemoModel(storage,()=>now,false),/格式/)
storage.setItem(STORAGE_KEY,JSON.stringify(restored.getSnapshot()))

const documents=conversationSearchDocuments(presentConversation(initial,'example-project-32').timeline)
assert.ok(documents.some(doc=>doc.turnId==='example-project'))
assert.ok(findConversationMatches(documents,'需求').length>0)
assert.equal(messagePlainText('**重复** 和 `代码`\n\n下一段'),'重复 和 代码 下一段')
const literal={key:'test',turnId:'test',role:'user' as const,attempt:1,text:'İ I [a+b] 重复 重复',quotable:true}
assert.deepEqual(findConversationMatches([literal],'[a+b]').map(match=>[match.start,match.end]),[[4,9]])
assert.deepEqual(findConversationMatches([literal],'重复').map(match=>match.start),[10,13])
assert.deepEqual(findConversationMatches([literal],'I').map(match=>match.start),[2])
assert.deepEqual(findConversationMatches([literal],'  '),[])
const attempted=conversationSearchDocuments(presentConversation(restored.getSnapshot(),id).timeline)
assert.ok(attempted.some(doc=>doc.role==='assistant'&&doc.attempt===1))
assert.ok(attempted.some(doc=>doc.role==='assistant'&&doc.attempt===2))
const delivery=presentConversation(initial,'example-project-32').turns.find(turn=>turn.artifact)!
const delivered=presentConversation(initial,'example-project-32').turns.find(turn=>turn.artifact)!
assert.equal(delivered.contents.filter(item=>item.kind==='artifact'&&item.artifact.id===delivered.artifact!.id).length,1,'an output is rendered exactly once')
assert.ok(!Object.hasOwn(delivered,'completion'),'the obsolete delivery projection cannot duplicate project milestones or source references')
const short=presentChatTurn(initial,{...history.turns[0].task,chatOnly:true,milestone:undefined,artifactId:undefined,references:undefined})
assert.ok(!short.artifact,'ordinary chat does not gain a delivery card')
for(const item of [model,restored])item.dispose()
console.log('PASS conversation tools: complete branch identities, immutable attempt history, fixed message quotes, exact search offsets, persistence rejection and contextual deliveries')
