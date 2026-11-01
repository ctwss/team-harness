import {seed} from './fixtures/base-snapshot'
import assert from 'node:assert/strict'
import {DemoModel,STORAGE_KEY} from '../packages/demo/model'
import {suggestedConnector,readCapabilitySection} from '../packages/demo/capabilities'
import {connectorEntries,filterConnectorEntries,validateConnectorInput,enabledConnections} from '../packages/demo/connectors'
let raw:string|null=null,now=10000
const storage={getItem:()=>raw,setItem:(_key:string,value:string)=>{raw=value}}
const model=new DemoModel(storage,()=>now,false,false)
const github=await model.addAppConnection({definitionId:'github'})
assert.equal(await model.addAppConnection({definitionId:'github'}),github)
assert.equal(model.getSnapshot().appConnections.length,1)
assert.equal(connectorEntries(model.getSnapshot().appConnections).filter(c=>c.connection).length,1)
await model.connectorFailure(github)
assert.equal(model.getSnapshot().appConnections[0].status,'error')
assert.ok(model.getSnapshot().appConnections[0].lastError)
await model.reconnectAppConnection(github)
assert.equal(model.getSnapshot().appConnections[0].status,'connected')
assert.equal(model.getSnapshot().appConnections[0].lastError,undefined)
const entries=connectorEntries(model.getSnapshot().appConnections)
assert.equal(new Set(entries.map(item=>item.definition.mark)).size,entries.length)
assert.deepEqual(filterConnectorEntries(entries,'  gItHuB ',false).map(item=>item.id),['github'])
assert.deepEqual(filterConnectorEntries(entries,'项目议题',false).map(item=>item.id),['github'])
assert.equal(filterConnectorEntries(entries,'Notion',true).length,0)
assert.equal(filterConnectorEntries(entries,'missing',false).length,0)
const task=await model.create('你好','developer','workstation',false,undefined,[],[github])
assert.deepEqual(model.getSnapshot().tasks[0].connectors,[{id:github,name:'GitHub'}])
// Two otherwise identical requests with different capabilities are different submissions.
const other=await model.create('你好','developer','workstation',false,undefined,[],[])
assert.notEqual(other,task)
now+=9000;model.advance()
const next=await model.followup(task,'谢谢')
assert.equal(model.getSnapshot().tasks[0].connectors?.[0].id,github)
const custom=await model.addAppConnection({definitionId:'mcp',name:'知识工具',endpoint:'https://tools.example/mcp'})
await model.connectorFailure(custom)
await assert.rejects(()=>model.create('错误连接器','developer','workstation',false,undefined,[],[custom]),/断开/)
await model.reconnectAppConnection(custom)
assert.equal(await model.addAppConnection({definitionId:'mcp',name:'知识工具',endpoint:'https://tools.example/mcp'}),custom)
assert.equal(connectorEntries(model.getSnapshot().appConnections).find(c=>c.id===custom)?.name,'知识工具')
const snapshot=JSON.parse(JSON.stringify(model.getSnapshot().tasks.find(t=>t.id===task)))
await model.removeAppConnection(github)
assert.deepEqual(model.getSnapshot().tasks.find(t=>t.id===task),snapshot)
assert.deepEqual(enabledConnections(model.getSnapshot().appConnections,[github,custom]).map(c=>c.id),[custom])
await assert.rejects(()=>model.create('检查','developer','workstation',false,undefined,[],[github]),/断开/)
now+=9000;model.advance()
await model.followup(next,'再聊聊')
assert.deepEqual(model.getSnapshot().tasks[0].connectors,[])
for(const endpoint of ['file:///etc/passwd','javascript:alert(1)','https://u:p@example.com','https://example.com?token=secret','https://example.com/#secret','bad'])assert.throws(()=>validateConnectorInput({definitionId:'api',name:'示例',endpoint}))
const restored=new DemoModel(storage,()=>now,false,false)
assert.equal(restored.getSnapshot().appConnections.length,1)
const legacy=seed();delete (legacy as Partial<typeof legacy>).appConnections
raw=JSON.stringify(legacy)
assert.deepEqual(new DemoModel(storage,()=>now,false,false).getSnapshot().appConnections,[])
raw=JSON.stringify({...seed(),appConnections:[{id:'broken',definitionId:'unknown',name:'bad'}]})
assert.throws(()=>new DemoModel(storage,()=>now,false,false))
raw=JSON.stringify({...seed(),tasks:[{...seed().tasks[0],connectors:[{id:5,name:'bad'}]}]})
assert.throws(()=>new DemoModel(storage,()=>now,false,false))
model.dispose();restored.dispose()
console.log('PASS external connector catalog, mock installation, per-turn selection, deduplication, disconnect/history, custom address validation and legacy storage')

// A member's configuration affects future routing without rewriting recorded work.
const memberStorage={value:null as string|null,getItem(){return this.value},setItem(_key:string,value:string){this.value=value}}
const members=new DemoModel(memberStorage,()=>now,false,false)
const beforeTasks=JSON.stringify(members.getSnapshot().tasks)
const original=members.getSnapshot().bots.find(bot=>bot.id==='developer')!
const originalConfiguration={role:original.role,responsibility:original.responsibility,defaultMachineId:original.defaultMachineId}
await members.configureBot(original.id,{...originalConfiguration,role:'  前端工程师  ',responsibility:'实现与验证交互细节'})
assert.equal(members.getSnapshot().bots.find(bot=>bot.id===original.id)?.role,'前端工程师')
assert.equal(JSON.stringify(members.getSnapshot().tasks),beforeTasks)
const saved=memberStorage.value
for(const input of [{...originalConfiguration,role:''},{...originalConfiguration,role:'a'.repeat(61)},{...originalConfiguration,responsibility:' '},{...originalConfiguration,responsibility:'a'.repeat(1001)},{...originalConfiguration,defaultMachineId:'unknown'},{...originalConfiguration,role:'bad\x00'}]){
 await assert.rejects(()=>members.configureBot(original.id,input))
 assert.equal(memberStorage.value,saved)
}
const incompatible=members.getSnapshot().machines.find(machine=>!members.getSnapshot().runtimes.some(runtime=>runtime.machineId===machine.id&&runtime.provider===original.provider))
if(incompatible)await assert.rejects(()=>members.configureBot(original.id,{...originalConfiguration,defaultMachineId:incompatible.id}),/支持/)
await assert.rejects(()=>members.configureBot('missing',originalConfiguration))
const reloadedMembers=new DemoModel(memberStorage,()=>now,false,false)
assert.equal(reloadedMembers.getSnapshot().bots.find(bot=>bot.id===original.id)?.role,'前端工程师')
assert.equal(JSON.stringify(reloadedMembers.getSnapshot().tasks),beforeTasks)
members.dispose();reloadedMembers.dispose()
console.log('PASS member configuration validation, atomic failed edits, future routing settings, persistence and historical task preservation')

assert.equal(readCapabilitySection({getItem:()=>null}),'connectors')
assert.equal(readCapabilitySection({getItem:()=>{throw new Error('unavailable')}}),'connectors')
assert.equal(readCapabilitySection({getItem:()=> 'environments'}),'environments')
assert.equal(suggestedConnector('请用 GitHub 整理议题',[])?.id,'github')
assert.equal(suggestedConnector('请整理 Email',[])?.id,'email')
assert.equal(suggestedConnector('帮我写一篇文章',[]),undefined)
assert.equal(suggestedConnector('GitHub',model.getSnapshot().appConnections.filter(c=>c.definitionId==='github'))?.id,'github')
console.log('PASS capability preference fallback and explicit local app suggestions')

const installedGithub=entries.find(entry=>entry.definition.id==='github')!.connection!
assert.equal(suggestedConnector('GitHub',[installedGithub]),undefined)
assert.equal(suggestedConnector('GitHub',[{...installedGithub,status:'error'}])?.id,'github')
const invalidMemberState=seed();invalidMemberState.bots[0].role=''
memberStorage.value=JSON.stringify(invalidMemberState)
assert.throws(()=>new DemoModel(memberStorage,()=>now,false,false),/角色/)
