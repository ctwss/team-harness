import assert from 'node:assert/strict'
import {inlinePartText,validMessageInlineContents,type MessageInlineContents} from '../packages/demo/conversation/message-inline'
import {inlineMessageNodes} from '../packages/demo/conversation/message-inline-render'
import type {MarkdownNode} from '../packages/demo/markdown'
import {appendInlinePrompt,canvasMarkToken,materializeCanvasMarks,validCanvasDraftMarks,type CanvasDraftMark} from '../packages/demo/conversation/canvas-mark'
import {addCanvasMark,consumeSubmission,readComposers,restoreCanvasMarksFromEditor,restoreSubmission,submissionSnapshot} from '../packages/demo/browser/composers'
import {DemoModel,STORAGE_KEY} from '../packages/demo/model'
const image='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII='
const annotation={kind:'image-annotation' as const,id:'mark-1',name:'票据标注',image,markedImage:image,index:1,bounds:{x:1,y:2,width:20,height:30,imageWidth:100,imageHeight:100},simulated:true as const}
const contents:MessageInlineContents={schema:1,parts:[{kind:'text',text:'查看 '},annotation,{kind:'text',text:' 的内容'}]},plain=contents.parts.map(inlinePartText).join('')
assert.equal(validMessageInlineContents(contents,plain),true)
for(const invalid of [{...annotation,image:'https://example.invalid/image.png'},{...annotation,markedImage:'data:image/svg+xml;base64,PHN2Zz4='},{...annotation,index:0},{...annotation,bounds:{...annotation.bounds,x:90}},{...annotation,bounds:{...annotation.bounds,width:0}},{...annotation,simulated:false}])assert.equal(validMessageInlineContents({schema:1,parts:[invalid]},invalid.name),false,'invalid source or bounds must not be restored')
const result=inlineMessageNodes(plain,contents),flatten=(nodes:MarkdownNode[]):MarkdownNode[]=>nodes.flatMap(node=>[node,...flatten(node.children)])
assert.equal(flatten(result.nodes).filter(node=>node.tag==='inline').length,1)
assert.deepEqual(result.tags,[annotation])
const mark:CanvasDraftMark={canvasScope:'["conversation","task",1,"images"]',imageId:'image-1',kind:'selection',x:.1,y:.2,width:.2,height:.3,tag:annotation}
assert.equal(validCanvasDraftMarks([mark]),true)
const token=canvasMarkToken(mark),draft='  请查看 '+token+' 的金额  ',materialized=materializeCanvasMarks(draft,[mark])
assert.equal(materialized.prompt,'请查看 票据标注 的金额');assert.deepEqual(materialized.inlineContents?.parts,[{kind:'text',text:'请查看 '},annotation,{kind:'text',text:' 的金额'}])
assert.equal(validMessageInlineContents(appendInlinePrompt(materialized.inlineContents,materialized.prompt,materialized.prompt+'\n\n额外要求'),materialized.prompt+'\n\n额外要求'),true)
assert.throws(()=>materializeCanvasMarks(token,[]),'a missing mark cannot be sent as a fabricated reference')
assert.throws(()=>materializeCanvasMarks(token+' '+token,[mark]),'a canvas mark cannot be duplicated in the same message')
assert.equal(validCanvasDraftMarks([{...mark,x:.9}]),false,'mark regions cannot exceed the original image')
const values=new Map<string,string>(),storage={getItem:(key:string)=>values.get(key)??null,setItem:(key:string,value:string)=>{values.set(key,value)}}
const model=new DemoModel(storage,()=>100000,false,false),root=await model.create('本地图片会话','developer','workstation')
const scoped={...mark,canvasScope:JSON.stringify([root,root,1,'images'])},scopedToken=canvasMarkToken(scoped)
const composer=addCanvasMark({draft:'请看 ',attachments:[]},'请看 '+scopedToken,scoped),submitted=submissionSnapshot(composer)
assert.deepEqual(submissionSnapshot({...composer,draft:'文本'}).canvasMarks,[],'a known marked draft retains its validation boundary even after all marks are removed')
const replacement={...scoped,tag:{...scoped.tag,id:'mark-2',index:2}},replacementDraft='请看 '+canvasMarkToken(replacement)
const changed=addCanvasMark({...composer,draft:'请看 '},replacementDraft,replacement)
const undoDraft='请看 '+scopedToken,recovered=restoreCanvasMarksFromEditor({...changed,draft:undoDraft},undoDraft,[scoped])
assert.deepEqual(recovered.canvasMarks,[scoped],'undo restores a replaced mark and its original image data')
assert.throws(()=>restoreCanvasMarksFromEditor(changed,undoDraft,[scoped]),'stale editor updates cannot alter a newer draft')
const remaining=consumeSubmission(composer,submitted)
assert.equal(remaining.draft,'');assert.deepEqual(remaining.canvasMarks,[])
assert.deepEqual(restoreSubmission({...remaining,failed:submitted}).canvasMarks,[scoped],'failed submissions restore their image reference')
storage.setItem('composers',JSON.stringify({[root]:composer}));assert.deepEqual(readComposers(storage,'composers')[root].canvasMarks,[scoped])
await assert.rejects(()=>model.queue(root,'请看 '+scopedToken,'developer','workstation',[],undefined,[],'auto',[{...scoped,canvasScope:JSON.stringify(['other',root,1,'images'])}]),'marks from another conversation cannot be sent')
const queueId=await model.queue(root,submitted.draft,'developer','workstation',[],undefined,[],'auto',submitted.canvasMarks)
const saved=structuredClone(model.getSnapshot()),queued=saved.queuedTurns?.find(item=>item.id===queueId)
assert.ok(queued?.inlineContents);assert.equal(queued?.prompt,'请看 票据标注');assert.equal(queued?.draft,submitted.draft)
const corrupt=structuredClone(saved);corrupt.queuedTurns!.find(item=>item.id===queueId)!.prompt='不一致';storage.setItem(STORAGE_KEY,JSON.stringify(corrupt))
assert.throws(()=>new DemoModel(storage,()=>100000,false,false),'queued rich content must match its editable draft')
storage.setItem(STORAGE_KEY,JSON.stringify(saved));const restoredModel=new DemoModel(storage,()=>100000,false,false)
assert.equal(await restoredModel.sendQueuedNow(queueId),true);const sent=restoredModel.getSnapshot().tasks.find(item=>item.parentTaskId===root)
assert.deepEqual(sent?.inlineContents?.parts,[{kind:'text',text:'请看 '},annotation]);assert.equal(sent?.prompt,'请看 票据标注')
await restoredModel.stop(sent!.id)
const next=await restoredModel.converse(root,submitted.draft,'developer','workstation',[],undefined,[],'auto',undefined,undefined,submitted.canvasMarks)
assert.deepEqual(restoredModel.getSnapshot().tasks.find(item=>item.id===next)?.inlineContents?.parts,[{kind:'text',text:'请看 '},annotation])
model.dispose();restoredModel.dispose()
console.log('PASS local canvas mark draft, scope, queued recovery and persisted message identity')
