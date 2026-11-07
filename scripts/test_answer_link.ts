import assert from 'node:assert/strict'
import {DemoModel,STORAGE_KEY,type StoragePort} from '../packages/demo/model'
import {answerDisplayBlocks} from '../packages/demo/conversation/answer-blocks'
import {answerLinkLabel,answerLinkStatusBadge,answerLinkView,applyAnswerLinkCommand,validAnswerLink,type AnswerLink} from '../packages/demo/conversation/answer-link'
import {messageSource} from '../packages/demo/conversation/message-text'
import {answerLinkDetail} from '../packages/demo/conversation/answer-link-reader'
import {conversationResources} from '../packages/demo/conversation/tool-detail'
import {workspaceResource} from '../packages/demo/conversation/workspace-resources'

const sandbox:AnswerLink={kind:'sandbox',title:'临时示例',url:'https://example.com/sandbox',status:'sleep',simulated:true}
const space:AnswerLink={kind:'space',title:'空间示例',url:'https://example.com/space',status:'visible',simulated:true}
const deploy:AnswerLink={kind:'deploy',title:'部署示例',url:'https://example.com/deploy',status:'unpublished',visibility:'invisible',simulated:true}
assert.equal(validAnswerLink(sandbox),true)
assert.equal(validAnswerLink({...sandbox,url:'javascript:alert(1)'}),false)
assert.equal(validAnswerLink({...sandbox,url:'https://user:password@example.com'}),false)
assert.equal(validAnswerLink({...space,status:'sleep'}),false)
assert.equal(validAnswerLink({...sandbox,published:true}),false,'publication metadata belongs only to space links')
assert.equal(validAnswerLink({...space,published:true,auditStatus:'pending'}),true)
assert.equal(validAnswerLink({...space,auditStatus:'unknown'}),false)
const screenshot='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jM1sAAAAASUVORK5CYII='
assert.equal(validAnswerLink({...deploy,preview:{status:'ready',image:screenshot}}),true)
assert.equal(validAnswerLink({...deploy,preview:{status:'loading'}}),true)
assert.equal(validAnswerLink({...deploy,preview:{status:'error'}}),true)
assert.equal(validAnswerLink({...deploy,editable:true}),true,'a recorded deploy card can expose local edit mode')
assert.equal(validAnswerLink({...sandbox,editable:true}),false,'edit mode belongs only to deploy cards')
assert.equal(validAnswerLink({...deploy,preview:{status:'ready',image:'https://example.com/image.png'}}),false,'remote screenshots are never loaded')
assert.equal(validAnswerLink({...deploy,preview:{status:'loading',image:screenshot}}),false,'loading cannot claim a completed screenshot')
assert.equal(validAnswerLink({...space,preview:{status:'ready',image:screenshot}}),false,'deployment screenshots cannot attach to another link type')

assert.equal(answerLinkStatusBadge(sandbox),'answerLinkBadgeSleeping')
assert.equal(answerLinkStatusBadge({...sandbox,status:'active'}),'answerLinkBadgeTemporary')
assert.equal(answerLinkStatusBadge({...sandbox,status:'unavailable'}),'answerLinkBadgeUnavailable')
assert.equal(answerLinkStatusBadge(space),'answerLinkBadgePublic')
assert.equal(answerLinkStatusBadge({...space,published:true,auditStatus:'pending'}),'answerLinkBadgePending')
assert.equal(answerLinkStatusBadge({...space,published:true,auditStatus:'approved'}),'answerLinkBadgePublished')
assert.equal(answerLinkStatusBadge({...space,status:'invisible'}),'answerLinkBadgeUnavailable')
assert.equal(answerLinkStatusBadge({...space,status:'banned'}),'answerLinkBadgeBlocked')
assert.equal(answerLinkStatusBadge({...deploy,status:'banned'}),'answerLinkBadgeBlocked')
assert.equal(answerLinkStatusBadge(deploy),undefined,'unpublished deployment has no fabricated badge')
const pending:AnswerLink={...space,published:true,auditStatus:'pending'},rejected:AnswerLink={...space,published:true,auditStatus:'rejected'}
assert.equal(answerLinkView(pending,true).canMakePrivate,false,'pending review does not offer making a space private')
assert.throws(()=>applyAnswerLinkCommand(pending,'make-private'),'the action guard also rejects a stale or forged pending-review action')
assert.equal(answerLinkView(rejected,true).canMakePrivate,true);applyAnswerLinkCommand(rejected,'make-private');assert.equal(rejected.status,'invisible')
assert.equal(answerLinkLabel(deploy),'私有网页')
assert.equal(answerLinkView(sandbox,true).primary,'wake')
assert.equal(answerLinkView(sandbox,false).primary,undefined)
assert.equal(answerLinkView({...space,simulated:undefined},true).canMakePrivate,false,'real links never receive simulated mutations')
assert.equal(answerLinkView({...deploy,status:'published',visibility:'visible',editable:true},true).canEdit,true,'published editable deploy cards expose edit mode')
assert.equal(answerLinkView({...deploy,status:'unpublished',editable:true},true).canEdit,false,'unpublished cards publish before editing')
assert.equal(answerLinkView({...deploy,status:'published',visibility:'visible',editable:true},false).canEdit,false,'read-only answers cannot enter edit mode')
const values=new Map<string,string>(),storage:StoragePort={getItem:key=>values.get(key)??null,setItem:(key,value)=>{values.set(key,value)}}
let now=1000
const initial=new DemoModel(storage,()=>now,false,false),id=await initial.create('链接组件本地测试','developer','workstation')
now+=9000;initial.advance()
const saved=JSON.parse(values.get(STORAGE_KEY)!),task=saved.tasks.find((item:{id:string})=>item.id===id)
task.contentStream={schema:1,items:[{id:'answer-event',type:'answer'}]}
task.answer.contents={schema:1,blocks:[{id:'before',type:'text',value:'说明'},{id:'temporary',type:'link',link:sandbox},{id:'space',type:'link',link:space},{id:'deploy',type:'link',link:deploy},{id:'after',type:'text',value:'结束'}]}
values.set(STORAGE_KEY,JSON.stringify(saved));initial.dispose()
const model=new DemoModel(storage,()=>now,false,false),current=()=>model.getSnapshot().tasks.find(item=>item.id===id)!
assert.deepEqual(answerDisplayBlocks(current().answer.contents!.blocks).map(block=>block.id),['before','temporary','space','deploy','after'],'link cards preserve recorded order')
assert.ok(messageSource(current(),'assistant')?.includes('临时示例'),'copy and search retain a link title')
const selection={taskId:id,attempt:1,itemId:'deploy'}
assert.equal(answerLinkDetail(model.getSnapshot(),id,selection)?.link.title,'部署示例')
assert.equal(conversationResources(model.getSnapshot(),id).links.find(item=>item.blockId==='deploy')?.actionEventId,'answer-event','the file menu resolves the exact answer event')
const ambiguous=structuredClone(model.getSnapshot()),ambiguousTask=ambiguous.tasks.find(item=>item.id===id)!
ambiguousTask.contentStream!.items.push({id:'another-answer',type:'answer'})
assert.equal(conversationResources(ambiguous,id).links.find(item=>item.blockId==='deploy')?.actionEventId,undefined,'several answer events do not invent a mutation target')
assert.equal(answerLinkDetail(model.getSnapshot(),id,{...selection,itemId:'missing'}),undefined)
assert.equal(workspaceResource(model.getSnapshot(),id,{kind:'link',selection})?.label,'部署示例','the workspace tab belongs to the recorded link')
await model.updateWorkCard(id,1,'answer-event',{kind:'answer-link',childId:'temporary',command:'wake'})
assert.equal((current().answer.contents!.blocks[1] as {link:{status:string}}).link.status,'active')
await model.updateWorkCard(id,1,'answer-event',{kind:'answer-link',childId:'space',command:'make-private'})
await assert.rejects(model.updateWorkCard(id,1,'answer-event',{kind:'answer-link',childId:'space',command:'make-private'}),'stale actions cannot apply twice')
await model.updateWorkCard(id,1,'answer-event',{kind:'answer-link',childId:'deploy',command:'publish'})
await assert.rejects(model.updateWorkCard(id,2,'answer-event',{kind:'answer-link',childId:'deploy',command:'make-public'}),'actions remain bound to the recorded attempt')
const reloaded=new DemoModel(storage,()=>now,false,false)
assert.equal((reloaded.getSnapshot().tasks.find(item=>item.id===id)!.answer.contents!.blocks[2] as {link:{status:string}}).link.status,'invisible','mock state persists locally')
const readonly=JSON.parse(values.get(STORAGE_KEY)!);readonly.tasks.find((item:{id:string})=>item.id===id).contentStream.items[0].readOnly=true
const readOnlyModel=new DemoModel({getItem:()=>JSON.stringify(readonly),setItem:()=>{}},()=>now,false,false)
await assert.rejects(readOnlyModel.updateWorkCard(id,1,'answer-event',{kind:'answer-link',childId:'space',command:'make-public'}),'read-only answers cannot change a card')
assert.equal(conversationResources(readOnlyModel.getSnapshot(),id).links.find(item=>item.blockId==='space')?.actionEventId,undefined,'read-only answer records have no file-menu mutation target')
model.dispose();reloaded.dispose();readOnlyModel.dispose()
console.log('PASS answer links: validation, recorded order, local states, read-only and attempt boundaries')
