import assert from 'node:assert/strict'
import {DemoModel,STORAGE_KEY,type StoragePort} from '../packages/demo/model'
import {updateContentEvent} from '../packages/demo/conversation/content-stream'
import {attemptViews} from '../packages/demo/conversation/attempts'
import {toolDetail,toolRecords} from '../packages/demo/conversation/tool-detail'
import {workspaceResource} from '../packages/demo/conversation/workspace-resources'
import {projectIntegrationState,projectIntegrationTitle,validProjectIntegration,type ProjectIntegrationEvent} from '../packages/demo/conversation/project-integration'

const shop:ProjectIntegrationEvent={id:'shop',type:'project-integration',integrationId:'shop-id',provider:'shopify',status:'available',shopifySource:'development',owner:true}
const stripe:ProjectIntegrationEvent={id:'stripe',type:'project-integration',integrationId:'stripe-id',provider:'stripe',status:'available',owner:true}
assert.equal(validProjectIntegration(shop),true);assert.equal(validProjectIntegration(stripe),true)
assert.equal(validProjectIntegration({...shop,shopifySource:'oauth'}),false,'OAuth does not fabricate a claimable development store')
assert.equal(validProjectIntegration({...stripe,status:'connected'}),false)
assert.equal(validProjectIntegration({...stripe,status:'error',error:'模拟失败'}),true)
assert.equal(validProjectIntegration({...stripe,status:'available',error:'错误'}),false)
assert.equal(validProjectIntegration({...stripe,status:'expired',expiresAt:8640000000000001}),false,'an invalid recorded date cannot break the reader')
assert.equal(validProjectIntegration({...stripe,simulation:'claimed',status:'expired'}),false)
const stream={schema:1 as const,items:[shop]}
assert.throws(()=>updateContentEvent(stream,{...shop,provider:'stripe',shopifySource:undefined}),'provider identity remains stable')
const values=new Map<string,string>(),storage:StoragePort={getItem:key=>values.get(key)??null,setItem:(key,value)=>{values.set(key,value)}}
let now=1000
const initial=new DemoModel(storage,()=>now,false,false),id=await initial.create('本地项目集成测试','developer','workstation')
now+=9000;initial.advance()
const saved=JSON.parse(values.get(STORAGE_KEY)!),task=saved.tasks.find((item:{id:string})=>item.id===id)
delete task.workTrace;delete task.question;task.answer='本地演示完成';task.answerDeliveryKind='result';task.contentStream={schema:1,items:[shop,stripe,{id:'answer',type:'answer'}]}
values.set(STORAGE_KEY,JSON.stringify(saved));initial.dispose()
const model=new DemoModel(storage,()=>now,false,false)
const selection={taskId:id,attempt:1,itemId:'stripe'}
assert.ok(toolRecords(model.getSnapshot(),id).some(item=>item.itemId==='stripe'),'integration details use the shared work history')
assert.equal(toolDetail(model.getSnapshot(),id,selection)?.projectIntegration?.provider,'stripe')
assert.ok(workspaceResource(model.getSnapshot(),id,{kind:'tool',selection})?.id.startsWith('project-integration:'),'the workspace tab has its own stable identity')
await assert.rejects(model.updateWorkCard(id,1,'shop',{kind:'project-integration',childId:'stripe',command:{kind:'simulate-claim'}}))
await assert.rejects(model.updateWorkCard(id,2,'shop',{kind:'project-integration',childId:'shop',command:{kind:'simulate-claim'}}))
await model.updateWorkCard(id,1,'shop',{kind:'project-integration',childId:'shop',command:{kind:'simulate-claim'}})
const result=model.getSnapshot().tasks.find(item=>item.id===id)!.contentStream!.items.find(item=>item.id==='shop') as ProjectIntegrationEvent
assert.equal(result.status,'available','the source status remains a recorded fact');assert.equal(projectIntegrationState(result),'simulated-claimed')
assert.ok(projectIntegrationTitle(result).includes('模拟认领'))
await assert.rejects(model.updateWorkCard(id,1,'shop',{kind:'project-integration',childId:'shop',command:{kind:'simulate-claim'}}))
const reloaded=new DemoModel(storage,()=>now,false,false)
assert.equal((reloaded.getSnapshot().tasks.find(item=>item.id===id)!.contentStream!.items.find(item=>item.id==='shop') as ProjectIntegrationEvent).simulation,'claimed')
await reloaded.retry(id)
assert.ok(attemptViews(reloaded.getSnapshot().tasks.find(item=>item.id===id)!)[0].trace.some(item=>item.title.includes('模拟认领 Shopify')),'an archived attempt retains its project integration summary')
assert.equal(toolDetail(reloaded.getSnapshot(),id,selection)?.projectIntegration?.readOnly,true,'a historical attempt opens as read-only')
const readonly=structuredClone(saved);readonly.tasks.find((item:{id:string})=>item.id===id).contentStream.items[1].readOnly=true
const readonlyModel=new DemoModel({getItem:()=>JSON.stringify(readonly),setItem:()=>{}},()=>now,false,false)
await assert.rejects(readonlyModel.updateWorkCard(id,1,'stripe',{kind:'project-integration',childId:'stripe',command:{kind:'simulate-claim'}}))
for(const instance of [model,reloaded,readonlyModel])instance.dispose()
console.log('PASS project integration: provider states, explicit mock claim, identity, read-only and refresh')
