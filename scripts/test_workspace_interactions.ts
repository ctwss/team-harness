import {seed as baseFixture} from './fixtures/base-snapshot'
import {createQuestionDrafts} from '../packages/demo/browser/question-drafts'
import {artifactArchive,artifactMarkdown} from '../packages/demo/browser/download'
import {fileLibraryView,saveFileLibraryView} from '../packages/demo/browser/file-library'
import assert from 'node:assert/strict'
import {DemoModel,STORAGE_KEY,pendingTasks,type StoragePort} from '../packages/demo/model'
import {activityForContent,presentConversation,presentChatTurn} from '../packages/demo/conversation/presentation'
import {activeQuestion,approvalTitle,waitingForAnswer,questionCardPresentation,questionResponse,secretAcknowledgement,validateQuestion,type TaskQuestion} from '../packages/demo/conversation/question'
import {taskWorkGroups} from '../packages/demo/conversation/work-trace'
import {messageSource} from '../packages/demo/conversation/message-text'
import {conversationResources,toolDetail} from '../packages/demo/conversation/tool-detail'
import {jobChildSelection,jobListSelection,jobPanelEntries,jobPanelState,jobPanelStopAction,jobPanelSummaries,jobSummarySelection,jobWorkspaceState} from '../packages/demo/conversation/job-panel'
import {workspaceResource} from '../packages/demo/conversation/workspace-resources'
import {conversationActionOptions} from '../packages/demo/workspace-navigation'
import {fixedArtifactReference} from '../packages/demo/conversation/context'
import {archiveAttempt,attemptViews,taskAtAttempt} from '../packages/demo/conversation/attempts'
import {applyEmailDraftCommand,validEmailDraftEvent,type EmailDraftCommand,type EmailDraftEvent} from '../packages/demo/conversation/email-drafts'
import {applyCalendarCommand,calendarRepeatFrequency,defaultCalendarRepeat,validCalendarCardEvent,validCalendarRepeat,validCalendarSearchEvent,type CalendarCardEvent,type CalendarFields} from '../packages/demo/conversation/calendar-cards'
import {copyMemorySnapshot,validMemoryUpdate,type MemoryUpdateEvent} from '../packages/demo/conversation/memory-update'
import {slideHasContent,validSlidesOutput,type SlidesOutput} from '../packages/demo/conversation/slides'
import {applySlideEdit} from '../packages/demo/conversation/slide-edit'
import {slidePageView} from '../packages/demo/conversation/slides-view'
import {canCropSlideImage,resizeSlideCropFrame,resizeSlideCropImage,slideCropFromRects,slideCropImageRect} from '../packages/demo/conversation/slide-crop-geometry'
import {resizeSlideTableTracks,slideTableTracks} from '../packages/demo/conversation/slide-table-dimensions'
import {slideTableCellBoxes} from '../packages/demo/conversation/slide-table-layout'
import {slideHtmlDocument} from '../packages/demo/browser/slide-html-preview'
import {validStructuredSlide,type StructuredSlide,type StructuredSlideElement} from '../packages/demo/conversation/structured-slide'
import {structuredSlideHtml} from '../packages/demo/conversation/structured-slide-render'
import {structuredChartSvg} from '../packages/demo/conversation/structured-chart'
import {updateContentEvent,type ContentStream} from '../packages/demo/conversation/content-stream'
import {showBranchOrigin} from '../packages/demo/conversation/branch'
import {markdownWriteView} from '../packages/demo/conversation/markdown-write'
import {applyPlanCommand,planToolState,validPlanOutput,type PlanOutput} from '../packages/demo/conversation/plan-card'
import {applyScheduleCommand,validScheduleOutput,type ScheduleOutput} from '../packages/demo/conversation/scheduled-task'
import {validAutomationTrigger,type AutomationTriggerOutput} from '../packages/demo/conversation/automation-trigger'
import {applyPaymentCommand,paymentAmount,paymentVisible,validPaymentRequest,type PaymentRequestEvent} from '../packages/demo/conversation/payment-request'
import {applyFeaturePlanCommand,featureCountdownRemaining,validFeaturePlan,type FeaturePlanEvent} from '../packages/demo/conversation/feature-plan'
import {applyWorkflowCommand,embeddedWorkflowConfirmations,validWorkflowConfirmation,validWorkflowDelivery,workflowConfirmationPlacement,workflowVisible,type WorkflowConfirmationEvent} from '../packages/demo/conversation/workflow'
import {applyInteractionCommand,deployAllowChoices,interactionVisible,validInteractionRequest,type InteractionRequestEvent} from '../packages/demo/conversation/interaction-request'
import {applyServiceNoticeCommand,creditBreakdownSummary,serviceNoticeActionable,serviceNoticeVisible,validServiceNotice,type ServiceNoticeEvent} from '../packages/demo/conversation/service-notice'
import {applyClientAuthorizationCommand,canRecoverAuthorization,validClientAuthorization,type ClientAuthorizationEvent} from '../packages/demo/conversation/client-authorization'
import {applyMeetingRecordCommand,meetingDuration,meetingRecord,validMeetingRecord,type MeetingRecordEvent} from '../packages/demo/conversation/meeting-record'
import {applyShopifyDeleteCommand,validShopifyDelete,type ShopifyDeleteEvent} from '../packages/demo/conversation/shopify-delete'
import {applyVideoRequestCommand,validVideoRequest,videoRequestVisible,type VideoRequestEvent} from '../packages/demo/conversation/video-approval'
import {applySessionEventCommand,invitationText,sessionEventVisible,validSessionEvent,type SessionEvent} from '../packages/demo/conversation/session-events'
import {applyConfigSuggestionCommand,configReferenceExpectation,configSuggestionActionable,configSuggestionCommandScope,configSuggestionLayout,configSuggestionRenderKey,resolveConfigSuggestion,validConfigSuggestion,type ConfigSuggestionEvent} from '../packages/demo/conversation/config-suggestion'
import {configProjectFile} from '../packages/demo/conversation/config-project-file'
import {configInstructionText} from '../packages/demo/conversation/config-diff'
import {applyBrowserChoiceCommand,browserChoiceState,validBrowserChoice,type BrowserChoiceEvent} from '../packages/demo/conversation/browser-choice'
import {addonCardState,canOpenAddon,validAddonOutput,type AddonOutput} from '../packages/demo/conversation/addon-card'
import {applyQualityAdviceCommand,qualityAdviceVisible,validQualityAdvice,type QualityAdviceEvent} from '../packages/demo/conversation/quality-advice'
import {applyBrowserSuggestionCommand,browserSuggestionVisible,validBrowserSuggestion,type BrowserSuggestionEvent} from '../packages/demo/conversation/browser-suggestion'
import {socialSearchState,validSocialSearch,type SocialSearchEvent} from '../packages/demo/conversation/social-search'
import {applySocialPostCommand,validSocialPost,type SocialPostEvent} from '../packages/demo/conversation/social-post'
import {applyMarketingCommand,marketingActionable,marketingResultDetail,validMarketing,type MarketingEvent} from '../packages/demo/conversation/marketing'
import {applyMarketingModeCommand,marketingModeRemaining,marketingModeVisible,validMarketingMode,type MarketingModeEvent} from '../packages/demo/conversation/marketing-mode'

let now=10000
const values=new Map<string,string>()
const storage:StoragePort={getItem:key=>values.get(key)??null,setItem:(key,value)=>{values.set(key,value)}}
storage.setItem(STORAGE_KEY,JSON.stringify(baseFixture()))
let model=new DemoModel(storage,()=>now,false,false)
const id=await model.create('生成需求文档，请先确认呈现方式')
const task=()=>model.getSnapshot().tasks.find(task=>task.id===id)!
const question=activeQuestion(task())!,started=task().started
assert.ok(waitingForAnswer(task()))
assert.equal(taskWorkGroups(task()).length,0,'a question asked before execution must not fabricate a prior work process')
assert.ok(pendingTasks(model.getSnapshot()).some(item=>item.id===id))
assert.equal(presentChatTurn(model.getSnapshot(),task()).generating,false)
assert.ok(presentConversation(model.getSnapshot(),id).turns.at(-1)?.contents.some(content=>content.kind==='question'&&content.active))
now+=60000;model.advance()
assert.equal(task().step,0)
assert.equal(task().artifactId,undefined)
assert.equal(task().started,started)
// A card and primary editor use the same recoverable draft, including across refresh.
const drafts=createQuestionDrafts(()=>storage,'test.questions')
drafts.set(question,{selected:[question.options[0].id],note:'主输入回答'})
const recovered=createQuestionDrafts(()=>storage,'test.questions')
assert.equal(recovered.get(question).note,'主输入回答')
assert.deepEqual(recovered.get(question).selected,[question.options[0].id])
let releaseAnswer:(value:boolean)=>void=()=>{},calls=0
const pendingAnswer=recovered.submit(question,async()=>{calls++;return new Promise<boolean>(resolve=>{releaseAnswer=resolve})})
assert.equal(recovered.get(question).submitting,true)
assert.equal(await recovered.submit(question,async()=>{calls++;return true}),false)
releaseAnswer(false);assert.equal(await pendingAnswer,false);assert.equal(calls,1)
assert.equal(recovered.get(question).note,'主输入回答','failure retains editable answer')
assert.equal(recovered.get(question).submissionError,true,'a rejected submission is visible to the card')
assert.equal(await recovered.submit(question,async()=>{throw new Error('failed')}),false)
assert.equal(recovered.get(question).submissionError,true,'an exception also releases the lock and permits retry')
assert.equal(recovered.get(question).submitting,false)
assert.equal(createQuestionDrafts(()=>storage,'test.questions').get(question).submissionError,false,'transient errors are not restored as historical errors')
recovered.set(question,{note:'修改后的回答'})
assert.equal(recovered.get(question).submissionError,false,'editing clears the previous error')
assert.equal(await recovered.submit(question,async()=>true),true)
assert.equal(recovered.get(question).note,'','success removes saved answer')
const immediate={...question,id:question.id+':immediate',selectSends:true as const}
let releaseImmediate:(value:boolean)=>void=()=>{},immediateCalls=0
recovered.set(immediate,{note:'这段自定义回答不会附加到选项'})
const firstChoice=recovered.choose(immediate,immediate.options[0].id,async(selected,note)=>{immediateCalls++;assert.deepEqual(selected,[immediate.options[0].id]);assert.equal(note,'');return new Promise<boolean>(resolve=>{releaseImmediate=resolve})})
assert.equal(await recovered.choose(immediate,immediate.options[1].id,async()=>{immediateCalls++;return true}),false,'a second click cannot send a second response while the first is pending')
releaseImmediate(true);assert.equal(await firstChoice,true);assert.equal(immediateCalls,1)
recovered.set(immediate,{selected:[immediate.options[0].id]})
recovered.set(immediate,{note:'改成自由回答'})
assert.deepEqual(recovered.get(immediate).selected,[],'typing a custom immediate answer clears a previously selected option')
drafts.reconcile([]);assert.equal(drafts.get(question).note,'','stopped and expired questions are pruned')
storage.setItem('test.invalid-questions',JSON.stringify({[question.id]:{selected:['missing',question.options[0].id,question.options[0].id],note:'恢复有效文字'}}))
const sanitized=createQuestionDrafts(()=>storage,'test.invalid-questions').get(question)
assert.deepEqual(sanitized.selected,[question.options[0].id]);assert.equal(sanitized.note,'恢复有效文字')
const badStorage={getItem:()=>'{',setItem:()=>{throw new Error('quota')}}
const volatile=createQuestionDrafts(()=>badStorage,'questions');volatile.set(question,{note:'仍然可编辑'})
assert.equal(volatile.get(question).note,'仍然可编辑');assert.equal(volatile.get(question).storageError,true)
const view={query:'需求',filter:'generated',kind:'document',expanded:['v1']};saveFileLibraryView('scope-a',view)
assert.deepEqual(fileLibraryView('scope-a'),view);assert.equal(fileLibraryView('scope-b').query,'')
const artifact=model.getSnapshot().artifacts[0]!
const archive=artifactArchive([artifact,{...artifact,id:'another',title:'同名/成果'}]),zip=new DataView(archive.buffer)
assert.equal(zip.getUint32(0,true),0x04034b50)
assert.equal(zip.getUint32(archive.length-22,true),0x06054b50)
assert.equal(zip.getUint16(archive.length-14,true),2)
assert.ok(new TextDecoder().decode(archive).includes(artifactMarkdown(artifact)))
assert.throws(()=>artifactArchive([]))
model.dispose();model=new DemoModel(storage,()=>now,false,false)
assert.ok(waitingForAnswer(task()),'waiting survives refresh without producing a result')
for(const [selected,note] of [[[], ''],[['missing'],''],[[question.options[0].id,question.options[1].id],''],[[question.options[0].id,question.options[0].id],''],[[],'x'.repeat(1001)]] as [string[],string][]){await assert.rejects(model.answerQuestion(id,question.id,selected,note))}
await assert.rejects(model.answerQuestion(id,'old-question',[],'回答'))
assert.ok(waitingForAnswer(task()))
// Machine takeover and a human question are independent pauses.
await model.control('workstation','request')
await assert.rejects(model.answerQuestion(id,question.id,[question.options[0].id],''))
now+=10000;await model.control('workstation','release')
assert.equal(task().started,started)
assert.ok(waitingForAnswer(task()))
const afterWorkSnapshot=structuredClone(model.getSnapshot())
afterWorkSnapshot.tasks.find(item=>item.id===id)!.contentStream.items.unshift({id:'prior-note',type:'chat',text:'先检查材料'})
const afterWorkValues=new Map([[STORAGE_KEY,JSON.stringify(afterWorkSnapshot)]])
const afterWorkModel=new DemoModel({getItem:key=>afterWorkValues.get(key)??null,setItem:(key,value)=>{afterWorkValues.set(key,value)}},()=>now,false,false)
await afterWorkModel.answerQuestion(id,question.id,[question.options[0].id],'')
assert.deepEqual(presentConversation(afterWorkModel.getSnapshot(),id).turns.at(-1)!.contents.map(item=>item.kind).slice(0,2),['activity','question'])
now+=2100;afterWorkModel.advance()
const continued=afterWorkModel.getSnapshot().tasks.find(item=>item.id===id)!
const ordered=presentConversation(afterWorkModel.getSnapshot(),id).turns.at(-1)!.contents
assert.deepEqual(ordered.map(item=>item.kind).slice(0,3),['activity','question','activity'],'new work remains after the question')
assert.deepEqual(ordered.filter(item=>item.kind==='activity').map(item=>item.kind==='activity'?item.groups?.flatMap(group=>group.items.map(event=>event.id)):[]),[['prior-note'],taskWorkGroups(continued).flatMap(group=>group.items.map(event=>event.id)).filter(item=>item!=='prior-note')])
now+=6100;afterWorkModel.advance()
assert.equal(afterWorkModel.getSnapshot().tasks.find(item=>item.id===id)?.status,'succeeded')
assert.deepEqual(presentConversation(afterWorkModel.getSnapshot(),id).turns.at(-1)!.contents.map(item=>item.kind).slice(0,3),['activity','question','activity'],'completion does not replace the pre-question process')
const finishedTurn=presentConversation(afterWorkModel.getSnapshot(),id).turns.at(-1)!
for(const segment of finishedTurn.contents.filter(item=>item.kind==='activity'))if(segment.kind==='activity'){
 const shown=activityForContent(finishedTurn.activity,segment)
 assert.equal(shown.durationSeconds,undefined,'a segment cannot claim the whole turn duration')
 assert.equal(shown.title,'执行记录')
 if(segment.segment==='before-question'&&segment.groups?.length)assert.equal(activityForContent(finishedTurn.activity,{...segment,groups:segment.groups.map(group=>({...group,state:'stopped'}))}).state,'stopped','an unfinished earlier operation is not displayed as complete')
}
const afterReload=new DemoModel({getItem:key=>afterWorkValues.get(key)??null,setItem:(key,value)=>{afterWorkValues.set(key,value)}},()=>now,false,false)
assert.deepEqual(presentConversation(afterReload.getSnapshot(),id).turns.at(-1)!.contents.map(item=>item.kind).slice(0,3),['activity','question','activity'],'the boundary and both process segments survive reload')
assert.deepEqual(taskAtAttempt({...continued,attempt:2,attemptHistory:[{...archiveAttempt(continued),status:'failed'}]},1)?.contentStream.items.map(item=>item.id),continued.contentStream.items.map(item=>item.id),'attempt history retains recorded event order')
afterReload.dispose()
afterWorkModel.dispose()
await Promise.all([model.answerQuestion(id,question.id,[question.options[0].id],' 保留重点 '),model.answerQuestion(id,question.id,[question.options[0].id],'保留重点')])
const accepted=JSON.stringify(task())
assert.equal(task().started,started,'the original message timestamp and order stay stable')
assert.equal(task().executionStartedAt,now)
assert.ok(taskWorkGroups(task()).length,'after answering, the simulated execution can expose its own work process')
assert.deepEqual(presentConversation(model.getSnapshot(),id).turns.at(-1)!.contents.map(item=>item.kind).slice(0,2),['question','activity'],'the answered question remains before subsequent work')
const reloadedQuestion=new DemoModel(storage,()=>now,false,false)
assert.deepEqual(presentConversation(reloadedQuestion.getSnapshot(),id).turns.at(-1)!.contents.map(item=>item.kind).slice(0,2),['question','activity'],'question order survives reload')
reloadedQuestion.dispose()
assert.equal(task().contentStream.items.find(item=>item.type==='question'&&item.question.id===question.id)?.question.response?.text,'保留重点')
await model.answerQuestion(id,question.id,[question.options[0].id],'保留重点')
assert.equal(JSON.stringify(task()),accepted,'replayed submissions do not restart execution or duplicate events')
await assert.rejects(model.answerQuestion(id,question.id,[],'另一份回答'))
now+=2100;model.advance()
assert.equal(task().step,1)
await model.control('workstation','request');const pausedStart=task().executionStartedAt!
now+=20000;await model.control('workstation','release')
assert.equal(task().executionStartedAt,pausedStart+20000)
assert.equal(task().started,started)
now+=6100;model.advance()
assert.equal(task().status,'succeeded')
assert.ok(task().answer.text.includes('保留重点'))
assert.equal(presentChatTurn(model.getSnapshot(),task()).activity.durationSeconds,8)
const firstTool=task().contentStream.items.find(item=>item.type==='tool')!
assert.equal(toolDetail(model.getSnapshot(),id,{taskId:id,itemId:firstTool.id})?.artifacts.length,0,'reading inputs must not claim the final output')
assert.equal(toolDetail(model.getSnapshot(),'task-demo',{taskId:id,itemId:firstTool.id}),undefined)
const mixed=structuredClone(model.getSnapshot())
const mixedItems=mixed.tasks.find(item=>item.id===id)!.contentStream.items
mixedItems.splice(mixedItems.findIndex(item=>item.id===firstTool.id)+1,0,{id:'failed-peer',type:'tool',tool:'file',title:'失败的其他操作',status:'failed'})
const succeededDetail=toolDetail(mixed,id,{taskId:id,itemId:firstTool.id})!
assert.equal(succeededDetail.group.state,'completed','later work ends the earlier group even when one of its tools failed')
assert.equal(succeededDetail.state,'completed','a failed peer does not relabel a succeeded tool')
assert.equal(toolDetail(mixed,id,{taskId:id,itemId:'failed-peer'})?.state,'failed','the failed peer retains its own status in the same completed group')

assert.equal(conversationResources(model.getSnapshot(),id).families.length,1)
assert.equal(conversationResources(model.getSnapshot(),'task-demo').families.some(family=>family.artifact.taskId===id),false)
assert.ok(conversationActionOptions(model.getSnapshot(),id).some(option=>option.id==='pin'))
await model.pinConversation(id)
assert.ok(conversationActionOptions(model.getSnapshot(),id).some(option=>option.id==='unpin'))
const originalArtifact=model.getSnapshot().artifacts.find(artifact=>artifact.taskId===id)!
const revision=await model.followup(id,'完善这份文档',[],undefined,undefined,[fixedArtifactReference(id,originalArtifact)])
now+=8100;model.advance()
const revisedTask=model.getSnapshot().tasks.find(task=>task.id===revision)!
const revisedFamily=conversationResources(model.getSnapshot(),revision).families
assert.equal(revisedFamily.length,1)
assert.equal(revisedFamily[0].artifact.id,revisedTask.artifactId)
assert.equal(revisedFamily[0].versions.length,2,'resource queries use the selected turn, not just its draft scope')
const revisedTool=taskWorkGroups(revisedTask).flatMap(group=>group.items).find(item=>item.type==='tool')!
assert.equal(toolDetail(model.getSnapshot(),revision,{taskId:revision,itemId:revisedTool.id})?.task.id,revision)
assert.equal(toolDetail(model.getSnapshot(),id,{taskId:revision,itemId:revisedTool.id}),undefined,'a historical turn does not expose future branch tools')
await model.retry(id)
assert.notEqual(activeQuestion(task())!.id,question.id)
assert.equal(task().executionStartedAt,undefined)
assert.equal(toolDetail(model.getSnapshot(),id,{taskId:id,itemId:firstTool.id}),undefined,'retry cannot resolve old tool identities')
await assert.rejects(model.answerQuestion(id,question.id,[],'旧问题'))
await model.stop(id)
assert.equal(waitingForAnswer(task()),false)
await assert.rejects(model.answerQuestion(id,activeQuestion(task())!.id,[],'已停止'))
const multi=await model.create('生成多选需求文档，请先询问我')
const q=activeQuestion(model.getSnapshot().tasks.find(task=>task.id===multi)!)!
assert.equal(q.multiple,true)
assert.deepEqual(questionResponse(q,[q.options[1].id,q.options[0].id],'' ).selected,q.options.slice(0,2).map(option=>option.id))
await model.answerQuestion(multi,q.id,[q.options[1].id,q.options[0].id],'')
await model.answerQuestion(multi,q.id,[q.options[0].id,q.options[1].id],'')
const free=await model.create('生成需求文档，先确认，自由回答')
const freeQ=activeQuestion(model.getSnapshot().tasks.find(task=>task.id===free)!)!
assert.equal(freeQ.options.length,0)
await model.answerQuestion(free,freeQ.id,[],'详细说明')
validateQuestion({...question,response:{selected:[question.options[0].id],text:'',at:now}})
assert.throws(()=>validateQuestion({...question,options:[question.options[0],question.options[0]]}))
const deferredMulti:TaskQuestion={...question,id:'deferred-multi',presentation:'deferred',multiple:true}
validateQuestion(deferredMulti)
assert.equal(questionCardPresentation(deferredMulti),true)
assert.deepEqual(questionResponse(deferredMulti,[deferredMulti.options[1].id,deferredMulti.options[0].id],'补充'),{selected:deferredMulti.options.slice(0,2).map(option=>option.id),text:'补充'})
const deferredFree:TaskQuestion={...question,id:'deferred-free',presentation:'deferred',options:[]}
validateQuestion(deferredFree)
assert.deepEqual(questionResponse(deferredFree,[],'自由回答'),{selected:[],text:'自由回答'})
assert.throws(()=>validateQuestion({...question,presentation:'deferred'}),'a deferred single-choice card must send a choice immediately')
assert.throws(()=>validateQuestion({...deferredFree,presentation:'cascade'}),'an empty non-deferred source question has no option card')
const approval:TaskQuestion={schema:1,id:'approval-local',prompt:'是否允许读取示例目录？',multiple:false,selectSends:true,options:[{id:'allow',label:'允许'},{id:'deny',label:'拒绝'}],approval:{kind:'folder',device:'本地模拟电脑',target:'/demo/project',purpose:'查看示例文件'}}
validateQuestion(approval)
assert.throws(()=>validateQuestion({...approval,presentation:'deferred'}),'authorization retains its own explicit card semantics')
assert.equal(approvalTitle('folder'),'文件夹访问请求')
assert.deepEqual(questionResponse(approval,['allow'],''),{selected:['allow'],text:''})
assert.throws(()=>questionResponse(approval,[],'随意文本'),'approval requests cannot be answered as ordinary free text')
assert.throws(()=>questionResponse(approval,['allow'],'附加内容'),'approval choices cannot silently attach an unrelated draft')
assert.throws(()=>validateQuestion({...approval,options:[{id:'anything',label:'允许'},{id:'deny',label:'拒绝'}]}),'approval answers have explicit allow and deny identities')
const apiApproval:TaskQuestion={...approval,id:'approval-api',prompt:'是否允许示例操作？',approval:{kind:'manus-api',actions:['创建示例任务','管理示例项目'],description:'仅为本地演示，不会调用 API。'}}
validateQuestion(apiApproval)
assert.equal(approvalTitle('manus-api'),'允许这些操作？')
assert.deepEqual(questionResponse(apiApproval,['allow'],''),{selected:['allow'],text:''})
assert.throws(()=>validateQuestion({...apiApproval,approval:{kind:'manus-api',actions:[],description:'说明'}}),'API approval requires recorded actions rather than inventing them')
assert.throws(()=>validateQuestion({...apiApproval,approval:{kind:'manus-api',actions:['相同','相同'],description:'说明'}}),'API approval actions have distinct identities')
const mediaApproval:TaskQuestion={...approval,id:'approval-media',prompt:'请确认示例媒体使用方式。',approval:{kind:'media',description:'媒体确认仅为本地演示。'}}
validateQuestion(mediaApproval)
assert.deepEqual(questionResponse(mediaApproval,['deny'],''),{selected:['deny'],text:''})
assert.throws(()=>questionResponse(mediaApproval,['allow'],''),'media acceptance requires both explicit acknowledgements')
assert.throws(()=>questionResponse(mediaApproval,['allow','media-rights'],''),'one acknowledgement alone is insufficient')
assert.deepEqual(questionResponse(mediaApproval,['media-terms','allow','media-rights'],''),{selected:['allow','media-rights','media-terms'],text:''})
assert.throws(()=>validateQuestion({...mediaApproval,response:{selected:['allow','media-rights'],text:'',at:now}}),'an incomplete saved media approval cannot masquerade as accepted')
const dataApproval:TaskQuestion={...approval,id:'data-control-example',prompt:'确认模拟数据级别',approval:{kind:'data-control',source:'模拟连接器',sourceType:'connector',requiredLevel:'公开',currentLevel:'内部',detail:{type:'file',filename:'example.txt',content:'仅示例内容'}}}
validateQuestion(dataApproval)
assert.deepEqual(questionResponse(dataApproval,['allow'],''),{selected:['allow'],text:''})
assert.throws(()=>questionResponse(dataApproval,['allow'],'保留的普通草稿'),'data-control decisions cannot submit the conversation draft')
assert.throws(()=>validateQuestion({...dataApproval,approval:{kind:'data-control',source:'模拟连接器',sourceType:'connector',requiredLevel:'公开',detail:{type:'file',content:'x'.repeat(32001)}}}),'detail content is bounded')
const touchpoint:TaskQuestion={...approval,id:'touchpoint-example',prompt:'确认模拟联系操作',options:[...approval.options,{id:'always',label:'模拟始终允许'}],approval:{kind:'touchpoint',action:'sms',targets:['虚构号码 001']}}
validateQuestion(touchpoint)
assert.deepEqual(questionResponse(touchpoint,['always'],''),{selected:['always'],text:''})
assert.throws(()=>questionResponse(touchpoint,['always'],'普通草稿'),'simulated contact consent cannot consume the conversation draft')
assert.throws(()=>validateQuestion({...touchpoint,options:approval.options}),'the recorded always choice needs its own identity')
const secretQuestion:TaskQuestion={schema:1,id:'secret-example',prompt:'项目需要示例密钥',multiple:false,selectSends:true,options:[{id:'allow',label:'模拟保存'},{id:'deny',label:'取消'}],secret:{mode:'add',stage:'request',keys:['DEMO_TOKEN','DEMO_KEY']}}
validateQuestion(secretQuestion)
assert.throws(()=>questionResponse(secretQuestion,['allow'],''),'each simulated placeholder requires acknowledgement')
assert.throws(()=>questionResponse(secretQuestion,['allow',secretAcknowledgement('DEMO_TOKEN')],''),'one placeholder cannot acknowledge another')
assert.throws(()=>questionResponse(secretQuestion,['deny'],'any secret value'),'the component never accepts free text values')
assert.deepEqual(questionResponse(secretQuestion,['allow',secretAcknowledgement('DEMO_TOKEN'),secretAcknowledgement('DEMO_KEY')],''),{selected:['allow',secretAcknowledgement('DEMO_TOKEN'),secretAcknowledgement('DEMO_KEY')],text:''})
assert.throws(()=>validateQuestion({...secretQuestion,secret:{...secretQuestion.secret!,value:'not-a-secret'}}),'the saved request permits key names only')
assert.throws(()=>validateQuestion({...secretQuestion,secret:{...secretQuestion.secret!,keys:['SAME','SAME']}}),'key names must have distinct identities')
assert.throws(()=>validateQuestion({...secretQuestion,secret:{...secretQuestion.secret!,stage:'pending'},response:{selected:['deny'],text:'',at:now}}),'an in-flight request cannot already have a decision')
const queueQuestion:TaskQuestion={schema:1,id:'queue-example',prompt:'等待模拟队列',multiple:false,selectSends:true,options:[{id:'cancel',label:'取消等待'},{id:'lite',label:'使用轻量模式'}],queue:{status:'waiting',waitSeconds:125,modes:[{id:'lite',waitSeconds:0}]}}
validateQuestion(queueQuestion)
assert.deepEqual(questionResponse(queueQuestion,['cancel'],''),{selected:['cancel'],text:''})
assert.throws(()=>questionResponse(queueQuestion,['cancel'],'不相关的草稿'),'queue controls cannot submit a user draft')
assert.throws(()=>validateQuestion({...queueQuestion,queue:{...queueQuestion.queue!,modes:[{id:'lite'},{id:'lite'}]}}),'queue mode identities must remain unique')
const approvalValues=new Map<string,string>(),approvalStore:StoragePort={getItem:key=>approvalValues.get(key)??null,setItem:(key,value)=>{approvalValues.set(key,value)}}
approvalStore.setItem(STORAGE_KEY,JSON.stringify(baseFixture()))
const approvalSeed=new DemoModel(approvalStore,()=>now,false,false),approvalId=await approvalSeed.create('本地模拟审批组件')
approvalSeed.dispose()
const approvalSaved=JSON.parse(approvalValues.get(STORAGE_KEY)!),approvalTask=approvalSaved.tasks.find((item:{id:string})=>item.id===approvalId)
approvalTask.status='running';approvalTask.answer.text='';approvalTask.answer.deliveryKind='progress';approvalTask.contentStream={schema:1,items:[{id:approval.id,type:'question',question:approval}]}
approvalStore.setItem(STORAGE_KEY,JSON.stringify(approvalSaved))
const approvalModel=new DemoModel(approvalStore,()=>now,false,false)
assert.equal(waitingForAnswer(approvalModel.getSnapshot().tasks.find(item=>item.id===approvalId)!),true)
const stoppedApprovalValues=new Map<string,string>(approvalValues),stoppedApprovalStore:StoragePort={getItem:key=>stoppedApprovalValues.get(key)??null,setItem:(key,value)=>{stoppedApprovalValues.set(key,value)}}
const stoppedApproval=new DemoModel(stoppedApprovalStore,()=>now,false,false)
await stoppedApproval.stop(approvalId)
const stoppedApprovalTask=stoppedApproval.getSnapshot().tasks.find(item=>item.id===approvalId)!
assert.equal(waitingForAnswer(stoppedApprovalTask),false)
assert.equal(stoppedApprovalTask.contentStream?.items[0].type==='question'&&stoppedApprovalTask.contentStream.items[0].question.response,undefined,'stopping leaves the request unanswered')
stoppedApproval.dispose()
await approvalModel.answerQuestion(approvalId,approval.id,['deny'],'')
const approvalEvent=approvalModel.getSnapshot().tasks.find(item=>item.id===approvalId)!.contentStream!.items[0]
assert.deepEqual(approvalEvent.type==='question'&&approvalEvent.question.response?.selected,['deny'],'only the local response is recorded')
await assert.rejects(approvalModel.answerQuestion(approvalId,approval.id,['allow'],''),'an answered request cannot switch to a different result')
approvalModel.dispose()
const secretSaved=structuredClone(approvalSaved),secretTask=secretSaved.tasks.find((item:{id:string})=>item.id===approvalId)
secretTask.contentStream={schema:1,items:[{id:secretQuestion.id,type:'question',question:secretQuestion}]}
const secretValues=new Map<string,string>(),secretStore:StoragePort={getItem:key=>secretValues.get(key)??null,setItem:(key,value)=>{secretValues.set(key,value)}}
secretStore.setItem(STORAGE_KEY,JSON.stringify(secretSaved))
const secretModel=new DemoModel(secretStore,()=>now,false,false)
await assert.rejects(secretModel.answerQuestion(approvalId,secretQuestion.id,['allow'],''),'the model also requires every simulated acknowledgement')
await secretModel.answerQuestion(approvalId,secretQuestion.id,['allow',...secretQuestion.secret!.keys.map(secretAcknowledgement)],'')
assert.deepEqual(secretModel.getSnapshot().tasks.find(item=>item.id===approvalId)?.contentStream?.items[0].type==='question'&&secretModel.getSnapshot().tasks.find(item=>item.id===approvalId)?.contentStream?.items[0].question.response?.selected,['allow',...secretQuestion.secret!.keys.map(secretAcknowledgement)])
await assert.rejects(secretModel.answerQuestion(approvalId,secretQuestion.id,['deny'],''),'a settled simulated secret request cannot change its decision')
secretModel.dispose()
const pendingSecret=structuredClone(secretSaved);pendingSecret.tasks.find((item:{id:string})=>item.id===approvalId).contentStream.items[0].question.secret.stage='pending'
secretStore.setItem(STORAGE_KEY,JSON.stringify(pendingSecret))
const pendingSecretModel=new DemoModel(secretStore,()=>now,false,false)
await assert.rejects(pendingSecretModel.answerQuestion(approvalId,secretQuestion.id,['deny'],''),'a simulated in-flight request cannot be submitted again')
pendingSecretModel.dispose()
const updateEmail=(model:DemoModel,taskId:string,attempt:number,eventId:string,childId:string,command:EmailDraftCommand)=>model.updateWorkCard(taskId,attempt,eventId,{kind:'email',childId,command})
const emailEvent:EmailDraftEvent={id:'email-drafts',type:'email-drafts',provider:'gmail',drafts:[{id:'draft-a',status:'editing',to:'a@example.invalid',cc:'',bcc:'',subject:'第一封',body:'示例正文',attachments:[]},{id:'draft-b',status:'editing',to:'b@example.invalid',cc:'',bcc:'',subject:'第二封',body:'另一个正文',attachments:[]},{id:'draft-c',status:'editing',to:'',cc:'',bcc:'',subject:'第三封',body:'',attachments:[]}]}
assert.equal(validEmailDraftEvent(emailEvent),true)
assert.equal(validEmailDraftEvent({...emailEvent,drafts:[emailEvent.drafts[0],emailEvent.drafts[0]]}),false,'email drafts need unique child identities')
const atomicEmail=structuredClone(emailEvent)
assert.throws(()=>applyEmailDraftCommand(atomicEmail,'draft-a',{kind:'edit',patch:{subject:'x'.repeat(501)}}))
assert.equal(atomicEmail.drafts[0].subject,'第一封','an invalid command leaves the original event untouched')
const emailSaved=structuredClone(approvalSaved),emailTask=emailSaved.tasks.find((item:{id:string})=>item.id===approvalId)
emailTask.status='succeeded';emailTask.answer.text='完成';emailTask.answer.deliveryKind='result';emailTask.contentStream={schema:1,items:[emailEvent,{id:'email-answer',type:'answer'}]}
const emailValues=new Map<string,string>(),emailStore:StoragePort={getItem:key=>emailValues.get(key)??null,setItem:(key,value)=>{emailValues.set(key,value)}}
emailStore.setItem(STORAGE_KEY,JSON.stringify(emailSaved))
const emailModel=new DemoModel(emailStore,()=>now,false,false),emailAttempt=emailModel.getSnapshot().tasks.find(item=>item.id===approvalId)!.attempt
await updateEmail(emailModel,approvalId,emailAttempt,emailEvent.id,'draft-a',{kind:'edit',patch:{subject:'编辑后'}})
let emailCurrent=emailModel.getSnapshot().tasks.find(item=>item.id===approvalId)!.contentStream!.items[0]
assert.equal(emailCurrent.type==='email-drafts'&&emailCurrent.drafts[0].subject,'编辑后')
assert.equal(emailCurrent.type==='email-drafts'&&emailCurrent.drafts[1].subject,'第二封','editing one draft cannot change another')
await assert.rejects(updateEmail(emailModel,approvalId,emailAttempt+1,emailEvent.id,'draft-a',{kind:'decide',decision:'send'}),'stale attempts cannot change a draft')
await assert.rejects(updateEmail(emailModel,approvalId,emailAttempt,emailEvent.id,'draft-a',{kind:'edit',patch:{subject:'x'.repeat(501)}}),'invalid edits fail before persistence')
emailCurrent=emailModel.getSnapshot().tasks.find(item=>item.id===approvalId)!.contentStream!.items[0]
assert.equal(emailCurrent.type==='email-drafts'&&emailCurrent.drafts[0].subject,'编辑后')
await updateEmail(emailModel,approvalId,emailAttempt,emailEvent.id,'draft-a',{kind:'decide',decision:'send'})
await assert.rejects(updateEmail(emailModel,approvalId,emailAttempt,emailEvent.id,'draft-a',{kind:'edit',patch:{body:'过期编辑'}}),'a decided local draft is immutable')
await updateEmail(emailModel,approvalId,emailAttempt,emailEvent.id,'draft-b',{kind:'decide',decision:'cancel'})
emailCurrent=emailModel.getSnapshot().tasks.find(item=>item.id===approvalId)!.contentStream!.items[0]
assert.deepEqual(emailCurrent.type==='email-drafts'&&emailCurrent.drafts.map(draft=>draft.status),['sent','cancelled','editing'])
await emailModel.followup(approvalId,'进入后续轮次')
await assert.rejects(updateEmail(emailModel,approvalId,emailAttempt,emailEvent.id,'draft-c',{kind:'decide',decision:'send'}),'a newer conversation turn makes earlier drafts read-only')
emailModel.dispose()
const calendarFields:CalendarFields={title:'本地例会',startDate:'2026-10-30',startTime:'09:00',endDate:'2026-10-30',endTime:'10:00',timeZone:'Asia/Shanghai',allDay:false,attendees:'模拟成员',location:'模拟会议室',description:'本地示例'}
const calendarEvent:CalendarCardEvent={id:'calendar-event',type:'calendar-cards',provider:'google-calendar',operation:'update',cards:[{id:'calendar-a',status:'editing',fields:calendarFields,original:{...calendarFields,title:'旧标题'}},{id:'calendar-b',status:'editing',fields:{...calendarFields,title:'另一条'}}]}
assert.equal(validCalendarCardEvent(calendarEvent),true)
assert.equal(validCalendarRepeat({frequency:'weekly',interval:1,weekdays:[1,3],endType:'after',endCount:3}),true)
assert.equal(validCalendarRepeat({frequency:'weekly',interval:1,weekdays:[1,1],endType:'never'}),false)
const defaultRule=defaultCalendarRepeat('2026-10-30'),dailyRule=calendarRepeatFrequency(defaultRule,'daily','2026-10-30')
assert.deepEqual(defaultRule.weekdays,[5])
assert.deepEqual(dailyRule.weekdays,[],'leaving weekly clears weekdays')
assert.deepEqual(calendarRepeatFrequency(dailyRule,'weekly','2026-10-30').weekdays,[5],'returning to weekly restores the start day')
const atomicCalendar=structuredClone(calendarEvent)
assert.throws(()=>applyCalendarCommand(atomicCalendar,'calendar-a',{kind:'edit',patch:{endTime:'08:00'}}),'end time must follow start time')
assert.equal(atomicCalendar.cards[0].fields.endTime,'10:00','invalid calendar edits leave the original event unchanged')
const calendarSaved=structuredClone(emailSaved),calendarTask=calendarSaved.tasks.find((item:{id:string})=>item.id===approvalId)
calendarTask.contentStream={schema:1,items:[calendarEvent,{id:'calendar-answer',type:'answer'}]}
const calendarValues=new Map<string,string>(),calendarStore:StoragePort={getItem:key=>calendarValues.get(key)??null,setItem:(key,value)=>{calendarValues.set(key,value)}}
calendarStore.setItem(STORAGE_KEY,JSON.stringify(calendarSaved))
const calendarModel=new DemoModel(calendarStore,()=>now,false,false)
await calendarModel.updateWorkCard(approvalId,emailAttempt,calendarEvent.id,{kind:'calendar',childId:'calendar-a',command:{kind:'edit',patch:{title:'修改后',repeat:{frequency:'weekly',interval:2,weekdays:[1,3],endType:'after',endCount:3}}}})
const currentCalendar=calendarModel.getSnapshot().tasks.find(item=>item.id===approvalId)!.contentStream!.items[0]
assert.equal(currentCalendar.type==='calendar-cards'&&currentCalendar.cards[0].fields.title,'修改后')
assert.equal(currentCalendar.type==='calendar-cards'&&currentCalendar.cards[1].fields.title,'另一条','calendar cards update independently')
assert.equal(validCalendarSearchEvent({id:'search',type:'calendar-search',provider:'google-calendar',state:'done',query:'例会',items:[{id:'a',title:'周会'},{id:'b',title:'评审',start:'2026-10-30 09:00'}]}),true,'calendar search accepts bounded results')
assert.equal(validCalendarSearchEvent({id:'search',type:'calendar-search',provider:'outlook-calendar',state:'failed',error:'本地模拟失败',items:[]}),true,'failed calendar search keeps its error')
assert.equal(validCalendarSearchEvent({id:'search',type:'calendar-search',provider:'google-calendar',state:'reading',items:[{id:'a',title:'周会'}]}),false,'busy calendar search cannot carry results')
assert.equal(validCalendarSearchEvent({id:'search',type:'calendar-search',provider:'google-calendar',state:'done',items:[{id:'a'}]}),false,'calendar search results need a title')
assert.equal(validCalendarSearchEvent({id:'search',type:'calendar-search',provider:'google-calendar',state:'failed',items:[]}),false,'failed calendar search needs an error')
await assert.rejects(calendarModel.updateWorkCard(approvalId,emailAttempt,calendarEvent.id,{kind:'email',childId:'calendar-a',command:{kind:'decide',decision:'send'}}),'work-card types cannot be crossed')
await calendarModel.updateWorkCard(approvalId,emailAttempt,calendarEvent.id,{kind:'calendar',childId:'calendar-a',command:{kind:'decide',decision:'confirm'}})
await assert.rejects(calendarModel.updateWorkCard(approvalId,emailAttempt,calendarEvent.id,{kind:'calendar',childId:'calendar-a',command:{kind:'edit',patch:{title:'过期编辑'}}}),'confirmed cards are immutable')
calendarModel.dispose()
const deletion=structuredClone(calendarEvent);deletion.operation='delete';delete deletion.cards[0].original
assert.throws(()=>applyCalendarCommand(deletion,'calendar-a',{kind:'edit',patch:{title:'不能编辑'}}),'a deletion confirmation is read-only')
applyCalendarCommand(deletion,'calendar-a',{kind:'decide',decision:'confirm'})
const memoryEvent:MemoryUpdateEvent={id:'memory-event',type:'memory-update',timestamp:now,created:[{id:'new',content:'新增的模拟记忆'}],updated:[{id:'changed',content:'新内容',previous:'旧内容'}],deleted:[{id:'deleted',content:'已删除内容'}],snapshot:{kind:'summary',summary:'本地摘要',edits:['模拟指令']}}
assert.equal(validMemoryUpdate(memoryEvent),true)
assert.equal(validMemoryUpdate({id:'empty-memory',type:'memory-update',timestamp:now}),true,'absent change lists are an empty update, not missing data invented by the UI')
assert.equal(validMemoryUpdate({...memoryEvent,created:[...memoryEvent.created!,...memoryEvent.created!]}),false,'memory change identities must be unique within a category')
assert.equal(validMemoryUpdate({...memoryEvent,snapshot:{kind:'summary',summary:'',edits:['x'.repeat(4001)]}}),false,'oversized local instructions are rejected')
const copiedMemory=copyMemorySnapshot(memoryEvent.snapshot!)
if(copiedMemory.kind==='summary')copiedMemory.edits.push('不改动原记录')
assert.deepEqual(memoryEvent.snapshot?.kind==='summary'&&memoryEvent.snapshot.edits,['模拟指令'])
const memorySaved=structuredClone(emailSaved),memoryTask=memorySaved.tasks.find((item:{id:string})=>item.id===approvalId)
memoryTask.contentStream={schema:1,items:[{id:'memory-before',type:'chat',text:'之前'},memoryEvent,{id:'memory-after',type:'chat',text:'之后'},{id:'memory-answer',type:'answer'}]}
const memoryValues=new Map<string,string>(),memoryStore:StoragePort={getItem:key=>memoryValues.get(key)??null,setItem:(key,value)=>{memoryValues.set(key,value)}}
memoryStore.setItem(STORAGE_KEY,JSON.stringify(memorySaved))
const memoryModel=new DemoModel(memoryStore,()=>now,false,false)
assert.deepEqual(presentConversation(memoryModel.getSnapshot(),approvalId).turns.at(-1)?.contents.map(item=>item.kind),['activity','memory-update','activity','text'],'memory update keeps its recorded position between process segments')
memoryModel.dispose()
const slideOutput:SlidesOutput={kind:'slides',mode:'edit',title:'本地演示文稿',currentId:'page-2',pages:[{id:'page-1',title:'第一页',content:'第一段文本'},{id:'page-2',title:'第二页',content:'第二段文本'}]}
assert.equal(validSlidesOutput(slideOutput),true)
assert.equal(validSlidesOutput({...slideOutput,pages:[{...slideOutput.pages[0],previewState:'generating'},{...slideOutput.pages[1],previewState:'unavailable'}]}),true,'explicit page preview states are retained')
assert.equal(validSlidesOutput({...slideOutput,pages:[{...slideOutput.pages[0],image:'data:image/png;base64,YWJj'}],currentId:'page-1'}),true,'a bounded local raster preview may be recorded')
assert.equal(validSlidesOutput({...slideOutput,pages:[{...slideOutput.pages[0],image:'https://example.com/slide.png'}],currentId:'page-1'}),false,'slide images cannot load remote resources')
assert.equal(validSlidesOutput({...slideOutput,pages:[{...slideOutput.pages[0],image:'data:image/svg+xml;base64,YWJj'}],currentId:'page-1'}),false,'active SVG is not accepted as a recorded raster preview')
assert.equal(validSlidesOutput({...slideOutput,pages:[{...slideOutput.pages[0],html:'<h1>本地幻灯片</h1>'}],currentId:'page-1'}),true,'explicit local HTML can be retained separately from plain text')
assert.equal(validSlidesOutput({...slideOutput,pages:[{...slideOutput.pages[0],html:'x'.repeat(200001)}],currentId:'page-1'}),false,'HTML slide input is bounded')
const imagePage={id:'image-page',title:'图片页',image:'data:image/png;base64,YWJj'}
assert.equal(slidePageView(imagePage).imageState,'loading')
assert.equal(slidePageView(imagePage,undefined,{source:imagePage.image,status:'loaded'}).imageState,'loaded')
assert.equal(slidePageView(imagePage,undefined,{source:imagePage.image,status:'error'}).kind,'unavailable')
assert.equal(slidePageView({...imagePage,content:'已记录文本'},undefined,{source:imagePage.image,status:'error'}).kind,'text','failed images fall back to recorded content')
assert.equal(slidePageView(imagePage,'生成失败').kind,'placeholder','terminal tool status takes precedence over a stale preview')
const htmlPage={...imagePage,html:'<h1>明确记录的页面</h1>'}
assert.equal(slideHasContent({id:'html-only',title:'HTML',html:'<h1>生成中</h1>'}),true,'a streaming HTML-only page is not treated as empty')
assert.equal(slidePageView(htmlPage).kind,'html','the main page uses recorded HTML')
assert.equal(slidePageView(htmlPage,undefined,undefined,'thumb').kind,'image','a recorded image can provide the thumbnail')
assert.equal(slidePageView({...htmlPage,previewState:'generating'},undefined,undefined,'thumb').kind,'html','a streaming HTML slide does not use a stale image thumbnail')
assert.equal(slidePageView(htmlPage,undefined,{source:imagePage.image,status:'error'},'thumb').kind,'html','HTML remains available when the image fails')
const inertSlide=slideHtmlDocument('<meta content="a>b" http-equiv="refresh"><link rel="preconnect" href="https://example.com/"><h1>内容</h1>')
assert.ok(inertSlide.includes("default-src 'none'")&&!inertSlide.includes('http-equiv="refresh"')&&!inertSlide.includes('preconnect'),'local slides prohibit external resources and remove automatic navigation and preconnect')
const structuredSlide:StructuredSlide={size:[960,540],theme:{colors:{text:'#102030',accent:'#2455aa'},textStyles:{body:{fontFamily:'Arial',fontSize:30}}},page:{pageType:'content',background:{type:'solid',color:'#ffffff'},elements:[
 {elementId:'title',elementType:'text',bounds:[20,20,500,60],content:{text:'<strong>报销流程</strong><img src="https://invalid.example/x"><script>blocked()</script>',color:'$text',fontSize:24}},
 {elementId:'shape',elementType:'shape',bounds:[20,100,160,80],shapeName:'roundRect',fill:{type:'solid',color:'$accent'}},
 {elementId:'table',elementType:'table',bounds:[200,100,400,100],columnWidths:[.25,.75],rowHeights:[.4,.6],rows:[[{content:{text:'项目'}},{content:{text:'金额'}}],[{content:{text:'交通'}},{content:{text:'120'}}]]},
 {elementId:'chart',elementType:'chart',bounds:[20,220,300,200],type:'bar',x:'类别',y:['金额'],data:[{'类别':'交通','金额':40},{'类别':'住宿','金额':60}],dataLabels:{show:true}},
 {elementId:'missing-chart',elementType:'chart',bounds:[340,220,200,200]},
 {elementId:'known-icon',elementType:'icon',bounds:[600,100,50,50],iconName:'globe',fill:{type:'solid',color:'$accent'}},
 {elementId:'unknown-icon',elementType:'icon',bounds:[660,100,50,50],iconName:'future:made-up-icon'},
 {elementId:'prototype-icon',elementType:'icon',bounds:[720,100,50,50],iconName:'toString'},
 {elementId:'flight-icon',elementType:'icon',bounds:[780,100,50,50],iconName:'plane'},
 {elementId:'train-icon',elementType:'icon',bounds:[840,100,50,50],iconName:'fas:train'},
 {elementId:'brand-icon',elementType:'icon',bounds:[900,100,50,50],iconName:'google'},
 {elementId:'car-icon',elementType:'icon',bounds:[0,180,50,50],iconName:'fas:car'},
 {elementId:'car-alias',elementType:'icon',bounds:[60,180,50,50],iconName:'fas:automobile'},
 {elementId:'unsafe-icon',elementType:'icon',bounds:[120,180,50,50],iconName:'<script>evil</script>'},
 {elementId:'cropped-image',elementType:'image',bounds:[200,300,100,60],src:imagePage.image,crop:{left:.25,right:.25,top:.25,bottom:.25}},
 {elementId:'ellipse-image',elementType:'image',bounds:[310,300,80,80],src:imagePage.image,shapeName:'ellipse',fit:{mode:'contain'},crop:{left:.25,right:.25}},
 {elementId:'invalid-crop',elementType:'image',bounds:[400,300,80,80],src:imagePage.image,crop:{left:'not-a-number'}},
 {elementId:'styled-table',elementType:'table',bounds:[500,300,300,100],columnWidths:[.3,.3,.4],border:{width:1,color:'#111'},style:{headerFill:'#ccc',bodyFill:['#eee'],headerBorder:{width:2,color:'#222'},bodyBorder:{width:1,color:'#aaa'},bodyBorderV:{width:3,color:'#bbb'},borderRight:{width:4,color:'#f00'}},rows:[[{content:{text:'A'},rowSpan:2},{content:{text:'B'},colSpan:2}],[{content:{text:'C'},borders:{top:{width:5,style:'dash',color:'#abc'}}},{content:{text:'D'}}]]},
 {elementId:'round-shape',elementType:'shape',bounds:[0,0,200,100],shapeName:'roundRect',adjustments:[25000],fill:{type:'solid',color:'$accent'}},
 {elementId:'triangle-shape',elementType:'shape',bounds:[0,0,100,80],shapeName:'triangle',adjustments:[75000],fill:{type:'gradient',angle:0,stops:[{position:0,color:'#fff'},{position:1,color:'$accent'}]}},
 {elementId:'line-shape',elementType:'shape',bounds:[0,0,100,0],shapeName:'line',arrow:[null,'arrow']},
 {elementId:'unknown-shape',elementType:'shape',bounds:[0,0,100,80],shapeName:'unsupported-shape'}
]}}
structuredSlide.page.elements.push({elementId:'rich-styled',elementType:'text',bounds:[0,400,500,70],content:{style:'$body',direction:'rtl',language:'ar',text:String.raw`<p dir="rtl" lang="ar"><span style="color:$accent; font-size:24px; background-image:url(https://invalid.example/x)" onclick="alert(1)">交通 &amp; 住宿 \(x^2\) a < b > c</span></p>`}})
assert.equal(validStructuredSlide(structuredSlide),true)
assert.equal(slidePageView({id:'structured',title:'结构化',structured:structuredSlide}).kind,'structured')
assert.equal(slideHasContent({id:'structured',title:'结构化',structured:structuredSlide}),true)
const structuredMarkup=structuredSlideHtml(structuredSlide)
assert.ok(structuredMarkup.includes('<strong>报销流程</strong>')&&structuredMarkup.includes('data-slide-element="shape"')&&structuredMarkup.includes('<table')&&structuredMarkup.includes('width:100px')&&structuredMarkup.includes('height:40%')&&structuredMarkup.includes('<svg')&&structuredMarkup.includes('交通')&&structuredMarkup.includes('图表数据不完整')&&structuredMarkup.includes('title="globe"')&&structuredMarkup.includes('>MUI</span>')&&structuredMarkup.includes('>T</span>')&&structuredMarkup.includes('title="plane"')&&structuredMarkup.includes('title="fas:train"')&&structuredMarkup.includes('title="google"'),'recorded text, shapes, table, chart and both icon families render; incomplete chart and unknown icon use their explicit fallbacks')
const iconMarkup=(id:string)=>structuredMarkup.split('data-slide-element=\"'+id+'\"')[1]?.split('data-slide-element=')[0]??''
for(const id of ['flight-icon','train-icon','brand-icon','car-icon','car-alias'])assert.ok(iconMarkup(id).includes('<svg')&&iconMarkup(id).includes('<path'),'available icon family renders paths for '+id)
assert.equal(iconMarkup('car-icon').match(/<path d=\"([^\"]+)/)?.[1],iconMarkup('car-alias').match(/<path d=\"([^\"]+)/)?.[1],'Font Awesome aliases resolve to the same recorded icon')
assert.ok(iconMarkup('cropped-image').includes('left:-50px;top:-30px;width:200px;height:120px'),'fractional crop is transformed into the recorded image bounds')
assert.ok(iconMarkup('ellipse-image').includes('<clipPath')&&iconMarkup('ellipse-image').includes('preserveAspectRatio=\"xMidYMid meet\"'),'an elliptical image uses its own clip and recorded fit')
assert.ok(iconMarkup('invalid-crop').includes('图片裁剪数据无效'),'invalid legacy crop stays readable without inventing an image view')
assert.ok(iconMarkup('rich-styled').includes('font-size:30px')&&iconMarkup('rich-styled').includes('text-align:right')&&iconMarkup('rich-styled').includes('dir="rtl"')&&iconMarkup('rich-styled').includes('lang="ar"')&&iconMarkup('rich-styled').includes('style="color:#2455aa;font-size:24px"')&&iconMarkup('rich-styled').includes('交通 &amp; 住宿')&&iconMarkup('rich-styled').includes('<math')&&iconMarkup('rich-styled').includes('a &lt; b &gt; c'),'structured text preserves bounded styles, direction, language, entities, literal angle brackets and inline math')
assert.ok(!iconMarkup('rich-styled').includes('onclick')&&!iconMarkup('rich-styled').includes('background-image')&&!iconMarkup('rich-styled').includes('https://invalid.example'),'untrusted inline attributes and external resources are not emitted')
const styledTable=iconMarkup('styled-table'),cell=(id:string)=>styledTable.match(new RegExp('<td data-cell-id="'+id+'"[^>]*>'))?.[0]??''
assert.ok(cell('0_0').includes('rowspan="2"')&&cell('0_1').includes('colspan="2"')&&!cell('1_0')&&cell('1_1').includes('border-top:5px dashed #abc')&&cell('1_1').includes('border-inline-end:3px solid #bbb')&&cell('1_2').includes('border-inline-end:4px solid #f00')&&cell('1_1').includes('background:#eee'),'merged cells retain logical coordinates and per-edge border and fill precedence')
assert.ok(iconMarkup('round-shape').includes('rx="25"')&&iconMarkup('triangle-shape').includes('M0 80 L75 0 L100 80 Z')&&iconMarkup('triangle-shape').includes('<linearGradient')&&iconMarkup('line-shape').includes('height:2px')&&iconMarkup('line-shape').includes('marker-end="url(#')&&iconMarkup('unknown-shape').includes('未支持的形状'),'recorded shape adjustments, gradients, line arrows and unknown geometry are handled explicitly')
const presetNames=['rect','ellipse','diamond','rtTriangle','parallelogram','hexagon','rightArrow','leftArrow','lineInv']
const presetSlide:StructuredSlide={...structuredSlide,page:{...structuredSlide.page,elements:presetNames.map((name,index)=>({elementId:'preset-'+index,elementType:'shape',bounds:[0,0,100,80],shapeName:name,fill:{type:'solid',color:'#123456'},border:{width:2,color:'#654321'}}))}}
const presetMarkup=structuredSlideHtml(presetSlide)
assert.ok(presetNames.every((name,index)=>{const body=presetMarkup.split('data-slide-element="preset-'+index+'"')[1]?.split('data-slide-element=')[0]??'';return body.includes('<svg')&&!body.includes('未支持的形状')&&body.includes('stroke="#654321"')}),'each supported preset renders its recorded geometry and border')
assert.ok(!structuredMarkup.includes('<script>')&&!structuredMarkup.includes('https://invalid.example')&&!structuredMarkup.includes('<img src='),'rich content cannot add active elements or remote sources')
const chartData=[{'类别':'交通','金额':40,'预算':70},{'类别':'住宿','金额':60,'预算':90}]
for(const type of ['bar','line','area','scatter','pie']){
 const chart=structuredChartSvg({elementId:type,elementType:'chart',bounds:[0,0,400,240],type,x:'类别',y:['金额','预算'],data:chartData,legend:{show:true},dataLabels:{show:true},seriesStyle:{'金额':{labelExpression:'金额 {value*2:.0f}'}}},(_value,fallback)=>fallback??'#000')
 assert.ok('svg' in chart&&chart.svg.includes('<svg')&&chart.svg.includes('金额'),'a recorded '+type+' chart produces a local SVG with its labels')
 if(type==='bar'||type==='line'||type==='area'||type==='pie')assert.ok('svg' in chart&&chart.svg.includes('80')&&chart.svg.includes('120'),'recorded label expressions are evaluated for '+type)
}
const unsafeChart=structuredChartSvg({elementId:'unsafe',elementType:'chart',bounds:[0,0,400,240],type:'bar',x:'label',y:['value'],data:[{label:'</text><script>blocked()</script>',value:7}],dataLabels:{show:true}},(_value,fallback)=>fallback??'#000')
assert.ok('svg' in unsafeChart&&!unsafeChart.svg.includes('<script>'),'chart labels cannot inject executable SVG elements')
assert.ok('error' in structuredChartSvg({elementId:'bad',elementType:'chart',bounds:[0,0,400,240]},()=>''),'missing chart inputs are not reported as a rendered chart')
assert.equal(validStructuredSlide({...structuredSlide,page:{...structuredSlide.page,elements:[structuredSlide.page.elements[0],structuredSlide.page.elements[0]]}}),false,'structured element identities are unique')
assert.equal(validStructuredSlide({...structuredSlide,page:{...structuredSlide.page,elements:[{elementId:'remote',elementType:'image',bounds:[0,0,1,1],src:'https://invalid.example/x'}]}}),false,'structured pages cannot load remote images')
assert.equal(validStructuredSlide({...structuredSlide,page:{...structuredSlide.page,elements:[{elementId:'bad-icon',elementType:'icon',bounds:[0,0,1,1],iconName:{name:'globe'}}]}}),false,'icon names are bounded strings rather than arbitrary objects')
assert.equal(validStructuredSlide({...structuredSlide,size:[0,540]}),false,'page size must remain positive')
assert.equal(validSlidesOutput({...slideOutput,pages:[{id:'structured',title:'结构化',structured:structuredSlide}],currentId:'structured'}),true,'a structured page survives the recorded slide contract')
const imageAndStructured:SlidesOutput={kind:'slides',mode:'edit',title:'本地编辑',currentId:'both',pages:[{id:'both',title:'结构化与原始缩略图',image:imagePage.image,structured:structuredClone(structuredSlide)}]}
assert.equal(slidePageView(imageAndStructured.pages[0],undefined,undefined,'thumb').kind,'image','recorded thumbnails remain the initial preview')
applySlideEdit(imageAndStructured,{kind:'bounds',pageId:'both',elementId:'title',before:[20,20,500,60],after:[25,20,500,60]})
assert.equal(imageAndStructured.pages[0].image,imagePage.image,'editing keeps the recorded original image')
assert.equal(slidePageView(imageAndStructured.pages[0],undefined,undefined,'thumb').kind,'structured','an edited page must not show its stale recorded thumbnail')
assert.equal(validSlidesOutput(imageAndStructured),true,'edited page metadata remains valid after persistence')
assert.equal(validSlidesOutput({...imageAndStructured,pages:[{...imageAndStructured.pages[0],localEdited:false as never}]}),false,'local edit metadata has a single explicit meaning')
assert.equal(validSlidesOutput({...imageAndStructured,pages:[{id:'both',title:'无结构化内容',localEdited:true}]}),false,'edit metadata requires editable structured content')
const editableSlides:SlidesOutput={kind:'slides',mode:'edit',title:'本地编辑',currentId:'structured',pages:[{id:'structured',title:'结构化',structured:structuredClone(structuredSlide)}]}
applySlideEdit(editableSlides,{kind:'bounds',pageId:'structured',elementId:'title',before:[20,20,500,60],after:[30,35,480,70]})
assert.deepEqual(editableSlides.pages[0].structured!.page.elements[0].bounds,[30,35,480,70])
assert.throws(()=>applySlideEdit(editableSlides,{kind:'bounds',pageId:'structured',elementId:'title',before:[20,20,500,60],after:[0,0,1,1]}),'a stale drag cannot overwrite a newer element')
const oldTitle=(editableSlides.pages[0].structured!.page.elements[0].content as {text:string}).text
applySlideEdit(editableSlides,{kind:'text',pageId:'structured',elementId:'title',before:oldTitle,after:'模拟标题'})
const beforeStyle=structuredClone(editableSlides.pages[0].structured!.page.elements[0].content as Record<string,unknown>),afterStyle={...beforeStyle,fontSize:32,bold:true,align:['center','middle']}
applySlideEdit(editableSlides,{kind:'text-style',pageId:'structured',elementId:'title',before:beforeStyle,after:afterStyle})
assert.equal((editableSlides.pages[0].structured!.page.elements[0].content as {text:string}).text,'模拟标题','formatting cannot change the text')
assert.throws(()=>applySlideEdit(editableSlides,{kind:'text-style',pageId:'structured',elementId:'title',before:beforeStyle,after:afterStyle}),'stale formatting cannot overwrite a newer edit')
assert.throws(()=>applySlideEdit(editableSlides,{kind:'text-style',pageId:'structured',elementId:'title',before:afterStyle,after:{...afterStyle,text:'偷偷替换'}}),'style operations cannot edit text or unrelated fields')
applySlideEdit(editableSlides,{kind:'text-style',pageId:'structured',elementId:'title',before:afterStyle,after:beforeStyle})
assert.deepEqual(editableSlides.pages[0].structured!.page.elements[0].content,beforeStyle,'formatting can be undone without losing original fields')
applySlideEdit(editableSlides,{kind:'cell',pageId:'structured',elementId:'table',row:1,column:1,before:'120',after:'150'})
assert.equal(((editableSlides.pages[0].structured!.page.elements[2].rows as {content:{text:string}}[][])[1][1].content.text),'150')
const ordering=editableSlides.pages[0].structured!.page.elements.map(item=>item.elementId)
applySlideEdit(editableSlides,{kind:'reorder',pageId:'structured',elementId:'title',before:ordering,direction:'front'})
assert.equal(editableSlides.pages[0].structured!.page.elements.at(-1)?.elementId,'title')
const shape=structuredClone(editableSlides.pages[0].structured!.page.elements.find(item=>item.elementId==='shape')!)
const paintedShape={...shape,fill:{type:'solid',color:'#ff0000'},border:{style:'dash',width:3,color:'#000000'}}
applySlideEdit(editableSlides,{kind:'paint',pageId:'structured',elementId:'shape',before:shape,after:paintedShape})
assert.throws(()=>applySlideEdit(editableSlides,{kind:'paint',pageId:'structured',elementId:'shape',before:shape,after:paintedShape}),'stale paint operations cannot overwrite newer styling')
assert.throws(()=>applySlideEdit(editableSlides,{kind:'paint',pageId:'structured',elementId:'shape',before:paintedShape,after:{...paintedShape,bounds:[0,0,1,1]}}),'paint operations cannot change the element geometry')
applySlideEdit(editableSlides,{kind:'paint',pageId:'structured',elementId:'shape',before:paintedShape,after:shape})
assert.deepEqual(editableSlides.pages[0].structured!.page.elements.find(item=>item.elementId==='shape'),shape,'undo restores the original shape including any previous fill')
const chart:StructuredSlideElement={elementId:'editable-chart',elementType:'chart',bounds:[20,20,300,200],type:'bar',x:'kind',y:['value'],data:[{kind:'交通',value:40}],dataLabels:{show:false}}
const chartSlides:SlidesOutput={kind:'slides',mode:'edit',title:'图表',pages:[{id:'chart-page',title:'图表',structured:{...structuredClone(structuredSlide),page:{pageType:'content',elements:[chart]}}}]}
const chartLabels:StructuredSlideElement={...chart,dataLabels:{show:true}}
applySlideEdit(chartSlides,{kind:'chart',pageId:'chart-page',elementId:'editable-chart',before:chart,after:chartLabels})
assert.throws(()=>applySlideEdit(chartSlides,{kind:'chart',pageId:'chart-page',elementId:'editable-chart',before:chart,after:chartLabels}),'stale chart options cannot overwrite a newer change')
assert.throws(()=>applySlideEdit(chartSlides,{kind:'chart',pageId:'chart-page',elementId:'editable-chart',before:chartLabels,after:{...chartLabels,bounds:[0,0,1,1]}}),'chart edits cannot change geometry')
assert.throws(()=>applySlideEdit(chartSlides,{kind:'chart',pageId:'chart-page',elementId:'editable-chart',before:chartLabels,after:{...chartLabels,data:[{kind:'交通',value:{nested:true}}]}}),'chart data stays bounded to recorded scalar cells')
const editedChart:StructuredSlideElement={...chartLabels,data:[{kind:'交通',value:75},{kind:'住宿',value:60}],y:['value','series-1'],names:['金额','系列 2']}
applySlideEdit(chartSlides,{kind:'chart',pageId:'chart-page',elementId:'editable-chart',before:chartLabels,after:editedChart})
assert.deepEqual(chartSlides.pages[0].structured!.page.elements[0],editedChart,'chart data and names are committed together')
applySlideEdit(chartSlides,{kind:'chart',pageId:'chart-page',elementId:'editable-chart',before:editedChart,after:chartLabels})
assert.deepEqual(chartSlides.pages[0].structured!.page.elements[0],chartLabels,'chart data changes can be undone')
const imageElement:StructuredSlideElement={elementId:'picture',elementType:'image',bounds:[20,40,100,80],src:imagePage.image}
const imageSlides:SlidesOutput={kind:'slides',mode:'edit',title:'图片',pages:[{id:'image-page',title:'图片',structured:{...structuredClone(structuredSlide),page:{pageType:'content',elements:[imageElement]}}}]}
const imageRect=slideCropImageRect(imageElement.bounds,{left:0,top:0,right:0,bottom:0}),newFrame=resizeSlideCropFrame(imageElement.bounds,imageRect,'e',-10,0),newCrop=slideCropFromRects(newFrame,imageRect)
assert.deepEqual(newFrame,[20,40,90,80]);assert.ok(Math.abs(newCrop.right-.1)<1e-9,'crop frame changes preserve the original image rectangle')
assert.ok(resizeSlideCropImage(newFrame,imageRect,'e',20,0).width>imageRect.width,'the image may resize independently of its frame')
const croppedImage:StructuredSlideElement={...imageElement,bounds:newFrame,crop:newCrop}
applySlideEdit(imageSlides,{kind:'image',operation:'crop',pageId:'image-page',elementId:'picture',before:imageElement,after:croppedImage})
assert.throws(()=>applySlideEdit(imageSlides,{kind:'image',operation:'crop',pageId:'image-page',elementId:'picture',before:imageElement,after:croppedImage}),'stale crop cannot overwrite the current image')
assert.throws(()=>applySlideEdit(imageSlides,{kind:'image',operation:'crop',pageId:'image-page',elementId:'picture',before:croppedImage,after:{...croppedImage,src:'https://invalid.example/image.png'}}),'crop cannot change the recorded image source')
assert.throws(()=>applySlideEdit(imageSlides,{kind:'image',operation:'replace',pageId:'image-page',elementId:'picture',before:croppedImage,after:{...croppedImage,src:'https://invalid.example/image.png'}}),'replacement cannot fetch a remote image')
applySlideEdit(imageSlides,{kind:'image',operation:'crop',pageId:'image-page',elementId:'picture',before:croppedImage,after:imageElement})
assert.deepEqual(imageSlides.pages[0].structured!.page.elements[0],imageElement,'undo restores crop and frame together')
assert.equal(canCropSlideImage({...imageElement,rotation:45}),false,'rotated crop is not advertised until supported')
const tableElement=structuredClone(editableSlides.pages[0].structured!.page.elements.find(item=>item.elementId==='table')!)
const formattedTable:StructuredSlideElement={...tableElement,style:{fill:{type:'solid',color:'#ff0000'},fontSize:22},rows:(tableElement.rows as {content:{text:string}}[][]).map(row=>row.map(cell=>({...cell,content:{...cell.content,bold:true}})))}
const tableSlides:SlidesOutput={kind:'slides',mode:'edit',title:'表格',pages:[{id:'table-page',title:'表格',structured:{...structuredClone(structuredSlide),page:{pageType:'content',elements:[tableElement]}}}]}
applySlideEdit(tableSlides,{kind:'table-style',pageId:'table-page',elementId:'table',before:tableElement,after:formattedTable})
assert.throws(()=>applySlideEdit(tableSlides,{kind:'table-style',pageId:'table-page',elementId:'table',before:tableElement,after:formattedTable}),'stale table formatting cannot overwrite newer edits')
const tamperedTable=structuredClone(formattedTable);((tamperedTable.rows as {content:{text:string}}[][])[0][0]).content.text='篡改'
assert.throws(()=>applySlideEdit(tableSlides,{kind:'table-style',pageId:'table-page',elementId:'table',before:formattedTable,after:tamperedTable}),'formatting cannot change a cell value')
assert.throws(()=>applySlideEdit(tableSlides,{kind:'table-style',pageId:'table-page',elementId:'table',before:formattedTable,after:{...formattedTable,bounds:[0,0,1,1]}}),'table formatting cannot change geometry')
applySlideEdit(tableSlides,{kind:'table-style',pageId:'table-page',elementId:'table',before:formattedTable,after:tableElement})
assert.deepEqual(tableSlides.pages[0].structured!.page.elements[0],tableElement,'undo restores table formatting without changing contents')
const trackTable:StructuredSlideElement={elementId:'tracks',elementType:'table',bounds:[0,0,500,200],rows:[[{content:{text:'A'}},{content:{text:'B'}}],[{content:{text:'C'}},{content:{text:'D'}}]]}
const trackSlides:SlidesOutput={kind:'slides',mode:'edit',title:'表格',pages:[{id:'tracks-page',title:'尺寸',structured:{...structuredClone(structuredSlide),page:{pageType:'content',elements:[trackTable]}}}]}
assert.deepEqual(slideTableTracks(trackTable,'column'),[250,250]);assert.deepEqual(slideTableTracks(trackTable,'row'),[100,100])
assert.deepEqual(resizeSlideTableTracks([250,250],0,10),[260,240]);assert.deepEqual(resizeSlideTableTracks([20,20],0,100),[28,12]);assert.equal(resizeSlideTableTracks([10,10],0,1),undefined)
const columnChange={kind:'table-dimensions' as const,axis:'column' as const,pageId:'tracks-page',elementId:'tracks',bounds:[0,0,500,200] as [number,number,number,number],after:[.52,.48]}
applySlideEdit(trackSlides,columnChange);assert.deepEqual(trackSlides.pages[0].structured!.page.elements[0].columnWidths,[.52,.48])
assert.throws(()=>applySlideEdit(trackSlides,columnChange),'stale table geometry changes cannot be applied twice')
assert.throws(()=>applySlideEdit(trackSlides,{...columnChange,bounds:[0,0,400,200],before:[.52,.48],after:[.5,.5]}),'a divider cannot overwrite a resized table')
applySlideEdit(trackSlides,{...columnChange,before:[.52,.48],after:undefined});assert.equal(trackSlides.pages[0].structured!.page.elements[0].columnWidths,undefined,'undo restores inherited column widths')
applySlideEdit(trackSlides,{kind:'table-dimensions',axis:'row',pageId:'tracks-page',elementId:'tracks',bounds:[0,0,500,200],after:[110,90]});assert.deepEqual(trackSlides.pages[0].structured!.page.elements[0].rowHeights,[110,90])
applySlideEdit(trackSlides,{kind:'table-dimensions',axis:'row',pageId:'tracks-page',elementId:'tracks',bounds:[0,0,500,200],before:[110,90],after:[.5]});assert.deepEqual(slideTableTracks(trackSlides.pages[0].structured!.page.elements[0],'row'),[100,100],'short legacy row heights reuse their recorded fallback')
applySlideEdit(trackSlides,{kind:'table-dimensions',axis:'row',pageId:'tracks-page',elementId:'tracks',bounds:[0,0,500,200],before:[.5],after:[110,90]});applySlideEdit(trackSlides,{kind:'table-dimensions',axis:'row',pageId:'tracks-page',elementId:'tracks',bounds:[0,0,500,200],before:[110,90],after:[.5]});assert.deepEqual(trackSlides.pages[0].structured!.page.elements[0].rowHeights,[.5],'undo preserves the original short row-height array')
assert.equal(slideTableTracks({...trackTable,rows:[[{content:{text:'A'},colSpan:2}],[{content:{text:'B'}}]]},'column'),undefined,'ambiguous merged cells require recorded column widths')
const mergedTable:StructuredSlideElement={elementId:'merged',elementType:'table',bounds:[0,0,300,200],columnWidths:[.3,.3,.4],rowHeights:[.5,.5],rows:[[{content:{text:'A'},rowSpan:2},{content:{text:'B'},colSpan:2}],[{content:{text:'C'}},{content:{text:'D'}}]]}
assert.deepEqual(slideTableCellBoxes(mergedTable).map(item=>[item.row,item.index,item.column,item.bounds]),[[0,0,0,[0,0,90,200]],[0,1,1,[90,0,210,100]],[1,0,1,[90,100,90,100]],[1,1,2,[180,100,120,100]]],'cell hit areas share the renderer layout for merged rows and columns')
const firstCell=((trackSlides.pages[0].structured!.page.elements[0].rows as Record<string,unknown>[][])[0][0]),styledCell={...firstCell,fill:{type:'solid',color:'#ff0000'},content:{...(firstCell.content as Record<string,unknown>),bold:true}}
applySlideEdit(trackSlides,{kind:'cell-style',pageId:'tracks-page',elementId:'tracks',row:0,column:0,before:firstCell,after:styledCell})
assert.throws(()=>applySlideEdit(trackSlides,{kind:'cell-style',pageId:'tracks-page',elementId:'tracks',row:0,column:0,before:firstCell,after:styledCell}),'stale cell formatting cannot overwrite a newer change')
assert.throws(()=>applySlideEdit(trackSlides,{kind:'cell-style',pageId:'tracks-page',elementId:'tracks',row:0,column:0,before:styledCell,after:{...styledCell,content:{text:'篡改'}}}),'cell formatting cannot alter text')
assert.equal(((trackSlides.pages[0].structured!.page.elements[0].rows as {content:{text:string}}[][])[0][1]).content.text,'B','formatting one cell leaves other cells untouched')
applySlideEdit(trackSlides,{kind:'cell-style',pageId:'tracks-page',elementId:'tracks',row:0,column:0,before:styledCell,after:firstCell})
assert.deepEqual((trackSlides.pages[0].structured!.page.elements[0].rows as Record<string,unknown>[][])[0][0],firstCell,'undo restores the exact recorded cell')
applySlideEdit(editableSlides,{kind:'delete',pageId:'structured',elementId:'shape',before:shape});assert.ok(!editableSlides.pages[0].structured!.page.elements.some(item=>item.elementId==='shape'))
const afterDelete=editableSlides.pages[0].structured!.page.elements.map(item=>item.elementId)
assert.throws(()=>applySlideEdit(editableSlides,{kind:'insert',pageId:'structured',elementId:'shape',before:ordering,index:1,element:shape}),'an outdated order cannot be used to restore or paste an element')
assert.deepEqual(editableSlides.pages[0].structured!.page.elements.map(item=>item.elementId),afterDelete,'a rejected insert leaves the page unchanged')
applySlideEdit(editableSlides,{kind:'insert',pageId:'structured',elementId:'shape',before:afterDelete,index:1,element:shape})
assert.throws(()=>applySlideEdit(editableSlides,{kind:'insert',pageId:'structured',elementId:'shape',before:editableSlides.pages[0].structured!.page.elements.map(item=>item.elementId),index:0,element:shape}),'a pasted element cannot reuse an existing identity')
assert.throws(()=>applySlideEdit({...editableSlides,mode:'outline'},{kind:'delete',pageId:'structured',elementId:'title',before:editableSlides.pages[0].structured!.page.elements.at(-1)!}),'outline and historical previews cannot mutate structured slides')
const structuredSaved=structuredClone(emailSaved),structuredTask=structuredSaved.tasks.find((item:{id:string})=>item.id===approvalId)
structuredTask.contentStream={schema:1,items:[{id:'structured-tool',type:'tool',tool:'slides',title:'编辑幻灯片',status:'succeeded',output:{kind:'slides',mode:'edit',title:'本地文稿',pages:[{id:'structured',title:'结构化',structured:structuredClone(structuredSlide)}]}},{id:'structured-answer',type:'answer'}]}
const structuredValues=new Map([[STORAGE_KEY,JSON.stringify(structuredSaved)]]),structuredStore:StoragePort={getItem:key=>structuredValues.get(key)??null,setItem:(key,value)=>{structuredValues.set(key,value)}},structuredModel=new DemoModel(structuredStore,()=>now,false,false)
const slideMove={kind:'slide-edit' as const,childId:'structured-tool',command:{kind:'bounds' as const,pageId:'structured',elementId:'title',before:[20,20,500,60] as [number,number,number,number],after:[40,40,500,60] as [number,number,number,number]}}
await structuredModel.updateWorkCard(approvalId,structuredTask.attempt,'structured-tool',slideMove)
await assert.rejects(()=>structuredModel.updateWorkCard(approvalId,structuredTask.attempt,'structured-tool',slideMove),'stale geometry cannot be applied twice')
await assert.rejects(()=>structuredModel.updateWorkCard(approvalId,structuredTask.attempt+1,'structured-tool',slideMove),'another attempt is read-only')
const restoredSlide=new DemoModel(structuredStore,()=>now,false,false),restoredOutput=restoredSlide.getSnapshot().tasks.find(item=>item.id===approvalId)?.contentStream?.items[0]
assert.ok(restoredOutput?.type==='tool'&&restoredOutput.output?.kind==='slides');if(restoredOutput?.type==='tool'&&restoredOutput.output?.kind==='slides')assert.deepEqual(restoredOutput.output.pages[0].structured?.page.elements[0].bounds,[40,40,500,60])
structuredModel.dispose();restoredSlide.dispose()
assert.equal(validSlidesOutput({...slideOutput,pages:[{...slideOutput.pages[0],previewState:'invented' as never}]}),false,'unknown preview states are rejected')
assert.equal(validSlidesOutput({...slideOutput,currentId:'missing'}),false,'a slide preview must target a recorded page')
assert.equal(validSlidesOutput({...slideOutput,pages:[slideOutput.pages[0],slideOutput.pages[0]]}),false,'slide identities cannot be duplicated')
const slideStream:ContentStream={schema:1,items:[{id:'slide-tool',type:'tool',tool:'slides',title:'编辑幻灯片',status:'running',output:slideOutput}]}
assert.throws(()=>updateContentEvent(slideStream,{id:'slide-tool',type:'tool',tool:'slides',title:'编辑幻灯片',status:'succeeded',output:{...slideOutput,pages:[slideOutput.pages[1],slideOutput.pages[0]]}}),'an update cannot silently reorder recorded slide identities')
const slideSaved=structuredClone(emailSaved),slideTask=slideSaved.tasks.find((item:{id:string})=>item.id===approvalId)
slideTask.contentStream={schema:1,items:[{id:'slide-tool',type:'tool',tool:'slides',title:'编辑幻灯片',status:'succeeded',output:slideOutput},{id:'slide-answer',type:'answer'}]}
const slideValues=new Map<string,string>(),slideStore:StoragePort={getItem:key=>slideValues.get(key)??null,setItem:(key,value)=>{slideValues.set(key,value)}}
slideStore.setItem(STORAGE_KEY,JSON.stringify(slideSaved))
const slideModel=new DemoModel(slideStore,()=>now,false,false),slideSnapshot=slideModel.getSnapshot(),slideCurrent=slideSnapshot.tasks.find(item=>item.id===approvalId)!
assert.equal(toolDetail(slideSnapshot,approvalId,{taskId:approvalId,attempt:slideCurrent.attempt,itemId:'slide-tool'})?.item.output?.kind,'slides','slide preview resolves within the current task and attempt')
const oldSlide={...archiveAttempt(slideCurrent),status:'failed' as const};assert.match(attemptViews({...slideCurrent,attempt:slideCurrent.attempt+1,attemptHistory:[oldSlide]})[0].trace[0].output,/第一页/)
slideModel.dispose()
const creditSaved=structuredClone(emailSaved),creditTask=creditSaved.tasks.find((item:{id:string})=>item.id===approvalId)
creditTask.status='succeeded';creditTask.creditNotice='campaign';creditTask.answer.text='模拟答复';creditTask.answer.deliveryKind='result';creditTask.contentStream={schema:1,items:[{id:'credit-chat',type:'chat',text:'本地过程',creditNotice:'waived'},{id:'credit-answer',type:'answer',creditNotice:'campaign'}]}
const creditValues=new Map<string,string>(),creditStore:StoragePort={getItem:key=>creditValues.get(key)??null,setItem:(key,value)=>{creditValues.set(key,value)}}
creditStore.setItem(STORAGE_KEY,JSON.stringify(creditSaved))
const creditModel=new DemoModel(creditStore,()=>now,false,false),creditView=presentConversation(creditModel.getSnapshot(),approvalId).turns.find(turn=>turn.task.id===approvalId)!
assert.equal(creditView.task.creditNotice,'campaign')
assert.ok(creditView.workTrace.some(group=>group.items.some(item=>item.type==='chat'&&item.id==='credit-chat'&&item.creditNotice==='waived')),'a notice follows its recorded process event')
assert.equal(creditView.contents.find(item=>item.kind==='text')?.creditNotice,'campaign','the answer carries only its own recorded notice')
const creditAttempt=attemptViews({...creditView.task,attempt:2,attemptHistory:[archiveAttempt(creditView.task)]})[0]
assert.equal(creditAttempt.answerCreditNotice,'campaign');assert.equal(creditAttempt.trace[0].creditNotice,'waived','archived attempts keep their own event notices')
const errorTask=structuredClone(creditView.task),errorAnswer=errorTask.contentStream?.items.find(item=>item.type==='answer')
if(!errorAnswer||errorAnswer.type!=='answer')throw new Error('missing test answer')
errorTask.answer.text=' [internal] internal server error. ';delete errorTask.answer.contents;errorAnswer.errorType='common_error'
assert.equal(presentChatTurn(creditModel.getSnapshot(),errorTask).response,'请稍后重试。')
assert.equal(messageSource(errorTask,'assistant'),'请稍后重试。','search and copy use the displayed source error')
errorTask.answer.text='internal server error: upstream unavailable'
assert.equal(presentChatTurn(creditModel.getSnapshot(),errorTask).response,errorTask.answer.text,'specific errors are not hidden')
errorTask.answer.text='internal server error';errorTask.answer.contents={schema:1,blocks:[{id:'structured-error',type:'text',value:'已记录的结构化答复'}]}
assert.equal(presentChatTurn(creditModel.getSnapshot(),errorTask).response,'已记录的结构化答复','a common-error fallback does not replace recorded structured content')
errorAnswer.errorType='other_provider_error';delete errorTask.answer.contents
assert.equal(presentChatTurn(creditModel.getSnapshot(),errorTask).response,'internal server error','unrecognized error types preserve their original text')
errorAnswer.errorType='quota_limit';errorTask.answer.contents={schema:1,blocks:[{id:'old-text',type:'text',value:'不应显示的旧正文'}]}
const quotaView=presentChatTurn(creditModel.getSnapshot(),errorTask)
assert.equal(quotaView.response,'积分已用完，请获取更多积分后继续使用。');assert.equal(quotaView.answerContents,undefined)
assert.equal(messageSource(errorTask,'assistant'),quotaView.response)
assert.equal(attemptViews({...errorTask,attempt:2,attemptHistory:[archiveAttempt(errorTask)]})[0].answer,quotaView.response,'the same rule applies to the original attempt')
assert.equal(errorTask.answer.contents.blocks[0].type==='text'&&errorTask.answer.contents.blocks[0].value,'不应显示的旧正文','projection does not rewrite recorded content')
creditModel.dispose()
const invalidCredit=structuredClone(creditSaved);invalidCredit.tasks.find((item:{id:string})=>item.id===approvalId).contentStream.items[0].creditNotice='unknown'
creditStore.setItem(STORAGE_KEY,JSON.stringify(invalidCredit));assert.throws(()=>new DemoModel(creditStore,()=>now,false,false),'unknown billing notice records are rejected')
const invalidError=structuredClone(creditSaved);invalidError.tasks.find((item:{id:string})=>item.id===approvalId).contentStream.items[1].errorType=123
creditStore.setItem(STORAGE_KEY,JSON.stringify(invalidError));assert.throws(()=>new DemoModel(creditStore,()=>now,false,false),'answer error metadata must be a bounded string')
const automationOutput:AutomationTriggerOutput={kind:'automation',placement:'reply',uid:'automation-one',title:'本地自动化',state:'ready',owner:true,snapshot:{title:'报销提醒',status:'paused',sources:['日历'],condition:'有新报销',conditionState:'ready',description:'整理通知',code:'when expense.created'}}
assert.ok(validAutomationTrigger(automationOutput));assert.equal(validAutomationTrigger({...automationOutput,snapshot:undefined}),false,'a ready trigger needs a recorded snapshot')
const automationStream:ContentStream={schema:1,items:[{id:'automation-card',type:'tool',tool:'automation',title:'自动化',status:'succeeded',output:automationOutput}]}
assert.throws(()=>updateContentEvent(automationStream,{id:'automation-card',type:'tool',tool:'automation',title:'自动化',status:'succeeded',output:{...automationOutput,uid:'other'}}),'automation identities cannot change on update')
const automationSaved=structuredClone(emailSaved),automationTask=automationSaved.tasks.find((item:{id:string})=>item.id===approvalId)
automationTask.status='succeeded';automationTask.answer.text='模拟结果';automationTask.answer.deliveryKind='result';automationTask.contentStream={schema:1,items:[{id:'automation-before',type:'chat',text:'之前'},automationStream.items[0],{id:'automation-after',type:'chat',text:'之后'},{id:'automation-tool',type:'tool',tool:'automation',title:'自动化过程',status:'succeeded',output:{...automationOutput,placement:'tool',uid:'automation-two'}},{id:'automation-answer',type:'answer'}]}
const automationValues=new Map<string,string>(),automationStore:StoragePort={getItem:key=>automationValues.get(key)??null,setItem:(key,value)=>{automationValues.set(key,value)}}
automationStore.setItem(STORAGE_KEY,JSON.stringify(automationSaved))
const automationModel=new DemoModel(automationStore,()=>now,false,false),automationView=presentConversation(automationModel.getSnapshot(),approvalId).turns.find(turn=>turn.task.id===approvalId)!
assert.deepEqual(automationView.contents.filter(item=>item.kind==='activity'||item.kind==='automation-trigger').map(item=>item.kind),['activity','automation-trigger','activity'],'a reply card keeps its recorded order')
assert.equal(toolDetail(automationModel.getSnapshot(),approvalId,{taskId:approvalId,attempt:automationView.task.attempt,itemId:'automation-card'})?.item.output?.kind,'automation','the same recorded event opens in the workspace')
automationModel.dispose()
const restrictedAutomation=structuredClone(automationSaved);restrictedAutomation.tasks.find((item:{id:string})=>item.id===approvalId).contentStream.items[1].output.owner=false
automationStore.setItem(STORAGE_KEY,JSON.stringify(restrictedAutomation));const restrictedAutomationModel=new DemoModel(automationStore,()=>now,false,false)
assert.equal(toolDetail(restrictedAutomationModel.getSnapshot(),approvalId,{taskId:approvalId,attempt:automationView.task.attempt,itemId:'automation-card'}),undefined,'non-owners cannot bypass the details restriction through workspace navigation')
restrictedAutomationModel.dispose()
const forkSaved=structuredClone(emailSaved),forkTask=forkSaved.tasks.find((item:{id:string})=>item.id===approvalId),forkSource={...structuredClone(forkTask),id:'fork-source',title:'本地来源会话',prompt:'来源',parentTaskId:undefined,conversationId:undefined,branch:undefined,contentStream:{schema:1,items:[]}}
forkSaved.tasks.push(forkSource)
forkTask.contentStream={schema:1,items:[{id:'fork-visible',type:'session-forked',sourceSessionId:'fork-source'},{id:'fork-chat',type:'chat',text:'后续内容'},{id:'fork-answer',type:'answer'},{id:'fork-hidden',type:'session-forked',sourceSessionId:'missing-source'}]}
const forkValues=new Map<string,string>(),forkStore:StoragePort={getItem:key=>forkValues.get(key)??null,setItem:(key,value)=>{forkValues.set(key,value)}}
forkStore.setItem(STORAGE_KEY,JSON.stringify(forkSaved))
const forkModel=new DemoModel(forkStore,()=>now,false,false),forkView=presentConversation(forkModel.getSnapshot(),approvalId).turns.at(-1)!.contents
assert.equal(forkView.filter(item=>item.kind==='session-forked').length,1,'a terminal fork without subsequent chat stays hidden')
assert.equal(forkView.find(item=>item.kind==='session-forked')?.sourceTaskId,'fork-source','a fork resolves only a recorded local source')
const forkCurrent=forkModel.getSnapshot().tasks.find(item=>item.id===approvalId)!,branch={schema:1 as const,conversationId:'fork-source',taskId:'fork-source',title:'来源',turns:[{taskId:'fork-source',attempt:1}]}
assert.equal(showBranchOrigin({...forkCurrent,branch}),false,'a matching recorded fork owns the divider')
assert.equal(showBranchOrigin({...forkCurrent,branch:{...branch,conversationId:'different',taskId:'different'}}),true,'a different recorded source cannot hide the legacy branch context')
const forkStream:ContentStream={schema:1,items:[{id:'fork-event',type:'session-forked',sourceSessionId:'fork-source'}]}
assert.throws(()=>updateContentEvent(forkStream,{id:'fork-event',type:'session-forked',sourceSessionId:'another-source'}),'a fork source cannot change under the same event identity')
forkModel.dispose()
const markdownTool={id:'markdown-write',type:'tool' as const,tool:'file' as const,title:'写入报告',status:'running' as const,output:{kind:'file' as const,operation:'write' as const,presentation:'markdown-write' as const,path:'/demo/report.md',content:'# 标题\r\n正文\r\n'}}
assert.deepEqual(markdownWriteView(markdownTool,'running'),{name:'report.md',lines:2,status:'markdownWriting',path:'/demo/report.md'})
assert.equal(markdownWriteView(markdownTool,'stopped')?.status,'markdownWriteStopped','a stopped process cannot look like a continuing write')
assert.equal(markdownWriteView({...markdownTool,output:{...markdownTool.output,presentation:undefined}},'running'),undefined,'a filename alone does not invent a special Markdown event')
const markdownStream:ContentStream={schema:1,items:[markdownTool]}
assert.throws(()=>updateContentEvent(markdownStream,{...markdownTool,output:{...markdownTool.output,path:'/other.md'}}),'a Markdown write keeps its recorded file identity')
const planOutput:PlanOutput={kind:'plan',title:'本地执行计划',path:'/demo/plan.md',content:'# 原计划\n\n完成模拟步骤',status:'pending'}
assert.equal(validPlanOutput(planOutput),true)
assert.throws(()=>applyPlanCommand(planOutput,{kind:'edit',content:'x'.repeat(32001)}),'oversized edits are rejected atomically')
assert.match(planOutput.content,/原计划/)
const planSaved=structuredClone(emailSaved),planTask=planSaved.tasks.find((item:{id:string})=>item.id===approvalId)
planTask.contentStream={schema:1,items:[{id:'plan-tool',type:'tool',tool:'plan',title:'提交计划',status:'succeeded',output:planOutput},{id:'plan-answer',type:'answer'}]}
const planValues=new Map<string,string>(),planStore:StoragePort={getItem:key=>planValues.get(key)??null,setItem:(key,value)=>{planValues.set(key,value)}}
planStore.setItem(STORAGE_KEY,JSON.stringify(planSaved))
const planModel=new DemoModel(planStore,()=>now,false,false),planAttempt=planModel.getSnapshot().tasks.find(item=>item.id===approvalId)!.attempt
await assert.rejects(planModel.updateWorkCard(approvalId,planAttempt,'plan-tool',{kind:'plan',childId:'wrong',command:{kind:'decide',decision:'accept'}}),'a plan command must identify its own event')
await assert.rejects(planModel.updateWorkCard(approvalId,planAttempt+1,'plan-tool',{kind:'plan',childId:'plan-tool',command:{kind:'decide',decision:'accept'}}),'a plan command cannot alter a different attempt')
await planModel.updateWorkCard(approvalId,planAttempt,'plan-tool',{kind:'plan',childId:'plan-tool',command:{kind:'edit',content:'# 修改后的计划'}})
const planDetail=toolDetail(planModel.getSnapshot(),approvalId,{taskId:approvalId,attempt:planAttempt,itemId:'plan-tool'})
assert.equal(planDetail?.item.output?.kind==='plan'&&planDetail.item.output.content,'# 修改后的计划')
await planModel.updateWorkCard(approvalId,planAttempt,'plan-tool',{kind:'plan',childId:'plan-tool',command:{kind:'decide',decision:'accept'}})
await assert.rejects(planModel.updateWorkCard(approvalId,planAttempt,'plan-tool',{kind:'plan',childId:'plan-tool',command:{kind:'edit',content:'不应生效'}}),'an accepted plan is immutable')
planModel.dispose()
const failedPlan=structuredClone(planSaved);failedPlan.tasks.find((item:{id:string})=>item.id===approvalId).contentStream.items[0].status='failed'
const failedPlanValues=new Map<string,string>(),failedPlanStore:StoragePort={getItem:key=>failedPlanValues.get(key)??null,setItem:(key,value)=>{failedPlanValues.set(key,value)}}
failedPlanStore.setItem(STORAGE_KEY,JSON.stringify(failedPlan))
const failedPlanModel=new DemoModel(failedPlanStore,()=>now,false,false)
await assert.rejects(failedPlanModel.updateWorkCard(approvalId,planAttempt,'plan-tool',{kind:'plan',childId:'plan-tool',command:{kind:'decide',decision:'accept'}}),'a failed tool cannot accept a pending mock plan')
failedPlanModel.dispose()
const stoppedPlan=structuredClone(planSaved),stoppedPlanTask=stoppedPlan.tasks.find((item:{id:string})=>item.id===approvalId)
stoppedPlanTask.status='succeeded';stoppedPlanTask.contentStream.items[0].status='running'
const stoppedPlanValues=new Map<string,string>(),stoppedPlanStore:StoragePort={getItem:key=>stoppedPlanValues.get(key)??null,setItem:(key,value)=>{stoppedPlanValues.set(key,value)}}
stoppedPlanStore.setItem(STORAGE_KEY,JSON.stringify(stoppedPlan))
const stoppedPlanModel=new DemoModel(stoppedPlanStore,()=>now,false,false)
await assert.rejects(stoppedPlanModel.updateWorkCard(approvalId,planAttempt,'plan-tool',{kind:'plan',childId:'plan-tool',command:{kind:'decide',decision:'accept'}}),'an unfinished tool cannot accept a plan after its task ended')
assert.equal(planToolState('running','stopped'),'stopped')
assert.equal(planToolState('running','failed'),'failed')
stoppedPlanModel.dispose()
const scheduleOutput:ScheduleOutput={kind:'schedule',placement:'reply',uid:'schedule-one',name:'每日摘要',detail:'整理本地样例',snapshot:{owner:true,status:'active',repeat:'每天',nextRun:'2026-10-31 09:00',timezone:'Asia/Shanghai',autoApprove:false}}
assert.ok(validScheduleOutput(scheduleOutput))
const nonOwner=structuredClone(scheduleOutput);nonOwner.snapshot!.owner=false
assert.throws(()=>applyScheduleCommand(nonOwner,{kind:'pause'}),'a non-owner cannot alter a schedule')
assert.throws(()=>applyScheduleCommand(nonOwner,{kind:'test-run'}),'a non-owner cannot request even a simulated test')
const missing=structuredClone(scheduleOutput);delete missing.snapshot
assert.throws(()=>applyScheduleCommand(missing,{kind:'delete'}),'an absent snapshot cannot invent an actionable schedule')
const scheduleSaved=structuredClone(planSaved),scheduleTask=scheduleSaved.tasks.find((item:{id:string})=>item.id===approvalId)
scheduleTask.status='succeeded';scheduleTask.contentStream={schema:1,items:[{id:'before-schedule',type:'chat',text:'先整理内容'},{id:'schedule-reply',type:'tool',tool:'schedule',title:'安排任务',status:'succeeded',output:scheduleOutput},{id:'after-schedule',type:'chat',text:'后续说明'},{id:'schedule-tool',type:'tool',tool:'schedule',title:'安排任务',status:'succeeded',output:{...scheduleOutput,uid:'schedule-two',placement:'tool'}},{id:'schedule-answer',type:'answer'}]}
const scheduleValues=new Map<string,string>(),scheduleStore:StoragePort={getItem:key=>scheduleValues.get(key)??null,setItem:(key,value)=>{scheduleValues.set(key,value)}}
scheduleStore.setItem(STORAGE_KEY,JSON.stringify(scheduleSaved))
const scheduleModel=new DemoModel(scheduleStore,()=>now,false,false),scheduleAttempt=scheduleModel.getSnapshot().tasks.find(item=>item.id===approvalId)!.attempt
const scheduleContents=presentConversation(scheduleModel.getSnapshot(),approvalId).turns.find(turn=>turn.task.id===approvalId)!.contents
assert.deepEqual(scheduleContents.filter(item=>item.kind==='activity'||item.kind==='scheduled-task').map(item=>item.kind),['activity','scheduled-task','activity'],'a reply schedule stays between its recorded neighboring process segments')
assert.equal(toolDetail(scheduleModel.getSnapshot(),approvalId,{taskId:approvalId,attempt:scheduleAttempt,itemId:'schedule-reply'})?.item.output?.kind,'schedule','a reply schedule resolves in the workspace')
assert.equal(toolDetail(scheduleModel.getSnapshot(),approvalId,{taskId:approvalId,attempt:scheduleAttempt,itemId:'schedule-tool'})?.item.output?.kind,'schedule','a process schedule resolves in the workspace')
await assert.rejects(scheduleModel.updateWorkCard(approvalId,scheduleAttempt,'schedule-reply',{kind:'schedule',childId:'schedule-tool',command:{kind:'pause'}}),'schedule identities cannot be crossed')
const scheduleCountBefore=scheduleModel.getSnapshot().tasks.length
await scheduleModel.updateWorkCard(approvalId,scheduleAttempt,'schedule-reply',{kind:'schedule',childId:'schedule-reply',command:{kind:'test-run'}})
const requestedSchedule=toolDetail(scheduleModel.getSnapshot(),approvalId,{taskId:approvalId,attempt:scheduleAttempt,itemId:'schedule-reply'})?.item.output
assert.ok(requestedSchedule?.kind==='schedule'&&requestedSchedule.snapshot?.testRunRequested,'a test request stays on its own recorded schedule')
assert.equal(scheduleModel.getSnapshot().tasks.length,scheduleCountBefore,'a simulated request does not run or create a task')
assert.throws(()=>applyScheduleCommand(scheduleOutput,{kind:'test-run',unexpected:true} as never),'unknown test request fields are rejected')
await scheduleModel.updateWorkCard(approvalId,scheduleAttempt,'schedule-reply',{kind:'schedule',childId:'schedule-reply',command:{kind:'auto-approve',enabled:true}})
await scheduleModel.updateWorkCard(approvalId,scheduleAttempt,'schedule-reply',{kind:'schedule',childId:'schedule-reply',command:{kind:'edit',name:'改名',detail:'本地详情',repeat:'每周',timezone:'UTC'}})
const editedSchedule=toolDetail(scheduleModel.getSnapshot(),approvalId,{taskId:approvalId,attempt:scheduleAttempt,itemId:'schedule-reply'})?.item.output
assert.ok(editedSchedule?.kind==='schedule'&&editedSchedule.snapshot?.autoApprove&&editedSchedule.snapshot.nextRun===undefined,'editing never fabricates a next run')
await scheduleModel.updateWorkCard(approvalId,scheduleAttempt,'schedule-reply',{kind:'schedule',childId:'schedule-reply',command:{kind:'pause'}})
await scheduleModel.updateWorkCard(approvalId,scheduleAttempt,'schedule-reply',{kind:'schedule',childId:'schedule-reply',command:{kind:'resume'}})
await scheduleModel.updateWorkCard(approvalId,scheduleAttempt,'schedule-reply',{kind:'schedule',childId:'schedule-reply',command:{kind:'delete'}})
await assert.rejects(scheduleModel.updateWorkCard(approvalId,scheduleAttempt,'schedule-reply',{kind:'schedule',childId:'schedule-reply',command:{kind:'pause'}}),'deleted schedules cannot be mutated')
scheduleModel.dispose()
const payment:PaymentRequestEvent={id:'payment-one',type:'payment-request',requestId:'order-one',status:'pending',merchant:'示例商家',details:{currency:'USD',amountMinor:1234,items:[{name:'示例商品',quantity:2}],paymentMethod:'本地模拟卡'}}
assert.ok(validPaymentRequest(payment));assert.equal(paymentAmount(payment.details!),new Intl.NumberFormat(undefined,{style:'currency',currency:'USD'}).format(12.34))
assert.equal(paymentVisible(payment,[{type:'status-update'}],false),true)
assert.equal(paymentVisible(payment,[{type:'chat'}],false),false,'an intervening message supersedes a pending request')
assert.equal(paymentVisible(payment,[],true),false,'an older turn cannot present a pending request as current')
const closedPayment=structuredClone(payment);applyPaymentCommand(closedPayment,{kind:'decide',decision:'deny'});assert.equal(paymentVisible(closedPayment,[{type:'chat'}],true),true)
assert.throws(()=>applyPaymentCommand(closedPayment,{kind:'decide',decision:'approve'}),'a completed simulated payment cannot be decided again')
const paymentSaved=structuredClone(planSaved),paymentTask=paymentSaved.tasks.find((item:{id:string})=>item.id===approvalId)
paymentTask.status='succeeded';paymentTask.contentStream={schema:1,items:[{id:'payment-intro',type:'chat',text:'本地模拟订单'},payment]}
const paymentValues=new Map<string,string>(),paymentStore:StoragePort={getItem:key=>paymentValues.get(key)??null,setItem:(key,value)=>{paymentValues.set(key,value)}}
paymentStore.setItem(STORAGE_KEY,JSON.stringify(paymentSaved))
const paymentModel=new DemoModel(paymentStore,()=>now,false,false),paymentAttempt=paymentModel.getSnapshot().tasks.find(item=>item.id===approvalId)!.attempt
assert.ok(presentConversation(paymentModel.getSnapshot(),approvalId).turns.find(turn=>turn.task.id===approvalId)?.contents.some(item=>item.kind==='payment-request'))
await assert.rejects(paymentModel.updateWorkCard(approvalId,paymentAttempt,'payment-one',{kind:'payment',childId:'other',command:{kind:'decide',decision:'approve'}}),'decisions are scoped to their payment event')
await paymentModel.updateWorkCard(approvalId,paymentAttempt,'payment-one',{kind:'payment',childId:'payment-one',command:{kind:'decide',decision:'approve'}})
await assert.rejects(paymentModel.updateWorkCard(approvalId,paymentAttempt,'payment-one',{kind:'payment',childId:'payment-one',command:{kind:'decide',decision:'deny'}}),'decided payment requests are immutable')
paymentModel.dispose()
const supersededPayment=structuredClone(paymentSaved);supersededPayment.tasks.find((item:{id:string})=>item.id===approvalId).contentStream.items.push({id:'later-answer',type:'answer'})
const supersededValues=new Map<string,string>(),supersededStore:StoragePort={getItem:key=>supersededValues.get(key)??null,setItem:(key,value)=>{supersededValues.set(key,value)}}
supersededStore.setItem(STORAGE_KEY,JSON.stringify(supersededPayment))
const supersededModel=new DemoModel(supersededStore,()=>now,false,false)
assert.ok(!presentConversation(supersededModel.getSnapshot(),approvalId).turns.find(turn=>turn.task.id===approvalId)?.contents.some(item=>item.kind==='payment-request'))
await assert.rejects(supersededModel.updateWorkCard(approvalId,paymentAttempt,'payment-one',{kind:'payment',childId:'payment-one',command:{kind:'decide',decision:'approve'}}),'a hidden outdated request cannot be approved')
supersededModel.dispose()
const featurePlan:FeaturePlanEvent={id:'feature-plan-one',type:'feature-plan',title:'报销应用方案',status:'pending',features:[{id:'new',text:'拍摄票据'},{id:'approval',text:'审批报销'}],styles:[{id:'light',name:'清爽'},{id:'dark',name:'深色'}],selectedStyleId:'light',powers:[{id:'storage',name:'文件存储',description:'保存本地示例',selected:false}]}
assert.ok(validFeaturePlan(featurePlan))
const countdownPlan=structuredClone(featurePlan);countdownPlan.countdown={deadline:3000};assert.equal(featureCountdownRemaining(countdownPlan,1001),2);applyFeaturePlanCommand(countdownPlan,{kind:'cancel-countdown'});assert.equal(featureCountdownRemaining(countdownPlan,1001),0);assert.throws(()=>applyFeaturePlanCommand(countdownPlan,{kind:'cancel-countdown'}),'an ended countdown cannot be cancelled twice')
const remoteCover=structuredClone(featurePlan);remoteCover.styles[0].cover='https://example.com/style.png';assert.equal(validFeaturePlan(remoteCover),false,'style covers cannot initiate remote requests')
const shopPlan=structuredClone(featurePlan);shopPlan.shopify={available:true};applyFeaturePlanCommand(shopPlan,{kind:'shopify',choice:'create'});assert.equal(shopPlan.shopify.mode,'create');const shopRemoved=structuredClone(shopPlan);applyFeaturePlanCommand(shopRemoved,{kind:'shopify',choice:'remove'});assert.equal(shopRemoved.shopify?.dismissed,true);applyFeaturePlanCommand(shopPlan,{kind:'shopify',choice:'connect'});assert.equal(shopPlan.shopify.mode,'connect');assert.throws(()=>applyFeaturePlanCommand(shopPlan,{kind:'shopify',choice:'remove'}),'an existing connection is not removable through the create-store control')
assert.throws(()=>applyFeaturePlanCommand({...shopPlan,readOnly:true},{kind:'shopify',choice:'create'}),'read-only plans cannot simulate store changes')
const invalidFeature=structuredClone(featurePlan);assert.throws(()=>applyFeaturePlanCommand(invalidFeature,{kind:'edit',id:'new',text:''}),'invalid edits are rejected');assert.equal(invalidFeature.features[0].text,'拍摄票据','invalid edits are atomic')
const duplicateFeature=structuredClone(featurePlan);duplicateFeature.features.push({...duplicateFeature.features[0]});assert.equal(validFeaturePlan(duplicateFeature),false)
const featureSaved=structuredClone(planSaved),featureTask=featureSaved.tasks.find((item:{id:string})=>item.id===approvalId)
featureTask.status='succeeded';featureTask.contentStream={schema:1,items:[{id:'feature-before',type:'chat',text:'准备应用方案'},featurePlan,{id:'feature-after',type:'chat',text:'等待本地选择'},{id:'feature-answer',type:'answer'}]}
const featureValues=new Map<string,string>(),featureStore:StoragePort={getItem:key=>featureValues.get(key)??null,setItem:(key,value)=>{featureValues.set(key,value)}}
featureStore.setItem(STORAGE_KEY,JSON.stringify(featureSaved))
const featureModel=new DemoModel(featureStore,()=>now,false,false),featureAttempt=featureModel.getSnapshot().tasks.find(item=>item.id===approvalId)!.attempt
assert.ok(presentChatTurn(featureModel.getSnapshot(),featureModel.getSnapshot().tasks.find(item=>item.id===approvalId)!).workTrace.some(group=>group.items.some(item=>item.type==='feature-plan')))
await assert.rejects(featureModel.updateWorkCard(approvalId,featureAttempt,'feature-plan-one',{kind:'feature-plan',childId:'other',command:{kind:'decide',decision:'build'}}),'the feature plan requires its own event identity')
await featureModel.updateWorkCard(approvalId,featureAttempt,'feature-plan-one',{kind:'feature-plan',childId:'feature-plan-one',command:{kind:'edit',id:'new',text:'拍摄和识别票据'}})
await featureModel.updateWorkCard(approvalId,featureAttempt,'feature-plan-one',{kind:'feature-plan',childId:'feature-plan-one',command:{kind:'add',id:'local-1',text:'统计预算'}})
await featureModel.updateWorkCard(approvalId,featureAttempt,'feature-plan-one',{kind:'feature-plan',childId:'feature-plan-one',command:{kind:'remove',id:'approval'}})
await featureModel.updateWorkCard(approvalId,featureAttempt,'feature-plan-one',{kind:'feature-plan',childId:'feature-plan-one',command:{kind:'style',id:'dark'}})
await featureModel.updateWorkCard(approvalId,featureAttempt,'feature-plan-one',{kind:'feature-plan',childId:'feature-plan-one',command:{kind:'power',id:'storage',selected:true}})
await featureModel.updateWorkCard(approvalId,featureAttempt,'feature-plan-one',{kind:'feature-plan',childId:'feature-plan-one',command:{kind:'decide',decision:'build'}})
const savedFeature=featureModel.getSnapshot().tasks.find(item=>item.id===approvalId)!.contentStream!.items.find(item=>item.id==='feature-plan-one')
assert.ok(savedFeature?.type==='feature-plan'&&savedFeature.status==='confirmed'&&savedFeature.features.length===2&&savedFeature.selectedStyleId==='dark'&&savedFeature.powers[0].selected)
await assert.rejects(featureModel.updateWorkCard(approvalId,featureAttempt,'feature-plan-one',{kind:'feature-plan',childId:'feature-plan-one',command:{kind:'remove',id:'new'}}),'confirmed mock plans are immutable')
featureModel.dispose()
const workflow:WorkflowConfirmationEvent={id:'workflow-confirm',type:'workflow-confirmation',jobId:'workflow-approval-job',brief:'为应用准备功能方案',estimatedAgentCalls:3,status:'required',owner:true,jobStatus:'pending'}
assert.ok(validWorkflowConfirmation(workflow));assert.ok(workflowVisible(workflow))
for(const state of ['queued','running','paused','succeeded','failed','stopped','cancelled'] as const){assert.ok(validWorkflowConfirmation({...workflow,jobStatus:state}));assert.equal(workflowVisible({...workflow,jobStatus:state}),false,'a nonpending workflow request is not actionable')}
const foreignWorkflow={...workflow,owner:false};assert.throws(()=>applyWorkflowCommand(foreignWorkflow,{kind:'decide',decision:'approve'}),'only the recorded owner may confirm')
assert.equal(workflowVisible({...workflow,absorbed:true}),false);assert.equal(workflowVisible({...workflow,jobStatus:'running'}),false)
const embeddedRequest={...workflow,id:'embedded-request',absorbed:true},embeddedJob={id:'embedded-job',type:'job' as const,jobId:workflow.jobId,agent:'示例',kind:'workflow' as const,title:'准备工作流',status:'pending' as const,detail:'本地工作流'}
const embeddedStream:ContentStream={schema:1,items:[embeddedJob,embeddedRequest]}
assert.equal(embeddedWorkflowConfirmations(embeddedStream).get('embedded-job')?.id,'embedded-request','a unique pending workflow owns its original confirmation')
assert.equal(embeddedWorkflowConfirmations({schema:1,items:[embeddedJob,{...embeddedJob,id:'duplicate'},embeddedRequest]}).size,0,'ambiguous jobs are never used as confirmation targets')
assert.equal(workflowConfirmationPlacement({schema:1,items:[embeddedJob,{...embeddedJob,id:'duplicate'},embeddedRequest]},embeddedRequest),'ambiguous','ambiguous targets cannot accept a decision')
assert.equal(workflowConfirmationPlacement({schema:1,items:[embeddedJob,embeddedRequest,{...embeddedRequest,id:'other-request'}]},embeddedRequest),'ambiguous','multiple pending requests for one job are read-only')
assert.equal(embeddedWorkflowConfirmations({schema:1,items:[embeddedJob,embeddedRequest,{...embeddedRequest,id:'other-request',absorbed:false}]}).size,0,'a standalone pending request also prevents ambiguous embedding')
assert.equal(workflowConfirmationPlacement({schema:1,items:[{...embeddedJob,status:'running'},embeddedRequest]},embeddedRequest),'hidden','a live job status overrides a stale pending request')
assert.equal(workflowVisible(embeddedRequest,false),true,'an absorbed request without an available job stays visible as a fallback')
const singleWorkflowGroup={id:'single-workflow-group',type:'job-group' as const,title:'工作流组',jobs:[embeddedJob]}
const completeWorkflowGroup:ContentStream={schema:1,items:[singleWorkflowGroup,embeddedRequest]}
const partialWorkflowGroup:ContentStream={schema:1,items:[{...singleWorkflowGroup,loadState:'loading'},embeddedRequest]}
assert.equal(workflowConfirmationPlacement(completeWorkflowGroup,embeddedRequest),'embedded','a fully loaded one-child group can embed its confirmation')
assert.equal(workflowConfirmationPlacement(partialWorkflowGroup,embeddedRequest),'standalone','a partially loaded group keeps the pending confirmation visible')
assert.equal(embeddedWorkflowConfirmations(partialWorkflowGroup).size,0,'a partially loaded group cannot claim an embedded confirmation')
assert.equal(workflowConfirmationPlacement({schema:1,items:[{...singleWorkflowGroup,loadState:'error'},embeddedRequest]},embeddedRequest),'standalone','a group loading failure also retains the pending confirmation')
assert.equal(embeddedWorkflowConfirmations({schema:1,items:[{id:'embedded-group',type:'job-group',title:'子任务组',jobs:[embeddedJob,{...embeddedJob,id:'another',jobId:'other'}]},embeddedRequest]}).size,0,'a compact group child cannot absorb the full workflow confirmation')
assert.ok(validWorkflowDelivery({id:'workflow-result',type:'workflow-delivery',jobId:'workflow-job',kind:'agent',brief:'子任务结果'}))
const workflowSaved=structuredClone(planSaved),workflowTask=workflowSaved.tasks.find((item:{id:string})=>item.id===approvalId)
workflowTask.status='succeeded';workflowTask.contentStream={schema:1,items:[{id:'workflow-job-event',type:'job',jobId:'workflow-job',agent:'示例代理',kind:'agent',title:'整理需求',status:'succeeded',detail:'仅有本地记录'},workflow,{id:'workflow-result',type:'workflow-delivery',jobId:'workflow-job',kind:'agent',brief:'需求整理完成'},{id:'workflow-readonly',type:'workflow-delivery',jobId:'workflow-job',kind:'agent',brief:'只读结果',readOnly:true},{id:'workflow-list',type:'workflow-delivery',jobId:'workflow-job',kind:'workflow',brief:'工作流列表'},{id:'workflow-missing',type:'workflow-delivery',jobId:'missing',kind:'workflow',brief:'没有详情的任务'},{id:'workflow-media',type:'workflow-delivery',jobId:'media',kind:'media',brief:'媒体任务'},{id:'workflow-answer',type:'answer'}]}
const workflowValues=new Map<string,string>(),workflowStore:StoragePort={getItem:key=>workflowValues.get(key)??null,setItem:(key,value)=>{workflowValues.set(key,value)}}
workflowStore.setItem(STORAGE_KEY,JSON.stringify(workflowSaved))
const workflowModel=new DemoModel(workflowStore,()=>now,false,false),workflowAttempt=workflowModel.getSnapshot().tasks.find(item=>item.id===approvalId)!.attempt
const workflowContent=presentConversation(workflowModel.getSnapshot(),approvalId).turns.find(turn=>turn.task.id===approvalId)!.contents
assert.ok(workflowContent.some(item=>item.kind==='workflow-delivery'&&item.eventId==='workflow-result'&&item.targetId==='workflow-job-event'&&item.job?.id==='workflow-job-event'&&item.jobStatus==='succeeded'))
assert.ok(workflowContent.some(item=>item.kind==='workflow-delivery'&&item.eventId==='workflow-readonly'&&item.job?.id==='workflow-job-event'&&!item.targetId),'read-only delivery retains the real job card without opening it')
assert.ok(workflowContent.some(item=>item.kind==='workflow-delivery'&&item.eventId==='workflow-list'&&item.job?.id==='workflow-job-event'&&item.targetId==='workflow-job-event'),'workflow delivery retains the recorded identity for list navigation')
assert.ok(workflowContent.some(item=>item.kind==='workflow-delivery'&&item.eventId==='workflow-missing'&&item.targetId==='workflow-missing'&&item.targetPanel==='list'),'an unrecorded workflow opens the recorded session list without inventing a job')
assert.ok(!workflowContent.some(item=>item.kind==='workflow-delivery'&&item.eventId==='workflow-media'),'media delivery belongs to its own renderer')
const missingWorkflow={taskId:approvalId,itemId:'workflow-missing',attempt:workflowAttempt,jobPanel:'list' as const}
assert.equal(jobPanelState(workflowModel.getSnapshot(),approvalId,missingWorkflow).list,true,'a delivery event itself can anchor the list')
assert.ok(workspaceResource(workflowModel.getSnapshot(),approvalId,{kind:'job',selection:missingWorkflow}),'resource history retains the event-backed list')
assert.equal(jobPanelState(workflowModel.getSnapshot(),approvalId,{...missingWorkflow,jobPanel:'detail'}).list,false,'an unrecorded workflow does not invent a detail')
const panelSaved=structuredClone(workflowModel.getSnapshot()),panelTask=panelSaved.tasks.find(item=>item.id===approvalId)!
panelTask.contentStream={schema:1,items:[{...embeddedJob,status:'succeeded'},{id:'panel-agent',type:'job',jobId:'agent',agent:'代理',kind:'agent',title:'已完成代理',status:'succeeded',detail:'结果'},{id:'panel-process',type:'job',jobId:'process',agent:'后台',kind:'exec',title:'执行中进程',status:'running',detail:'命令'},{id:'panel-group',type:'job-group',title:'加载中分组',loadState:'loading',jobs:[{...embeddedJob,id:'panel-child',jobId:'group-child'}]},{id:'panel-delivery',type:'workflow-delivery',jobId:embeddedJob.jobId,kind:'workflow',brief:'工作流完成'},{id:'panel-answer',type:'answer'}]}
const oldPanelAttempt=archiveAttempt(panelTask);panelTask.attemptHistory=[oldPanelAttempt];panelTask.attempt++
panelTask.contentStream={schema:1,items:[{...embeddedJob,id:'new-workflow',jobId:'new-workflow',status:'succeeded'},{id:'panel-answer-new',type:'answer'}]}
panelSaved.tasks.push({...structuredClone(panelTask),id:'unrelated-panel-task',conversationId:'unrelated-panel-task',parentTaskId:undefined,attemptHistory:undefined,contentStream:{schema:1,items:[{...embeddedJob,id:'unrelated-panel-job'}]}})
const panelAnchor={taskId:approvalId,itemId:'embedded-job',attempt:oldPanelAttempt.attempt}
const panelDetail={taskId:approvalId,itemId:'panel-agent',attempt:oldPanelAttempt.attempt,jobPanel:'detail' as const,jobBack:{...panelAnchor,jobPanel:'list' as const}}
assert.equal(jobPanelState(panelSaved,approvalId,panelAnchor).list,true,'workflow cards open the list by default')
assert.equal(jobPanelState(panelSaved,approvalId,{...panelAnchor,jobPanel:null as unknown as undefined}).list,true,'mobile null and omitted panel modes have the same default')
assert.equal(jobPanelState(panelSaved,approvalId,{...panelAnchor,jobPanel:'detail'}).list,false,'workflow rows can open their own detail from the list')
assert.equal(jobPanelState(panelSaved,approvalId,panelDetail).back?.itemId,'embedded-job','detail returns to the recorded list anchor')
assert.equal(jobPanelState(panelSaved,approvalId,{...panelDetail,jobBack:{...panelAnchor,itemId:'missing'}}).back,undefined,'missing historical anchors cannot become navigation targets')
const agents=jobPanelEntries(panelSaved,approvalId,'agent'),processes=jobPanelEntries(panelSaved,approvalId,'process')
assert.ok(agents.finished.some(entry=>entry.item.id==='panel-agent'&&entry.task.attempt===oldPanelAttempt.attempt),'recorded historical attempts retain their identity')
assert.ok(agents.running.some(entry=>entry.item.id==='panel-group'),'partially loaded groups remain in the running section')
assert.ok(!agents.running.some(entry=>entry.item.id==='panel-process')&&processes.running.some(entry=>entry.item.id==='panel-process'),'processes do not leak into the agent list')
assert.ok(!agents.running.concat(agents.finished).some(entry=>entry.item.id==='unrelated-panel-job'),'other conversations never enter the list')
const groupAnchor={taskId:approvalId,itemId:'panel-group',attempt:oldPanelAttempt.attempt,jobPanel:'list' as const}
assert.equal(jobPanelState(panelSaved,approvalId,groupAnchor).list,true,'a recorded group can anchor the session summary list')
assert.ok(jobPanelSummaries(panelSaved,approvalId).find(section=>section.kind==='agent')?.jobs.some(entry=>entry.item.id==='panel-group'),'the session summary uses the same scoped job projection')
const groupEntry=agents.running.find(entry=>entry.item.id==='panel-group')!
assert.equal(jobPanelStopAction(groupEntry),undefined,'partially loaded groups cannot be stopped as if complete')
const stopEntry={key:'stop-job',task:panelTask,item:{...embeddedJob,stopAllowed:true},active:true}
assert.deepEqual(jobPanelStopAction(stopEntry),{kind:'job-stop',childId:embeddedJob.id,jobId:embeddedJob.jobId},'the two clients use the recorded job identity for stop')
assert.equal(jobPanelStopAction({...stopEntry,item:{...stopEntry.item,status:'succeeded'}}),undefined,'finished jobs cannot be stopped')
const groupChild={taskId:approvalId,itemId:'panel-child',attempt:oldPanelAttempt.attempt,jobPanel:'detail' as const,jobBack:{...groupAnchor,jobPanel:'detail' as const,jobBack:{...panelAnchor,jobPanel:'list' as const}}}
assert.equal(jobPanelState(panelSaved,approvalId,groupChild).back?.jobBack?.itemId,'embedded-job','a child can return through its group without losing the preceding list')
const groupWorkspace=jobWorkspaceState(panelSaved,approvalId,groupChild)
assert.equal(groupWorkspace.groupPane?.item.id,'panel-group','child detail retains its group pane for returning')
assert.equal(groupWorkspace.listSelection?.itemId,'embedded-job','child detail retains its list anchor')
assert.ok(groupWorkspace.entries?.running.some(entry=>entry.item.id==='panel-group'),'the retained list uses the same scoped records')
const openedGroup=jobListSelection(groupEntry,{...panelAnchor,jobPanel:'list'})
const groupDetail=jobPanelState(panelSaved,approvalId,openedGroup).group!
assert.deepEqual(jobChildSelection(groupDetail,openedGroup,'panel-child'),groupChild,'opening a child retains the group and the original list')
assert.deepEqual(jobSummarySelection(groupEntry,groupEntry,true),groupAnchor,'summary opens the selected list')
const savedDelivery=taskAtAttempt(panelTask,oldPanelAttempt.attempt)!
const historicalPanel=structuredClone(panelSaved);historicalPanel.tasks[historicalPanel.tasks.findIndex(item=>item.id===approvalId)]=savedDelivery
assert.ok(presentConversation(historicalPanel,approvalId).turns.find(turn=>turn.task.id===approvalId)!.contents.some(item=>item.kind==='workflow-delivery'&&item.eventId==='panel-delivery'&&item.targetId==='embedded-job'),'a recorded workflow delivery opens the corresponding list')
const panelResource=workspaceResource(panelSaved,approvalId,{kind:'job',selection:panelDetail})
assert.ok(panelResource?.target.kind==='job'&&panelResource.target.selection.jobBack?.itemId==='embedded-job','resource tab history preserves the list return target')
await assert.rejects(workflowModel.updateWorkCard(approvalId,workflowAttempt,'workflow-confirm',{kind:'workflow',childId:'other',command:{kind:'decide',decision:'approve'}}),'a workflow decision identifies its own event')
await workflowModel.updateWorkCard(approvalId,workflowAttempt,'workflow-confirm',{kind:'workflow',childId:'workflow-confirm',command:{kind:'decide',decision:'approve'}})
await assert.rejects(workflowModel.updateWorkCard(approvalId,workflowAttempt,'workflow-confirm',{kind:'workflow',childId:'workflow-confirm',command:{kind:'decide',decision:'reject'}}),'a decided workflow confirmation is immutable')
const duplicateWorkflow=structuredClone(workflowModel.getSnapshot()),duplicateWorkflowTask=duplicateWorkflow.tasks.find(item=>item.id===approvalId)!
duplicateWorkflowTask.contentStream!.items.push({id:'workflow-duplicate',type:'job',jobId:'workflow-job',agent:'另一记录',kind:'agent',title:'重复身份',status:'succeeded',detail:'仅有本地记录'})
assert.ok(presentConversation(duplicateWorkflow,approvalId).turns.find(turn=>turn.task.id===approvalId)!.contents.some(item=>item.kind==='workflow-delivery'&&item.eventId==='workflow-result'&&!item.targetId),'ambiguous job identities never open an arbitrary record')
workflowModel.dispose()
const embeddedSaved=structuredClone(planSaved),embeddedTask=embeddedSaved.tasks.find((item:{id:string})=>item.id===approvalId)
embeddedTask.status='succeeded';embeddedTask.contentStream={schema:1,items:[embeddedJob,embeddedRequest,{id:'embedded-answer',type:'answer'}]}
for(const mode of ['ambiguous','running'] as const){
 const stale=structuredClone(embeddedSaved),task=stale.tasks.find((item:{id:string})=>item.id===approvalId)!
 if(mode==='ambiguous')task.contentStream!.items.push({...embeddedJob,id:'duplicate-job'})
 else task.contentStream!.items[0]={...embeddedJob,status:'running'}
 const staleValues=new Map<string,string>(),store:StoragePort={getItem:key=>staleValues.get(key)??null,setItem:(key,value)=>{staleValues.set(key,value)}}
 store.setItem(STORAGE_KEY,JSON.stringify(stale));const staleModel=new DemoModel(store,()=>now,false,false),attempt=staleModel.getSnapshot().tasks.find(item=>item.id===approvalId)!.attempt
 await assert.rejects(staleModel.updateWorkCard(approvalId,attempt,'embedded-request',{kind:'workflow',childId:'embedded-request',command:{kind:'decide',decision:'approve'}}),mode+' workflow confirmation is not actionable')
 staleModel.dispose()
}
const embeddedValues=new Map<string,string>(),embeddedStore:StoragePort={getItem:key=>embeddedValues.get(key)??null,setItem:(key,value)=>{embeddedValues.set(key,value)}}
embeddedStore.setItem(STORAGE_KEY,JSON.stringify(embeddedSaved))
const embeddedModel=new DemoModel(embeddedStore,()=>now,false,false),embeddedAttempt=embeddedModel.getSnapshot().tasks.find(item=>item.id===approvalId)!.attempt
const embeddedContents=presentConversation(embeddedModel.getSnapshot(),approvalId).turns.find(turn=>turn.task.id===approvalId)!.contents
assert.ok(embeddedContents.some(item=>item.kind==='activity'&&item.groups?.some(group=>group.confirmations?.get('embedded-job')?.id==='embedded-request')),'the confirmation is projected into its matching job card')
assert.ok(!embeddedContents.some(item=>item.kind==='workflow-confirmation'&&item.eventId==='embedded-request'),'the same confirmation is not repeated outside its job card')
await embeddedModel.updateWorkCard(approvalId,embeddedAttempt,'embedded-request',{kind:'workflow',childId:'embedded-request',command:{kind:'decide',decision:'approve'}})
const embeddedAfter=embeddedModel.getSnapshot().tasks.find(item=>item.id===approvalId)!.contentStream!.items.find(item=>item.id==='embedded-request')
assert.ok(embeddedAfter?.type==='workflow-confirmation'&&embeddedAfter.status==='approved'&&embeddedAfter.resolved,'the local decision resolves the original embedded event')
await assert.rejects(embeddedModel.updateWorkCard(approvalId,embeddedAttempt,'embedded-request',{kind:'workflow',childId:'embedded-request',command:{kind:'decide',decision:'reject'}}),'a resolved embedded confirmation cannot be decided twice')
embeddedModel.dispose()
const deploy:InteractionRequestEvent={id:'deploy',type:'interaction-request',requestId:'deploy-action',kind:'public-deploy',owner:true}
assert.ok(validInteractionRequest(deploy));assert.ok(interactionVisible(deploy,[{type:'chat'}],false))
assert.deepEqual(deployAllowChoices(deploy),['allow-task','allow-all'],'old deployment records default to the task scope')
assert.deepEqual(deployAllowChoices({...deploy,defaultAllow:'all'}),['allow-all','allow-task'],'an explicitly recorded default selects the corresponding simulated action')
assert.ok(!validInteractionRequest({...deploy,defaultAllow:'unknown'} as unknown as InteractionRequestEvent),'unrecognized default scopes are rejected')
assert.ok(!validInteractionRequest({...deploy,kind:'hosting',defaultAllow:'all'}),'the default scope only belongs to deployment requests')
const deniedDeploy=structuredClone(deploy);applyInteractionCommand(deniedDeploy,{kind:'decide',decision:'deny'});assert.ok(interactionVisible(deniedDeploy,[],true))
assert.throws(()=>applyInteractionCommand(deniedDeploy,{kind:'decide',decision:'allow-all'}),'simulated deploy decisions are immutable')
const hosting:InteractionRequestEvent={id:'hosting',type:'interaction-request',requestId:'hosting-action',kind:'hosting',owner:false,published:true}
assert.throws(()=>applyInteractionCommand(hosting,{kind:'decide',decision:'switch'}),'a non-owner cannot switch hosting')
applyInteractionCommand(hosting,{kind:'decide',decision:'skip'});assert.equal(hosting.decision,'skip')
const browser:InteractionRequestEvent={id:'browser-confirm',type:'interaction-request',requestId:'browser-action',kind:'browser-confirm',owner:true}
assert.equal(interactionVisible(browser,[{type:'chat'}],false),false,'an outdated browser action cannot be confirmed')
const interactionSaved=structuredClone(planSaved),interactionTask=interactionSaved.tasks.find((item:{id:string})=>item.id===approvalId)
interactionTask.status='succeeded';interactionTask.contentStream={schema:1,items:[{id:'interaction-intro',type:'chat',text:'本地模拟操作'},deploy,browser]}
const interactionValues=new Map<string,string>(),interactionStore:StoragePort={getItem:key=>interactionValues.get(key)??null,setItem:(key,value)=>{interactionValues.set(key,value)}}
interactionStore.setItem(STORAGE_KEY,JSON.stringify(interactionSaved))
const interactionModel=new DemoModel(interactionStore,()=>now,false,false),interactionAttempt=interactionModel.getSnapshot().tasks.find(item=>item.id===approvalId)!.attempt
await assert.rejects(interactionModel.updateWorkCard(approvalId,interactionAttempt,'deploy',{kind:'interaction',childId:'browser-confirm',command:{kind:'decide',decision:'allow-all'}}),'a decision cannot cross event identities')
await interactionModel.updateWorkCard(approvalId,interactionAttempt,'deploy',{kind:'interaction',childId:'deploy',command:{kind:'decide',decision:'allow-all'}})
await interactionModel.updateWorkCard(approvalId,interactionAttempt,'browser-confirm',{kind:'interaction',childId:'browser-confirm',command:{kind:'decide',decision:'confirm'}})
await assert.rejects(interactionModel.updateWorkCard(approvalId,interactionAttempt,'browser-confirm',{kind:'interaction',childId:'browser-confirm',command:{kind:'decide',decision:'confirm'}}),'a resolved interaction cannot be repeated')
interactionModel.dispose()
const credit:ServiceNoticeEvent={id:'credit',type:'service-notice',kind:'credit-confirm',totalCredit:45,breakdown:[{apiName:'similarweb/website_analysis_keywords',domains:2,months:3,limit:5},{apiName:'similarweb/keywords_overview',domains:3,months:1,limit:4},{apiName:'similarweb/popular_pages',domains:1,months:4,limit:7}]}
assert.ok(validServiceNotice(credit));assert.deepEqual(creditBreakdownSummary(credit.breakdown),{domains:3,months:4,keywords:9,referrals:0,pages:7,regions:0})
assert.equal(serviceNoticeVisible(credit,[{type:'chat'}],false),true);assert.equal(serviceNoticeActionable(credit,[{type:'chat'}],false),false,'old credit estimates remain readable but cannot be acted on')
const overrun:ServiceNoticeEvent={id:'overrun',type:'service-notice',kind:'credit-overrun',totalCredit:80}
assert.equal(serviceNoticeVisible(overrun,[{type:'chat'}],false),false);assert.equal(serviceNoticeVisible({...overrun,running:true},[],false),false)
const connector:ServiceNoticeEvent={id:'connector',type:'service-notice',kind:'connector-expired',connector:{uid:'demo-connector',name:'示例连接器',installed:true},owner:false}
assert.ok(validServiceNotice(connector));assert.throws(()=>applyServiceNoticeCommand(connector,{kind:'decide',decision:'reauth'}),'a non-owner cannot simulate connector authentication')
const serviceSaved=structuredClone(planSaved),serviceTask=serviceSaved.tasks.find((item:{id:string})=>item.id===approvalId)
serviceTask.status='succeeded';serviceTask.contentStream={schema:1,items:[{id:'service-intro',type:'chat',text:'本地模拟数据来源'},credit]}
const serviceValues=new Map<string,string>(),serviceStore:StoragePort={getItem:key=>serviceValues.get(key)??null,setItem:(key,value)=>{serviceValues.set(key,value)}}
serviceStore.setItem(STORAGE_KEY,JSON.stringify(serviceSaved))
const serviceModel=new DemoModel(serviceStore,()=>now,false,false),serviceAttempt=serviceModel.getSnapshot().tasks.find(item=>item.id===approvalId)!.attempt
await assert.rejects(serviceModel.updateWorkCard(approvalId,serviceAttempt,'credit',{kind:'service-notice',childId:'other',command:{kind:'decide',decision:'always'}}),'a service decision cannot cross event identities')
await serviceModel.updateWorkCard(approvalId,serviceAttempt,'credit',{kind:'service-notice',childId:'credit',command:{kind:'decide',decision:'always'}})
await assert.rejects(serviceModel.updateWorkCard(approvalId,serviceAttempt,'credit',{kind:'service-notice',childId:'credit',command:{kind:'decide',decision:'continue'}}),'a simulated decision cannot be repeated')
serviceModel.dispose()
const clientAuth:ClientAuthorizationEvent={id:'client-auth',type:'client-authorization',requestId:'client-request',message:'设备授权不可用',targetDevice:'示例设备',status:'required',owner:true,bindingValid:true}
assert.ok(validClientAuthorization(clientAuth));assert.ok(canRecoverAuthorization(clientAuth,[],false))
assert.equal(canRecoverAuthorization({...clientAuth,status:'other-device',sourceDevice:'另一设备'},[],false),false)
assert.equal(canRecoverAuthorization({...clientAuth,bindingValid:false},[],false),false)
assert.equal(canRecoverAuthorization(clientAuth,[{type:'chat'}],false),false)
const foreignAuth={...clientAuth,owner:false};assert.throws(()=>applyClientAuthorizationCommand(foreignAuth,{kind:'decide',decision:'authorize'}))
const authSaved=structuredClone(planSaved),authTask=authSaved.tasks.find((item:{id:string})=>item.id===approvalId)
authTask.status='failed';authTask.contentStream={schema:1,items:[{id:'auth-intro',type:'chat',text:'设备操作失败'},clientAuth]}
const authValues=new Map<string,string>(),authStore:StoragePort={getItem:key=>authValues.get(key)??null,setItem:(key,value)=>{authValues.set(key,value)}}
authStore.setItem(STORAGE_KEY,JSON.stringify(authSaved))
const authModel=new DemoModel(authStore,()=>now,false,false),authAttempt=authModel.getSnapshot().tasks.find(item=>item.id===approvalId)!.attempt
await assert.rejects(authModel.updateWorkCard(approvalId,authAttempt,'client-auth',{kind:'client-auth',childId:'other',command:{kind:'decide',decision:'authorize'}}),'a recovery decision cannot cross event identities')
await authModel.updateWorkCard(approvalId,authAttempt,'client-auth',{kind:'client-auth',childId:'client-auth',command:{kind:'decide',decision:'authorize'}})
assert.equal(authModel.getSnapshot().tasks.find(item=>item.id===approvalId)!.status,'failed','simulated recovery does not restart a task')
await assert.rejects(authModel.updateWorkCard(approvalId,authAttempt,'client-auth',{kind:'client-auth',childId:'client-auth',command:{kind:'decide',decision:'authorize'}}),'simulated recovery cannot be repeated')
authModel.dispose()
const meeting:MeetingRecordEvent={id:'meeting',type:'meeting-record',sessionId:'meeting-session',status:'idle',durationSeconds:125,maxDurationSeconds:3600}
assert.ok(validMeetingRecord(meeting));assert.equal(meetingDuration(125),'2:05');assert.equal(meetingDuration(3605),'1:00:05')
assert.ok(validMeetingRecord({...meeting,visualizerHeights:[4,12,23]}),'recorded sound levels are bounded data')
assert.equal(validMeetingRecord({...meeting,visualizerHeights:[24]}),false)
assert.equal(validMeetingRecord({...meeting,visualizerHeights:Array(1001).fill(4)}),false)
const desktopMeeting={...meeting,desktopRequired:true};assert.throws(()=>applyMeetingRecordCommand(desktopMeeting,{kind:'start'}),'unavailable desktop capture is not started')
const meetingSaved=structuredClone(planSaved),meetingTask=meetingSaved.tasks.find((item:{id:string})=>item.id===approvalId)
meetingTask.status='succeeded';meetingTask.contentStream={schema:1,items:[meeting,{id:'meeting-answer',type:'answer'}]}
const meetingValues=new Map<string,string>(),meetingStore:StoragePort={getItem:key=>meetingValues.get(key)??null,setItem:(key,value)=>{meetingValues.set(key,value)}}
meetingStore.setItem(STORAGE_KEY,JSON.stringify(meetingSaved))
const meetingModel=new DemoModel(meetingStore,()=>now,false,false),meetingAttempt=meetingModel.getSnapshot().tasks.find(item=>item.id===approvalId)!.attempt
await assert.rejects(meetingModel.updateWorkCard(approvalId,meetingAttempt,'meeting',{kind:'meeting',childId:'other',command:{kind:'start'}}),'a recording action identifies its own session')
await meetingModel.updateWorkCard(approvalId,meetingAttempt,'meeting',{kind:'meeting',childId:'meeting',command:{kind:'start'}})
await meetingModel.updateWorkCard(approvalId,meetingAttempt,'meeting',{kind:'meeting',childId:'meeting',command:{kind:'finish'}})
const savedMeeting=meetingRecord(meetingModel.getSnapshot().tasks.find(item=>item.id===approvalId)!.contentStream)
assert.equal(savedMeeting?.status,'minutes');assert.equal(savedMeeting?.durationSeconds,125,'local actions do not fabricate elapsed audio')
await assert.rejects(meetingModel.updateWorkCard(approvalId,meetingAttempt,'meeting',{kind:'meeting',childId:'meeting',command:{kind:'resume'}}),'finished recordings cannot be resumed')
meetingModel.dispose()
const storeDelete:ShopifyDeleteEvent={id:'store-delete',type:'shopify-delete',actionId:'store-action',operation:'variants',title:'删除示例规格',account:'本地示例商店',details:['红色','蓝色','绿色','白色'],status:'pending'}
assert.ok(validShopifyDelete(storeDelete));assert.throws(()=>applyShopifyDeleteCommand({...storeDelete,readOnly:true},{kind:'decide',decision:'accept'}),'read-only store requests cannot be changed')
const storeSaved=structuredClone(planSaved),storeTask=storeSaved.tasks.find((item:{id:string})=>item.id===approvalId)
storeTask.status='succeeded';storeTask.contentStream={schema:1,items:[storeDelete,{id:'store-answer',type:'answer'}]}
const storeValues=new Map<string,string>(),storeStore:StoragePort={getItem:key=>storeValues.get(key)??null,setItem:(key,value)=>{storeValues.set(key,value)}}
storeStore.setItem(STORAGE_KEY,JSON.stringify(storeSaved))
const storeModel=new DemoModel(storeStore,()=>now,false,false),storeAttempt=storeModel.getSnapshot().tasks.find(item=>item.id===approvalId)!.attempt
await assert.rejects(storeModel.updateWorkCard(approvalId,storeAttempt,'store-delete',{kind:'shopify-delete',childId:'other',command:{kind:'decide',decision:'accept'}}),'store actions are scoped to their own event')
await storeModel.updateWorkCard(approvalId,storeAttempt,'store-delete',{kind:'shopify-delete',childId:'store-delete',command:{kind:'decide',decision:'accept'}})
await assert.rejects(storeModel.updateWorkCard(approvalId,storeAttempt,'store-delete',{kind:'shopify-delete',childId:'store-delete',command:{kind:'decide',decision:'reject'}}),'a decided store action is immutable')
storeModel.dispose()
const videoOffer:VideoRequestEvent={id:'video-offer',type:'video-offer',generationId:'video-1',description:'模拟视频方案',offers:[{choice:'standard',label:'标准'},{choice:'fast',label:'快速'}]}
assert.ok(validVideoRequest(videoOffer));assert.equal(validVideoRequest({...videoOffer,offers:[videoOffer.offers[0],videoOffer.offers[0]]}),false,'duplicate choices are ambiguous')
assert.throws(()=>applyVideoRequestCommand({...videoOffer,readOnly:true},{kind:'choose',choice:'standard'}),'read-only requests cannot be decided')
assert.equal(videoRequestVisible(videoOffer,[{type:'media-generation',mediaType:'video',generationId:'video-1'}],false,false),false,'a recorded generation supersedes its offer')
assert.equal(videoRequestVisible(videoOffer,[{type:'media-generation',mediaType:'video',generationId:'video-2'}],false,false),true,'another generation does not supersede the offer')
assert.equal(videoRequestVisible(videoOffer,[],true,false),false,'a later user turn supersedes the offer')
const videoStream:ContentStream={schema:1,items:[videoOffer]};assert.throws(()=>updateContentEvent(videoStream,{...videoOffer,generationId:'other'}),'video generation identity cannot change')
const videoSaved=structuredClone(planSaved),videoTask=videoSaved.tasks.find((item:{id:string})=>item.id===approvalId)
videoTask.status='succeeded';videoTask.contentStream={schema:1,items:[videoOffer,{id:'video-approval',type:'video-approval',generationId:'video-2',description:'模拟生成'},{id:'video-answer',type:'answer'}]}
const videoValues=new Map<string,string>(),videoStore:StoragePort={getItem:key=>videoValues.get(key)??null,setItem:(key,value)=>{videoValues.set(key,value)}}
videoStore.setItem(STORAGE_KEY,JSON.stringify(videoSaved))
const videoModel=new DemoModel(videoStore,()=>now,false,false),videoAttempt=videoModel.getSnapshot().tasks.find(item=>item.id===approvalId)!.attempt
await assert.rejects(videoModel.updateWorkCard(approvalId,videoAttempt,'video-offer',{kind:'video-request',childId:'video-offer',command:{kind:'choose',choice:'unknown'}}),'only recorded offers can be selected')
await videoModel.updateWorkCard(approvalId,videoAttempt,'video-offer',{kind:'video-request',childId:'video-offer',command:{kind:'choose',choice:'fast'}})
await assert.rejects(videoModel.updateWorkCard(approvalId,videoAttempt,'video-offer',{kind:'video-request',childId:'video-offer',command:{kind:'choose',choice:'standard'}}),'a decided offer cannot be changed')
await videoModel.updateWorkCard(approvalId,videoAttempt,'video-approval',{kind:'video-request',childId:'video-approval',command:{kind:'decide',decision:'accept',autoApprove:true}})
const videoRecorded=videoModel.getSnapshot().tasks.find(item=>item.id===approvalId)!.contentStream!.items.find(item=>item.id==='video-approval');assert.ok(videoRecorded?.type==='video-approval'&&videoRecorded.decision==='accept'&&videoRecorded.autoApprove)
videoModel.dispose()
const mcpEvent:SessionEvent={id:'mcp-event',type:'mcp-authorization',connectorId:'mcp-one',connectorName:'示例连接器',status:'required',owner:true}
assert.ok(validSessionEvent(mcpEvent));assert.throws(()=>applySessionEventCommand({...mcpEvent,owner:false},{kind:'mcp-login'}),'non-owners cannot simulate authorization')
const modeEvent:SessionEvent={id:'mode-event',type:'schedule-mode-notice',scheduleId:'schedule-one',status:'pending',mode:'confirm',owner:true}
assert.ok(validSessionEvent(modeEvent));applySessionEventCommand(modeEvent,{kind:'schedule-mode',mode:'auto'});assert.equal(modeEvent.status,'selected');assert.equal(modeEvent.mode,'auto')
assert.throws(()=>applySessionEventCommand(modeEvent,{kind:'schedule-mode',mode:'confirm'}),'a recorded mode decision cannot be changed')
const inviteEvent:SessionEvent={id:'invite-event',type:'collaboration-invite',inviter:'张三',invitee:'助手',inviterIsSelf:true,inviteeKind:'agent'}
assert.equal(invitationText(inviteEvent),'你邀请助手加入群聊');assert.equal(sessionEventVisible(inviteEvent,[],false),false);assert.equal(sessionEventVisible(inviteEvent,[{type:'answer'}],false),true)
assert.equal(sessionEventVisible(inviteEvent,[{type:'status-update'}],false),true,'a visible status update ends a contiguous trailing invitation group')
const mcpStream:ContentStream={schema:1,items:[mcpEvent]};assert.throws(()=>updateContentEvent(mcpStream,{...mcpEvent,connectorId:'different'}),'connector identity cannot change')
const sessionSaved=structuredClone(planSaved),sessionTask=sessionSaved.tasks.find((item:{id:string})=>item.id===approvalId)
sessionTask.status='succeeded';sessionTask.contentStream={schema:1,items:[mcpEvent,{id:'session-answer',type:'answer'}]}
const sessionValues=new Map<string,string>(),sessionStore:StoragePort={getItem:key=>sessionValues.get(key)??null,setItem:(key,value)=>{sessionValues.set(key,value)}}
sessionStore.setItem(STORAGE_KEY,JSON.stringify(sessionSaved))
const sessionModel=new DemoModel(sessionStore,()=>now,false,false),sessionAttempt=sessionModel.getSnapshot().tasks.find(item=>item.id===approvalId)!.attempt
const tailSnapshot=structuredClone(sessionModel.getSnapshot()),tailTask=tailSnapshot.tasks.find(item=>item.id===approvalId)!
tailTask.contentStream={schema:1,items:[{id:'tail-answer',type:'answer'},inviteEvent,{...inviteEvent,id:'invite-second',invitee:'李四',inviteeKind:'user'}]}
const tailContents=presentConversation(tailSnapshot,approvalId).turns.find(turn=>turn.task.id===approvalId)!.contents
const tailGroup=tailContents.find(content=>content.kind==='session-event-group')
assert.ok(tailGroup?.kind==='session-event-group');assert.deepEqual(tailGroup.events.map(event=>event.id),['invite-event','invite-second'])
assert.equal(tailContents.filter(content=>content.kind==='session-event').length,0,'trailing invitations appear once, in their own group')
tailTask.contentStream={schema:1,items:[inviteEvent,{id:'later-answer',type:'answer'}]}
const inlineInvites=presentConversation(tailSnapshot,approvalId).turns.find(turn=>turn.task.id===approvalId)!.contents
assert.equal(inlineInvites.filter(content=>content.kind==='session-event').length,1);assert.equal(inlineInvites.some(content=>content.kind==='session-event-group'),false,'an invitation with later content stays in its original position')
tailTask.contentStream={schema:1,items:[inviteEvent,{id:'tail-status',type:'status-update',severity:'info',description:'本地状态'},{...inviteEvent,id:'invite-after-status'}]}
const dividedInvites=presentConversation(tailSnapshot,approvalId).turns.find(turn=>turn.task.id===approvalId)!.contents
assert.equal(dividedInvites.filter(content=>content.kind==='session-event').length,1);assert.ok(dividedInvites.some(content=>content.kind==='session-event-group'&&content.events.length===1&&content.events[0].id==='invite-after-status'),'a status separates the last group without duplicating earlier invitations')
await sessionModel.updateWorkCard(approvalId,sessionAttempt,'mcp-event',{kind:'session-event',childId:'mcp-event',command:{kind:'mcp-login'}})
const mcpRecorded=sessionModel.getSnapshot().tasks.find(item=>item.id===approvalId)!.contentStream!.items[0];assert.ok(mcpRecorded.type==='mcp-authorization'&&mcpRecorded.status==='required'&&mcpRecorded.simulated,'simulated login never claims a real successful authorization')
await assert.rejects(sessionModel.updateWorkCard(approvalId,sessionAttempt,'mcp-event',{kind:'session-event',childId:'mcp-event',command:{kind:'mcp-login'}}))
sessionModel.dispose()
const configEvent:ConfigSuggestionEvent={id:'config-event',type:'config-suggestion',proposalId:'proposal-one',sessionType:'project',owner:true,status:'pending',scope:'task',connectors:[{uid:'connected',name:'已连接',suggestion:'enable',installed:true,canToggle:true,selected:true,accounts:[{id:'a',name:'账号 A',selected:true},{id:'b',name:'账号 B',selected:false}]},{uid:'missing',name:'未连接',suggestion:'disable',installed:false,canToggle:true,selected:false,accounts:[]}],changes:[{id:'change-a',kind:'create',name:'新建配置',selected:true},{id:'change-b',kind:'delete',name:'删除配置',selected:false}],instruction:{summary:'更新项目指令',before:'旧指令',after:'新指令'}}
assert.ok(validConfigSuggestion(configEvent));assert.equal(configSuggestionActionable(configEvent,true),false,'a superseded suggestion cannot be applied')
assert.deepEqual(configSuggestionLayout(configEvent),{connectors:true,changes:true,project:true,mixed:true,title:'configRecommendedTask',scopeVisible:true})
assert.deepEqual(configSuggestionLayout({...configEvent,changes:[],instruction:undefined}),{connectors:true,changes:false,project:false,mixed:false,title:'configRecommendedTask',scopeVisible:true},'a single category has no nested group')
assert.equal(configSuggestionLayout({...configEvent,connectors:[],changes:[]}).title,'configRecommendedProject');assert.equal(configSuggestionLayout({...configEvent,connectors:[],instruction:undefined}).title,'configConnector')
assert.equal(configSuggestionLayout({...configEvent,status:'applied'}).scopeVisible,false,'a decided card no longer displays a scope selector')
assert.equal(configSuggestionCommandScope({...configEvent,connectors:[],scope:'task'},'project'),'task','a hidden stale project scope cannot be submitted')
const singleConfigChange:ConfigSuggestionEvent={...structuredClone(configEvent),connectors:[],changes:[{id:'only',kind:'create',name:'唯一变更',selected:false}],instruction:undefined}
assert.throws(()=>applyConfigSuggestionCommand(singleConfigChange,{kind:'apply',scope:'task',connectors:[],changeIds:[]}),'the only change cannot be silently excluded when no selection is offered')
applyConfigSuggestionCommand(singleConfigChange,{kind:'apply',scope:'task',connectors:[],changeIds:['only']});assert.equal(singleConfigChange.changes[0].selected,true,'applying a single implicit change records it')
assert.ok(validConfigSuggestion({...configEvent,error:'模拟提交失败'}),'a recorded failure remains a valid proposal')
assert.ok(!validConfigSuggestion({...configEvent,error:'  '}),'an empty failure is not meaningful recorded data')
const configFile={id:'config-file',name:'项目材料.md',type:'text/markdown',size:12,excerpt:'项目材料'},configFileRow={id:'file-row',name:configFile.name,action:'create' as const,fileId:configFile.id}
assert.ok(validConfigSuggestion({...configEvent,projectFiles:[configFileRow],projectLinks:[{id:'project-link',title:'参考链接',action:'update',url:'https://example.test/reference'}]}))
assert.ok(!validConfigSuggestion({...configEvent,projectLinks:[{id:'bad-link',title:'无效链接',action:'create',url:'javascript:alert(1)'}]}),'unsafe project URLs are rejected')
assert.ok(!validConfigSuggestion({...configEvent,projectLinks:[{id:'bad-link',title:'无效链接',action:'create',url:'https://user:password@example.test/'}]}),'credential-bearing project URLs are rejected')
assert.ok(!validConfigSuggestion({...configEvent,projectFiles:[configFileRow,configFileRow]}),'project change row identities are unique')
const fileTask=structuredClone(planSaved.tasks.find((item:{id:string})=>item.id===approvalId));fileTask.contentStream={schema:1,items:[{id:'config-file-event',type:'resource',file:configFile}]}
assert.deepEqual(configProjectFile(fileTask,configFileRow),configFile,'a project row can open its recorded reply file')
assert.equal(configProjectFile(fileTask,{...configFileRow,name:'另一文件.md'}),undefined,'a reused file ID cannot open a different file')
assert.equal(configProjectFile(fileTask,{...configFileRow,fileId:'missing'}),undefined,'a missing original has no preview')
fileTask.contentStream.items.push({id:'ambiguous-file',type:'resource',file:{...configFile,excerpt:'另一个内容'}})
assert.equal(configProjectFile(fileTask,configFileRow),undefined,'conflicting same-ID files are not guessed')
const skippedConfig={...structuredClone(configEvent),error:'模拟提交失败'};applyConfigSuggestionCommand(skippedConfig,{kind:'skip'});assert.equal(skippedConfig.status,'skipped');assert.equal(skippedConfig.error,undefined,'a successful local skip clears an earlier failure')
assert.equal(validConfigSuggestion({...configEvent,connectors:[],scope:'project'}),false,'project scope is available only for connector proposals')
assert.throws(()=>applyConfigSuggestionCommand({...configEvent,owner:false},{kind:'skip'}),'non-owners cannot decide')
const configStream:ContentStream={schema:1,items:[configEvent]};assert.throws(()=>updateContentEvent(configStream,{...configEvent,proposalId:'different'}),'a configuration proposal keeps its identity')
assert.ok(configInstructionText(configEvent.instruction!,'diff').includes('- 旧指令')&&configInstructionText(configEvent.instruction!,'diff').includes('+ 新指令'))
const configSaved=structuredClone(planSaved),configTask=configSaved.tasks.find((item:{id:string})=>item.id===approvalId);configTask.status='succeeded';configTask.contentStream={schema:1,items:[{...configEvent,error:'模拟提交失败'},{id:'config-answer',type:'answer'}]}
const configValues=new Map<string,string>(),configStore:StoragePort={getItem:key=>configValues.get(key)??null,setItem:(key,value)=>{configValues.set(key,value)}};configStore.setItem(STORAGE_KEY,JSON.stringify(configSaved))
const configModel=new DemoModel(configStore,()=>now,false,false),configAttempt=configModel.getSnapshot().tasks.find(item=>item.id===approvalId)!.attempt
await assert.rejects(configModel.updateWorkCard(approvalId,configAttempt,'config-event',{kind:'config-suggestion',childId:'config-event',command:{kind:'apply',scope:'task',connectors:[{uid:'connected',selected:true,accountIds:['a']},{uid:'missing',selected:true,accountIds:[]}],changeIds:['change-a']}}),'a missing connector cannot be enabled')
assert.equal((configModel.getSnapshot().tasks.find(item=>item.id===approvalId)!.contentStream!.items[0] as ConfigSuggestionEvent).error,'模拟提交失败','a rejected decision retains its recorded failure')
await configModel.updateWorkCard(approvalId,configAttempt,'config-event',{kind:'config-suggestion',childId:'config-event',command:{kind:'apply',scope:'project',connectors:[{uid:'connected',selected:true,accountIds:['b']},{uid:'missing',selected:false,accountIds:[]}],changeIds:['change-b']}})
const configRecorded=configModel.getSnapshot().tasks.find(item=>item.id===approvalId)!.contentStream!.items[0];assert.ok(configRecorded.type==='config-suggestion'&&configRecorded.status==='applied'&&configRecorded.error===undefined&&configRecorded.scope==='project'&&configRecorded.connectors[0].accounts[1].selected&&!configRecorded.changes[0].selected)
await assert.rejects(configModel.updateWorkCard(approvalId,configAttempt,'config-event',{kind:'config-suggestion',childId:'config-event',command:{kind:'skip'}}),'a decided suggestion cannot be applied twice');configModel.dispose()
const sourceConfig={...structuredClone(configEvent),id:'source-config'},referenceConfig:ConfigSuggestionEvent={...structuredClone(configEvent),id:'reference-card',reference:{sourceTaskId:'source-task',sourceAttempt:2,sourceEventId:sourceConfig.id,sourceRevision:2,update:{sourceEventId:sourceConfig.id,revision:1,event:{...sourceConfig,connectors:[{...sourceConfig.connectors[0],name:'旧修订'},sourceConfig.connectors[1]]}}}}
assert.ok(validConfigSuggestion(referenceConfig));assert.equal(resolveConfigSuggestion(referenceConfig).connectors[0].name,'已连接','older source revisions do not replace the recorded card')
const newerReference=structuredClone(referenceConfig);newerReference.reference!.update!.revision=3;newerReference.reference!.update!.event.connectors[0].name='新修订'
assert.equal(resolveConfigSuggestion(newerReference).connectors[0].name,'新修订');assert.equal(configReferenceExpectation(newerReference)?.revision,3)
assert.equal(configSuggestionRenderKey(resolveConfigSuggestion(newerReference)),'reference-card','a pending revision keeps the in-progress form')
const terminalReference=structuredClone(newerReference);terminalReference.reference!.update!.event.status='applied'
assert.equal(configSuggestionRenderKey(resolveConfigSuggestion(terminalReference)),'reference-card:3','a terminal source revision resets the form to its recorded choices')
assert.ok(!validConfigSuggestion({...newerReference,reference:{...newerReference.reference!,update:{...newerReference.reference!.update!,sourceEventId:'another-event'}}}),'source updates must match the referenced event')
assert.ok(!validConfigSuggestion({...newerReference,reference:{...newerReference.reference!,update:{...newerReference.reference!.update!,event:{...newerReference.reference!.update!.event,sessionType:'non-project'}}}}),'a revision cannot change its task type')
assert.ok(!validConfigSuggestion({...newerReference,reference:{...newerReference.reference!,sourceAttempt:0}}),'source attempts use the same positive identity as recorded task attempts')
const referenceStream:ContentStream={schema:1,items:[newerReference]}
assert.throws(()=>updateContentEvent(referenceStream,referenceConfig),'a source update cannot move backwards')
const conflictingReference=structuredClone(newerReference);conflictingReference.reference!.update!.event.connectors[0].name='同版本不同内容'
assert.throws(()=>updateContentEvent(referenceStream,conflictingReference),'a source revision cannot be reused for different content')
const refSaved=structuredClone(planSaved),refTask=refSaved.tasks.find((item:{id:string})=>item.id===approvalId),sourceTask=refSaved.tasks.find((item:{id:string})=>item.id!==approvalId)
assert.ok(sourceTask,'the fixture must include a separate source task');sourceTask.contentStream={schema:1,items:[sourceConfig]};const sourceBefore=structuredClone(sourceTask)
referenceConfig.reference!.sourceTaskId=sourceTask.id;referenceConfig.reference!.sourceAttempt=sourceTask.attempt
referenceConfig.reference!.update={sourceEventId:sourceConfig.id,revision:3,event:{...structuredClone(sourceConfig),connectors:[{...sourceConfig.connectors[0],name:'新修订'},sourceConfig.connectors[1]]}}
referenceConfig.reference!.receipt={submissionId:'rejected-1',sourceTaskId:sourceTask.id,sourceAttempt:sourceTask.attempt,sourceEventId:sourceConfig.id,revision:2,status:'rejected',command:{kind:'skip'},error:'模拟来源拒绝'}
assert.ok(!validConfigSuggestion({...referenceConfig,reference:{...referenceConfig.reference!,receipt:{...referenceConfig.reference!.receipt!,sourceTaskId:'other-source'}}}),'a receipt for another source task is rejected')
assert.ok(!validConfigSuggestion({...referenceConfig,reference:{...referenceConfig.reference!,receipt:{...referenceConfig.reference!.receipt!,sourceAttempt:sourceTask.attempt+1}}}),'a receipt for another source attempt is rejected')
assert.ok(!validConfigSuggestion({...referenceConfig,reference:{...referenceConfig.reference!,receipt:{...referenceConfig.reference!.receipt!,sourceEventId:'other-event'}}}),'a receipt for another source event is rejected')
refTask.status='succeeded';refTask.contentStream={schema:1,items:[referenceConfig,{id:'reference-answer',type:'answer'}]}
const refValues=new Map<string,string>(),refStore:StoragePort={getItem:key=>refValues.get(key)??null,setItem:(key,value)=>{refValues.set(key,value)}};refStore.setItem(STORAGE_KEY,JSON.stringify(refSaved))
const refModel=new DemoModel(refStore,()=>now,false,false),refAttempt=refModel.getSnapshot().tasks.find(item=>item.id===approvalId)!.attempt,expected=configReferenceExpectation(referenceConfig)!
const refView=presentConversation(refModel.getSnapshot(),approvalId).turns.find(turn=>turn.task.id===approvalId)!.contents.find(content=>content.kind==='config-suggestion')
assert.ok(refView?.kind==='config-suggestion'&&refView.actionable&&refView.event.connectors[0].name==='新修订'&&refView.event.error==='模拟来源拒绝','a rejected receipt displays the current source snapshot and remains retryable')
await assert.rejects(refModel.updateWorkCard(approvalId,refAttempt,'reference-card',{kind:'config-suggestion',childId:'reference-card',command:{kind:'skip'},expectedReference:{...expected,revision:2}}),'stale source revisions cannot submit')
await assert.rejects(refModel.updateWorkCard(approvalId,refAttempt+1,'reference-card',{kind:'config-suggestion',childId:'reference-card',command:{kind:'skip'},expectedReference:expected}),'stale task attempts cannot submit')
const decision={kind:'apply' as const,scope:'project' as const,connectors:[{uid:'connected',selected:true,accountIds:['b']},{uid:'missing',selected:false,accountIds:[]}],changeIds:['change-b']}
await refModel.updateWorkCard(approvalId,refAttempt,'reference-card',{kind:'config-suggestion',childId:'reference-card',command:decision,expectedReference:expected})
const refRecorded=refModel.getSnapshot().tasks.find(item=>item.id===approvalId)!.contentStream!.items[0]
assert.ok(refRecorded.type==='config-suggestion'&&refRecorded.status==='pending'&&refRecorded.reference?.receipt?.status==='submitted'&&refRecorded.reference.receipt.revision===3)
assert.deepEqual(refRecorded.reference?.receipt?.command,decision);assert.deepEqual(refModel.getSnapshot().tasks.find(item=>item.id===sourceTask.id),sourceBefore,'a local receipt never mutates its source task')
await assert.rejects(refModel.updateWorkCard(approvalId,refAttempt,'reference-card',{kind:'config-suggestion',childId:'reference-card',command:{kind:'skip'},expectedReference:expected}),'a submitted local receipt cannot be submitted twice')
refModel.dispose();const reloadedRefModel=new DemoModel(refStore,()=>now,false,false),reloadedRef=reloadedRefModel.getSnapshot().tasks.find(item=>item.id===approvalId)!.contentStream!.items[0]
assert.ok(reloadedRef.type==='config-suggestion'&&reloadedRef.reference?.receipt?.status==='submitted'&&!configSuggestionActionable(reloadedRef,false),'a submitted receipt stays read-only after reload');reloadedRefModel.dispose()
const browserEvent:BrowserChoiceEvent={id:'browser-choice',type:'browser-choice',requestId:'browser-request',status:'pending',owner:true,environment:'web',clients:[{id:'current',name:'当前浏览器',current:true,allowOtherClient:false},{id:'other',name:'其他浏览器',current:false,allowOtherClient:true},{id:'blocked',name:'未允许跨设备',current:false,allowOtherClient:false}]}
assert.ok(validBrowserChoice(browserEvent));assert.equal(browserChoiceState({...browserEvent,owner:false}),'owner-required');assert.equal(browserChoiceState({...browserEvent,readOnly:true}),'readonly');assert.equal(browserChoiceState({...browserEvent,clients:[]}),'no-browser')
assert.equal(browserChoiceState({...browserEvent,environment:'desktop',clients:[browserEvent.clients[0]]}),'cross-device')
assert.throws(()=>applyBrowserChoiceCommand(structuredClone(browserEvent),{kind:'select',clientId:'blocked'}),'cross-device access must be explicitly available')
assert.throws(()=>applyBrowserChoiceCommand(structuredClone(browserEvent),{kind:'select',clientId:'other',always:true}),'always applies only to the current browser')
assert.throws(()=>applyBrowserChoiceCommand({...structuredClone(browserEvent),environment:'desktop',clients:[{id:'current',name:'桌面浏览器',current:true,allowOtherClient:true}]},{kind:'select',clientId:'current',always:true}),'desktop selection does not change web authorization preferences')
const browserStream:ContentStream={schema:1,items:[browserEvent]};assert.throws(()=>updateContentEvent(browserStream,{...browserEvent,requestId:'other'}),'browser request identity cannot change')
const browserSaved=structuredClone(planSaved),browserTask=browserSaved.tasks.find((item:{id:string})=>item.id===approvalId);browserTask.status='succeeded';browserTask.contentStream={schema:1,items:[browserEvent,{id:'browser-answer',type:'answer'}]}
const browserValues=new Map<string,string>(),browserStore:StoragePort={getItem:key=>browserValues.get(key)??null,setItem:(key,value)=>{browserValues.set(key,value)}};browserStore.setItem(STORAGE_KEY,JSON.stringify(browserSaved))
const browserModel=new DemoModel(browserStore,()=>now,false,false),browserAttempt=browserModel.getSnapshot().tasks.find(item=>item.id===approvalId)!.attempt
await browserModel.updateWorkCard(approvalId,browserAttempt,'browser-choice',{kind:'browser-choice',childId:'browser-choice',command:{kind:'select',clientId:'current',always:true}})
const browserRecorded=browserModel.getSnapshot().tasks.find(item=>item.id===approvalId)!.contentStream!.items[0];assert.ok(browserRecorded.type==='browser-choice'&&browserRecorded.status==='selected'&&browserRecorded.selectedId==='current'&&browserRecorded.always)
await assert.rejects(browserModel.updateWorkCard(approvalId,browserAttempt,'browser-choice',{kind:'browser-choice',childId:'browser-choice',command:{kind:'skip'}}));browserModel.dispose()
const addonOutput:AddonOutput={kind:'addon',addonId:'addon-one',title:'插件资源',placement:'reply',widget:{id:'widget-one',addonId:'addon-one',resourceId:'resource-one'},resource:{id:'resource-one',addonId:'addon-one',content:'本地插件内容'}}
assert.ok(validAddonOutput(addonOutput));assert.equal(canOpenAddon({status:'succeeded',output:addonOutput}),true);assert.equal(canOpenAddon({status:'running',output:addonOutput}),false)
assert.equal(addonCardState('running',undefined,'running'),'loading');assert.equal(addonCardState('running',undefined,'stopped'),'stopped');assert.equal(addonCardState('succeeded','失败','completed'),'failed')
assert.equal(addonCardState('running','加载失败','running'),'failed','an explicit plugin error takes precedence over a running tool snapshot')
assert.equal(canOpenAddon({status:'succeeded',output:{...addonOutput,resource:{...addonOutput.resource!,addonId:'other'}}}),false,'foreign addon resources cannot be opened')
assert.equal(canOpenAddon({status:'succeeded',output:{...addonOutput,widget:{...addonOutput.widget!,resourceId:'other-resource'}}}),false,'a widget cannot open an unrelated resource')
assert.equal(canOpenAddon({status:'succeeded',output:{...addonOutput,readOnly:true}}),false,'a read-only snapshot does not expose a plugin action')
assert.equal(canOpenAddon({status:'succeeded',output:{...addonOutput,error:'加载失败'}}),false,'an addon error never exposes its resource')
const addonTool={id:'addon-reply',type:'tool',tool:'addon',title:'插件结果',status:'succeeded',output:addonOutput} as const,addonStream:ContentStream={schema:1,items:[addonTool]}
assert.throws(()=>updateContentEvent(addonStream,{...addonTool,output:{...addonOutput,widget:{...addonOutput.widget!,id:'other'}}}),'widget identity cannot change')
const addonSaved=structuredClone(planSaved),addonTask=addonSaved.tasks.find((item:{id:string})=>item.id===approvalId);addonTask.status='succeeded';addonTask.contentStream={schema:1,items:[addonTool,{...addonTool,id:'addon-foreign',output:{...addonOutput,resource:{...addonOutput.resource!,addonId:'other'}}},{id:'addon-answer',type:'answer'}]}
const addonValues=new Map<string,string>(),addonStore:StoragePort={getItem:key=>addonValues.get(key)??null,setItem:(key,value)=>{addonValues.set(key,value)}};addonStore.setItem(STORAGE_KEY,JSON.stringify(addonSaved))
const addonModel=new DemoModel(addonStore,()=>now,false,false),addonAttempt=addonModel.getSnapshot().tasks.find(item=>item.id===approvalId)!.attempt
assert.equal(toolDetail(addonModel.getSnapshot(),approvalId,{taskId:approvalId,attempt:addonAttempt,itemId:'addon-reply'})?.item.output?.kind,'addon','recorded addon resources resolve in their own workspace')
assert.equal(toolDetail(addonModel.getSnapshot(),approvalId,{taskId:approvalId,attempt:addonAttempt,itemId:'addon-foreign'}),undefined,'foreign addon resources cannot be selected')
assert.ok(presentConversation(addonModel.getSnapshot(),approvalId).turns.at(-1)!.contents.some(item=>item.kind==='addon-reply'&&item.eventId==='addon-reply'),'reply addon stays outside work groups in event order');addonModel.dispose()
const qualityEvent:QualityAdviceEvent={id:'quality',type:'quality-advice',suggestionId:'quality-request',source:'computer-use',status:'pending',owner:true,entitled:false}
assert.ok(validQualityAdvice(qualityEvent));assert.equal(qualityAdviceVisible({...qualityEvent,readOnly:true}),false)
assert.ok(validQualityAdvice({...qualityEvent,source:'webdev',upgradeBlocked:true}));assert.equal(validQualityAdvice({...qualityEvent,upgradeBlocked:true}),false,'a development subscription gate is not inferred for other sources')
assert.throws(()=>applyQualityAdviceCommand({...qualityEvent},{kind:'decide',decision:'accept'}),'an unavailable model cannot be simulated as selected')
assert.throws(()=>applyQualityAdviceCommand({...qualityEvent,owner:false},{kind:'decide',decision:'decline'}),'non-owners cannot decide')
const qualityStream:ContentStream={schema:1,items:[qualityEvent]};assert.throws(()=>updateContentEvent(qualityStream,{...qualityEvent,suggestionId:'other'}),'quality suggestion identity cannot change')
const qualitySaved=structuredClone(planSaved),qualityTask=qualitySaved.tasks.find((item:{id:string})=>item.id===approvalId);qualityTask.status='succeeded';qualityTask.contentStream={schema:1,items:[qualityEvent,{id:'quality-answer',type:'answer'}]}
const qualityValues=new Map<string,string>(),qualityStore:StoragePort={getItem:key=>qualityValues.get(key)??null,setItem:(key,value)=>{qualityValues.set(key,value)}};qualityStore.setItem(STORAGE_KEY,JSON.stringify(qualitySaved))
const qualityModel=new DemoModel(qualityStore,()=>now,false,false),qualityAttempt=qualityModel.getSnapshot().tasks.find(item=>item.id===approvalId)!.attempt
await qualityModel.updateWorkCard(approvalId,qualityAttempt,'quality',{kind:'quality-advice',childId:'quality',command:{kind:'decide',decision:'decline'}})
const qualityRecorded=qualityModel.getSnapshot().tasks.find(item=>item.id===approvalId)!.contentStream!.items[0];assert.ok(qualityRecorded.type==='quality-advice'&&qualityRecorded.status==='declined')
await assert.rejects(qualityModel.updateWorkCard(approvalId,qualityAttempt,'quality',{kind:'quality-advice',childId:'quality',command:{kind:'decide',decision:'decline'}}));qualityModel.dispose()
const browserSuggestion:BrowserSuggestionEvent={id:'browser-suggestion',type:'browser-suggestion',suggestionId:'suggestion-browser',connectorName:'本地浏览器',status:'not-enabled',domains:['example.test'],owner:true}
assert.ok(validBrowserSuggestion(browserSuggestion));assert.equal(browserSuggestionVisible(browserSuggestion,true),false)
assert.throws(()=>applyBrowserSuggestionCommand({...browserSuggestion,status:'not-installed'},{kind:'decide',decision:'enable'}),'a missing connector cannot be simulated as installed')
assert.throws(()=>applyBrowserSuggestionCommand({...browserSuggestion,owner:false},{kind:'decide',decision:'enable'}),'non-owners cannot enable a suggestion')
const suggestionStream:ContentStream={schema:1,items:[browserSuggestion]};assert.throws(()=>updateContentEvent(suggestionStream,{...browserSuggestion,suggestionId:'different'}),'browser suggestion identity cannot change')
const suggestionSaved=structuredClone(planSaved),suggestionTask=suggestionSaved.tasks.find((item:{id:string})=>item.id===approvalId);suggestionTask.status='succeeded';suggestionTask.contentStream={schema:1,items:[browserSuggestion,{id:'suggestion-answer',type:'answer'}]}
const suggestionValues=new Map<string,string>(),suggestionStore:StoragePort={getItem:key=>suggestionValues.get(key)??null,setItem:(key,value)=>{suggestionValues.set(key,value)}};suggestionStore.setItem(STORAGE_KEY,JSON.stringify(suggestionSaved))
const suggestionModel=new DemoModel(suggestionStore,()=>now,false,false),suggestionAttempt=suggestionModel.getSnapshot().tasks.find(item=>item.id===approvalId)!.attempt
await suggestionModel.updateWorkCard(approvalId,suggestionAttempt,'browser-suggestion',{kind:'browser-suggestion',childId:'browser-suggestion',command:{kind:'decide',decision:'enable'}})
const suggestionRecorded=suggestionModel.getSnapshot().tasks.find(item=>item.id===approvalId)!.contentStream!.items[0];assert.ok(suggestionRecorded.type==='browser-suggestion'&&suggestionRecorded.status==='not-enabled'&&suggestionRecorded.decision==='enable','mock action cannot alter the recorded connector state')
await assert.rejects(suggestionModel.updateWorkCard(approvalId,suggestionAttempt,'browser-suggestion',{kind:'browser-suggestion',childId:'browser-suggestion',command:{kind:'decide',decision:'enable'}}));suggestionModel.dispose()
const socialEvent:SocialSearchEvent={id:'social-search',type:'social-search',source:'creator-search',query:'旅行创作者',status:'succeeded',total:1,results:[{id:'creator-one',name:'示例创作者',contact:'creator@example.test',metrics:'1000 人关注'}]}
assert.ok(validSocialSearch(socialEvent));assert.equal(socialSearchState(socialEvent,'completed'),'ready');assert.equal(socialSearchState({...socialEvent,status:'running'},'stopped'),'stopped');assert.equal(socialSearchState({...socialEvent,error:'失败'},'running'),'failed')
assert.equal(validSocialSearch({...socialEvent,source:'instagram-hashtag'}),false,'only creator results expose a contact action')
assert.equal(validSocialSearch({...socialEvent,results:[socialEvent.results[0],socialEvent.results[0]],total:2}),false,'social result identities are unique')
const socialStream:ContentStream={schema:1,items:[socialEvent]};assert.throws(()=>updateContentEvent(socialStream,{...socialEvent,query:'其他查询'}),'social search identity cannot change')
const postEvent:SocialPostEvent={id:'social-post',type:'social-post',actionId:'social-action',postType:'post',username:'示例用户',caption:'模拟内容',media:[{id:'image-one',name:'image.png',size:1,type:'image/png'}],status:'draft',owner:true}
assert.ok(validSocialPost(postEvent));assert.throws(()=>applySocialPostCommand({...postEvent,readOnly:true},{kind:'simulate-publish'}),'read-only social drafts cannot be changed')
assert.throws(()=>applySocialPostCommand({...postEvent,media:[]},{kind:'simulate-publish'}),'a draft without media cannot be simulated as published')
assert.equal(validSocialPost({...postEvent,status:'simulated-published',permalink:'https://example.test/post'}),false,'a simulated decision cannot invent a published link')
const postStream:ContentStream={schema:1,items:[postEvent]};assert.throws(()=>updateContentEvent(postStream,{...postEvent,actionId:'other'}),'social draft action identity cannot change')
const postSaved=structuredClone(planSaved),postTask=postSaved.tasks.find((item:{id:string})=>item.id===approvalId);postTask.status='succeeded';postTask.contentStream={schema:1,items:[postEvent,{id:'post-answer',type:'answer'}]}
const postValues=new Map<string,string>(),postStore:StoragePort={getItem:key=>postValues.get(key)??null,setItem:(key,value)=>{postValues.set(key,value)}};postStore.setItem(STORAGE_KEY,JSON.stringify(postSaved))
const postModel=new DemoModel(postStore,()=>now,false,false),postAttempt=postModel.getSnapshot().tasks.find(item=>item.id===approvalId)!.attempt
await postModel.updateWorkCard(approvalId,postAttempt,'social-post',{kind:'social-post',childId:'social-post',command:{kind:'simulate-publish'}})
const postRecorded=postModel.getSnapshot().tasks.find(item=>item.id===approvalId)!.contentStream!.items[0];assert.ok(postRecorded.type==='social-post'&&postRecorded.status==='simulated-published'&&!postRecorded.permalink,'simulation must not claim a real published link')
await assert.rejects(postModel.updateWorkCard(approvalId,postAttempt,'social-post',{kind:'social-post',childId:'social-post',command:{kind:'simulate-publish'}}));postModel.dispose()
const marketingEvent:MarketingEvent={id:'marketing',type:'marketing',actionId:'ad-select',action:'get_ad_accounts',status:'succeeded',owner:true,selection:{accounts:[{id:'a',name:'账号 A'},{id:'b',name:'账号 B'}],selectedIds:['a'],confirmed:false},results:[]}
assert.ok(validMarketing(marketingEvent));assert.equal(marketingActionable(marketingEvent,[{type:'marketing',actionId:'later'}]),false,'a later marketing action closes the older account selection')
assert.throws(()=>applyMarketingCommand({...marketingEvent,readOnly:true},{kind:'confirm',selectedIds:['a']}),'read-only selections cannot be changed')
assert.throws(()=>applyMarketingCommand(structuredClone(marketingEvent),{kind:'confirm',selectedIds:['foreign']}),'selection cannot contain an unrecorded account')
assert.equal(marketingResultDetail('get_insights',{id:'stats',name:'广告',spend:'0',clicks:'12'}),'花费: 0 · 点击: 12')
const marketingStream:ContentStream={schema:1,items:[marketingEvent]};assert.throws(()=>updateContentEvent(marketingStream,{...marketingEvent,actionId:'other'}),'marketing operation identity cannot change')
const marketingSaved=structuredClone(planSaved),marketingTask=marketingSaved.tasks.find((item:{id:string})=>item.id===approvalId);marketingTask.status='succeeded';marketingTask.contentStream={schema:1,items:[marketingEvent,{id:'marketing-answer',type:'answer'}]}
const marketingValues=new Map<string,string>(),marketingStore:StoragePort={getItem:key=>marketingValues.get(key)??null,setItem:(key,value)=>{marketingValues.set(key,value)}};marketingStore.setItem(STORAGE_KEY,JSON.stringify(marketingSaved))
const marketingModel=new DemoModel(marketingStore,()=>now,false,false),marketingAttempt=marketingModel.getSnapshot().tasks.find(item=>item.id===approvalId)!.attempt
await marketingModel.updateWorkCard(approvalId,marketingAttempt,'marketing',{kind:'marketing',childId:'marketing',command:{kind:'confirm',selectedIds:['b']}})
const marketingRecorded=marketingModel.getSnapshot().tasks.find(item=>item.id===approvalId)!.contentStream!.items[0];assert.ok(marketingRecorded.type==='marketing'&&marketingRecorded.selection?.confirmed&&marketingRecorded.selection.selectedIds[0]==='b','only the local decision is recorded')
await assert.rejects(marketingModel.updateWorkCard(approvalId,marketingAttempt,'marketing',{kind:'marketing',childId:'marketing',command:{kind:'confirm',selectedIds:['a']}}));marketingModel.dispose()
const marketingModeEvent:MarketingModeEvent={id:'marketing-mode',type:'marketing-mode',requestId:'mode-one',createdAt:1000,status:'pending',owner:true,entitled:false}
assert.ok(validMarketingMode(marketingModeEvent));assert.equal(marketingModeRemaining(1000,6000),25);assert.equal(marketingModeRemaining(1000,32000),0)
assert.equal(marketingModeVisible(marketingModeEvent,[{type:'marketing-mode',requestId:'mode-two'}],false),false,'a newer mode request supersedes the previous card')
assert.throws(()=>applyMarketingModeCommand({...marketingModeEvent},{kind:'decide',mode:'max'}),'the mock cannot pretend a subscription exists')
assert.throws(()=>applyMarketingModeCommand({...marketingModeEvent,owner:false},{kind:'decide',mode:'speed'}),'a non-owner cannot decide the mode')
assert.equal(marketingModeVisible({...marketingModeEvent,readOnly:true},[],false),true,'read-only viewers can still see the suggestion')
const pausedMarketingMode={...marketingModeEvent};applyMarketingModeCommand(pausedMarketingMode,{kind:'end-countdown'});assert.equal(pausedMarketingMode.countdownEnded,true,'typing ends only the simulated countdown, not the pending choice')
const marketingModeStream:ContentStream={schema:1,items:[marketingModeEvent]};assert.throws(()=>updateContentEvent(marketingModeStream,{...marketingModeEvent,createdAt:1001}),'mode identity and countdown origin are stable')
assert.equal(deletion.cards[0].status,'confirmed')
const queueValues=new Map<string,string>(),queueStore:StoragePort={getItem:key=>queueValues.get(key)??null,setItem:(key,value)=>{queueValues.set(key,value)}}
const queueSeed=new DemoModel(queueStore,()=>now,false,false),queueId=await queueSeed.create('本地模拟排队');queueSeed.dispose()
const queueSaved=JSON.parse(queueValues.get(STORAGE_KEY)!),queueTask=queueSaved.tasks.find((item:{id:string})=>item.id===queueId)
queueTask.status='running';queueTask.answer.text='';queueTask.answer.deliveryKind='progress';queueTask.contentStream={schema:1,items:[{id:queueQuestion.id,type:'question',question:queueQuestion}]}
const collision=structuredClone(queueSaved),collisionTask=collision.tasks.find((item:{id:string})=>item.id===queueId)
collisionTask.contentStream.items.push({id:queueQuestion.id+':queue-cancelled',type:'chat',text:'已有记录'})
const collisionStore:StoragePort={getItem:()=>JSON.stringify(collision),setItem:()=>{throw new Error('unexpected write')}}
const collisionModel=new DemoModel(collisionStore,()=>now,false,false)
await assert.rejects(collisionModel.answerQuestion(queueId,queueQuestion.id,['cancel'],''),'a colliding cancellation identity must not overwrite an earlier event')
assert.equal(collisionModel.getSnapshot().tasks.find(item=>item.id===queueId)?.status,'running')
collisionModel.dispose()
const queueMachine=queueSaved.machines.find((machine:{id:string})=>machine.id===queueTask.machineId);queueMachine.connected=false
queueStore.setItem(STORAGE_KEY,JSON.stringify(queueSaved))
const queueModel=new DemoModel(queueStore,()=>now,false,false)
await assert.rejects(queueModel.answerQuestion(queueId,queueQuestion.id,['lite'],''),'switching still checks the simulated execution environment')
assert.equal(waitingForAnswer(queueModel.getSnapshot().tasks.find(item=>item.id===queueId)!),true)
await queueModel.answerQuestion(queueId,queueQuestion.id,['cancel'],'')
const queueStopped=queueModel.getSnapshot().tasks.find(item=>item.id===queueId)!
assert.equal(queueStopped.status,'cancelled','canceling a queue does not require an available environment')
assert.equal(queueStopped.contentStream?.items.at(-1)?.type,'queue-cancelled','canceling records an independent queue message')
queueModel.dispose()
const stored=JSON.parse(storage.getItem(STORAGE_KEY)!)
stored.tasks.find((item:{id:string})=>item.id===free).contentStream.items.find((item:{type:string})=>item.type==='question').question.response.selected=['invalid']
storage.setItem(STORAGE_KEY,JSON.stringify(stored))
assert.throws(()=>new DemoModel(storage,()=>now,false,false),'malformed persisted answers must fail validation')
model.dispose()
console.log('PASS recoverable inline questions, validated and idempotent answers, stable message order, independent pauses, tool scope/retry isolation and conversation resource families')
