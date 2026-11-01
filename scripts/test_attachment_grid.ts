import assert from 'node:assert/strict'
import {chatFileId,localFile,rememberFiles} from '../packages/demo/browser/local-files'
import {readChatFilesPartial} from '../packages/demo/browser/files'
import {messageAttachments} from '../packages/demo/conversation/attachment-grid'
import type {ChatAttachment} from '../packages/demo/attachments'
import {attachmentReady,attachmentUploadLabel,MAX_CHAT_FILE_SIZE,sameAttachment,skillRecordingPresentation,validateAttachments,validateReadyAttachments} from '../packages/demo/attachments'
import {voiceTime} from '../packages/demo/conversation/voice-message'
import {DemoModel} from '../packages/demo/model'

const file=(id:string,type:string):ChatAttachment=>({id,name:id,size:1,type})
const records=[...Array.from({length:9},(_,index)=>file('image-'+index,'image/png')),...Array.from({length:4},(_,index)=>file('doc-'+index,'text/plain')),file('video','video/mp4')]
const compact=messageAttachments(records,true,false)
assert.equal(compact.mediaColumns,4)
assert.equal(compact.media.length,4)
assert.equal(compact.media[0].id,'video','video and image presentation follows the recorded component order')
assert.equal(compact.hiddenMedia,6)
assert.equal(compact.files.length,3)
assert.equal(compact.hiddenFiles,1)
const expanded=messageAttachments(records,true,true)
assert.equal(expanded.media.length,10);assert.equal(expanded.files.length,4)
const desktop=messageAttachments(records,false,false)
assert.equal(desktop.mediaColumns,6);assert.equal(desktop.hiddenMedia,0);assert.equal(desktop.hiddenFiles,0)
const html={...file('preview.html','text/html'),name:'preview.html'}
const single=messageAttachments([html,file('notes.txt','text/plain')],true,false)
assert.equal(single.html?.id,html.id,'one HTML attachment receives the inline preview')
assert.deepEqual(single.files.map(item=>item.id),['notes.txt'],'the preview is not duplicated in the generic files')
const multi=messageAttachments([html,{...html,id:'second',name:'second.html'}],true,false)
assert.equal(multi.html,undefined,'several HTML files do not invent a primary preview')
assert.equal(multi.files.length,2)
const voice={...file('voice.wav','audio/wav'),voice:true as const},audio=file('music.wav','audio/wav')
validateAttachments([voice,audio])
const voiceView=messageAttachments([voice,audio],true,false)
assert.deepEqual(voiceView.voices.map(item=>item.id),['voice.wav'],'only explicitly marked voice is grouped as speech')
assert.deepEqual(voiceView.files.map(item=>item.id),['music.wav'],'ordinary audio remains a file card')
assert.equal(sameAttachment(voice,{...voice,voice:undefined}),true,'voice presentation does not change the identity of the same file')
assert.throws(()=>validateAttachments([{...voice,type:'image/png'}]),'voice records must contain audio')
const uploading={...file('pending.png','image/png'),upload:{status:'uploading' as const,progress:42}},failed={...voice,size:MAX_CHAT_FILE_SIZE+1,upload:{status:'error' as const,error:'文件过大'}}
validateAttachments([uploading,failed])
const pendingView=messageAttachments([uploading,failed],true,false)
assert.deepEqual(pendingView.files.map(item=>item.id),['pending.png','voice.wav'],'unfinished media use the file status card')
assert.equal(pendingView.media.length+pendingView.voices.length,0,'unfinished media cannot be treated as playable')
assert.equal(attachmentUploadLabel(uploading),'上传中 · 42%');assert.equal(attachmentUploadLabel(failed),'文件过大')
assert.throws(()=>validateReadyAttachments([uploading]),/上传中或上传失败/,'an unfinished file cannot be submitted')
assert.throws(()=>validateReadyAttachments([failed]),/上传中或上传失败/,'a failed oversized file cannot be submitted')
assert.throws(()=>validateAttachments([{...uploading,upload:{status:'uploading',progress:101}}]),'invalid progress is rejected')
assert.equal(sameAttachment(uploading,{...uploading,upload:undefined}),true,'upload status changes do not change the underlying file identity')
const values=new Map<string,string>(),model=new DemoModel({getItem:key=>values.get(key)??null,setItem:(key,value)=>{values.set(key,value)}},()=>100000,false)
await assert.rejects(model.create('查看附件','developer','workstation',false,undefined,[uploading]),/上传中或上传失败/,'submission cannot bypass the incomplete-upload guard')
model.dispose()
assert.deepEqual([voiceTime(NaN),voiceTime(0),voiceTime(9),voiceTime(65)],['0:00','0:00','0:09','1:05'])
const raw=new File(['one'],'identity.png',{type:'image/png',lastModified:42})
rememberFiles([raw])
const attachment={id:chatFileId(raw),name:raw.name,size:raw.size,type:raw.type}
assert.equal(localFile(attachment),raw)
assert.equal(localFile({...attachment,upload:{status:'uploading'}}),undefined,'tab-local bytes are not exposed while upload is incomplete')
assert.equal(localFile({...attachment,size:99}),undefined,'a reused ID must not resolve to another file')
assert.equal(localFile({...attachment,type:'image/jpeg'}),undefined)
const otherRaw=new File(['two'],'identity.png',{type:'image/png',lastModified:42})
const otherBatch=await readChatFilesPartial([otherRaw])
assert.notEqual(otherBatch.files[0].id,attachment.id,'matching metadata across tasks must not reuse the first file identity')
assert.equal(localFile(attachment),raw,'the earlier task keeps its own file')
assert.equal(localFile(otherBatch.files[0]),otherRaw,'the later task opens its own file')
const duplicateRaw=new File(['one'],'identity.png',{type:'image/png',lastModified:42})
const duplicateBatch=await readChatFilesPartial([duplicateRaw],[attachment])
assert.equal(duplicateBatch.files.length,1,'reselecting the same metadata within one composer stays deduplicated')
const legacyAttachment={...attachment,id:'identity.png:3:42'}
assert.equal((await readChatFilesPartial([duplicateRaw],[legacyAttachment])).files.length,1,'old metadata IDs still deduplicate')
const longNameRaw=new File(['one'],'a'.repeat(250)+'.png',{type:'image/png',lastModified:42})
assert.ok(chatFileId(longNameRaw).length<=200,'long supported filenames cannot exceed the tool resource ID limit')
const recordingPending:ChatAttachment={id:'recording-a',name:'recording.zip',size:0,type:'application/zip',recording:{recordingId:'a',state:'processing'}}
const recordingComplete:ChatAttachment={...recordingPending,recording:{recordingId:'a',state:'completed',workflowName:'示例流程',durationMs:3661000,actionCount:3,screenshotCount:2}}
validateAttachments([recordingPending]);validateReadyAttachments([recordingComplete])
assert.equal(attachmentReady(recordingPending),false);assert.throws(()=>validateReadyAttachments([recordingPending]),/录制尚未处理完成/)
assert.equal(sameAttachment(recordingPending,recordingComplete),true,'recording state transitions retain the same identity')
assert.equal(sameAttachment(recordingComplete,{...recordingComplete,recording:{...recordingComplete.recording!,recordingId:'other'}}),false,'different recordings do not resolve as the same file')
assert.equal(skillRecordingPresentation(recordingPending)?.title,'技能录制 · 正在处理')
assert.equal(skillRecordingPresentation(recordingComplete)?.subtitle,'1:01:01 · 3 个操作 · 2 张截图')
assert.equal(skillRecordingPresentation({...recordingComplete,recording:undefined,name:'workflow-recording-12345678-1234-1234-1234-123456789abc.zip'})?.state,'legacy')
assert.throws(()=>validateAttachments([{...recordingComplete,recording:{...recordingComplete.recording!,state:'completed',workflowName:'示例',durationMs:1,actionCount:-1,screenshotCount:0}}]),'recording counters cannot be negative')
console.log('PASS message attachments: responsive media limits, file expansion and local identity')
const plan:ChatAttachment={id:'user-plan',name:'计划.md',size:4,type:'text/markdown',excerpt:'plan',reconstructedText:true,userPlan:{createdAt:1000}}
validateReadyAttachments([plan])
assert.equal(messageAttachments([plan,file('notes','text/plain')],false,false,true).files.some(item=>item.id==='user-plan'),false,'ready plan attachments are displayed in their dedicated message slot')
assert.equal(messageAttachments([plan],false,false,false).files[0].id,'user-plan','other authors retain ordinary attachment presentation')
const uploadingPlan:ChatAttachment={...plan,upload:{status:'uploading',progress:10}}
assert.equal(messageAttachments([uploadingPlan],false,false,true).files[0].id,'user-plan','an unfinished plan remains an upload status card')
assert.equal(sameAttachment(plan,{...plan,userPlan:undefined}),true,'presentation metadata does not change file identity')
assert.throws(()=>validateAttachments([{...plan,name:'计划.txt'}]),'plan attachments must be Markdown files')
assert.throws(()=>validateAttachments([{...plan,userPlan:{createdAt:-1}}]),'invalid plan timestamps are rejected')
console.log('PASS user plan attachment classification, upload state and file identity')
