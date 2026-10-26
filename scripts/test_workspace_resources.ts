import assert from 'node:assert/strict'
import {DemoModel,STORAGE_KEY,type ToolOutput} from '../packages/demo/model'
import {archiveAttempt} from '../packages/demo/conversation/attempts'
import {toolDetail,toolNavigation} from '../packages/demo/conversation/tool-detail'
import {workspaceResource,rememberWorkspaceResource,closeWorkspaceResource} from '../packages/demo/conversation/workspace-resources'

const memory=new Map<string,string>(),storage={getItem:(key:string)=>memory.get(key)??null,setItem:(key:string,value:string)=>{memory.set(key,value)}}
const data=structuredClone(new DemoModel(storage,()=>100000,false).getSnapshot())
const artifact=data.artifacts[0],task=data.tasks.find(item=>item.id===artifact.taskId)!
const trace=(output:string)=>({schema:1 as const,groups:[{id:'records',title:'记录',items:[{id:'same-id',type:'tool' as const,tool:'terminal' as const,title:'构建',status:'succeeded' as const,output:{kind:'terminal' as const,command:'build',output}}]}]})
task.attempt=1;task.status='failed';task.workTrace=trace('原始失败输出');task.attemptHistory=undefined
const first=archiveAttempt(task)
task.attempt=2;task.status='succeeded';task.workTrace=trace('新尝试输出');task.attemptHistory=[first]
const old={taskId:task.id,attempt:1,itemId:'same-id'},current={...old,attempt:2}
assert.equal(toolDetail(data,task.id,old)?.item.output?.kind,'terminal')
assert.deepEqual(toolDetail(data,task.id,old)?.item.output,{kind:'terminal',command:'build',output:'原始失败输出'})
assert.deepEqual(toolDetail(data,task.id,current)?.item.output,{kind:'terminal',command:'build',output:'新尝试输出'})
assert.equal(toolDetail(data,'missing',old),undefined,'resource resolution is limited to its conversation')
assert.deepEqual(toolNavigation(data,task.id,current).previous,old)
assert.deepEqual(toolNavigation(data,task.id,{...old,followLatest:true}).current,current)
assert.equal(task.status,'succeeded','reading historical records never changes execution state')
task.workTrace!.groups[0].items.push({...task.workTrace!.groups[0].items[0],id:'next-step'})
assert.deepEqual(toolNavigation(data,task.id,current).current,current,'a newly recorded step does not interrupt historical reading')
assert.equal(toolNavigation(data,task.id,{...old,followLatest:true}).current?.itemId,'next-step','only explicit latest following advances the reader')
task.workTrace!.groups[0].items.pop()

const a=workspaceResource(data,task.id,{kind:'artifact',artifactId:artifact.id})!
const nextArtifact={...artifact,id:artifact.id+'-next',version:artifact.version+1};data.artifacts.push(nextArtifact)
const b=workspaceResource(data,task.id,{kind:'artifact',artifactId:nextArtifact.id})!
assert.notEqual(a.id,b.id,'two fixed versions are independent readers')
const remembered=rememberWorkspaceResource(rememberWorkspaceResource([a],a),b)
assert.equal(remembered.length,2,'opening the same fixed resource does not duplicate it')
assert.equal(closeWorkspaceResource(remembered,b.id).next?.id,a.id)
assert.equal(workspaceResource(data,'missing',a.target),undefined)
const oldReader=workspaceResource(data,task.id,{kind:'tool',selection:old})!,newReader=workspaceResource(data,task.id,{kind:'tool',selection:current})!
assert.equal(rememberWorkspaceResource([oldReader],newReader).length,1,'one computer tab keeps its selected record')
const browser:ToolOutput={kind:'browser',title:'已保存查询',summary:'演示记录',query:'资源工作区',results:[{title:'参考',url:'https://example.org/reference',summary:'已保存的结果'}]}
task.workTrace!.groups[0].items[0]={id:'browser',type:'tool',tool:'browser',title:'查询',status:'succeeded',output:browser}
storage.setItem(STORAGE_KEY,JSON.stringify(data))
assert.doesNotThrow(()=>new DemoModel(storage,()=>100000,false))
browser.results![0].url='javascript:alert(1)'
storage.setItem(STORAGE_KEY,JSON.stringify(data))
assert.throws(()=>new DemoModel(storage,()=>100000,false),/格式/,'recorded result URLs must be safe web links')
console.log('PASS resource readers: fixed-version identity, deduplication, close selection, scoped attempt history, latest navigation and validated recorded links')
