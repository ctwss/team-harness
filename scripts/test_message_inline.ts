import assert from 'node:assert/strict'
import {DemoModel,STORAGE_KEY} from '../packages/demo/model'
import {inlinePartText,validMessageInlineContents,type MessageInlineContents} from '../packages/demo/conversation/message-inline'
import {inlineMessageNodes} from '../packages/demo/conversation/message-inline-render'
import {validUserTaskReferences,type UserTaskReference} from '../packages/demo/conversation/task-references'
import type {MarkdownNode} from '../packages/demo/markdown'

const contents:MessageInlineContents={schema:1,parts:[
 {kind:'text',text:'**请使用 '},
 {kind:'skill',id:'skill-1',name:'分析技能',description:'本地技能',owner:'project',icon:'bookOpen',canOpen:true,simulated:true},
 {kind:'text',text:'** 处理 '},
 {kind:'local-file',displayName:'说明.txt',relativePath:'docs/说明.txt',devicePath:'/demo/docs/说明.txt',directory:false},
 {kind:'text',text:'，通知 '},
 {kind:'mention',mention:'user',name:'小林'},
 {kind:'text',text:'，参考 '},
 {kind:'session',sessionId:'example-login-project-17',title:'登录排障',summary:'已保存的任务',available:true,simulated:true},
 {kind:'text',text:'。'},
]}
const plain=contents.parts.map(inlinePartText).join('')
assert.ok(validMessageInlineContents(contents,plain));assert.equal(validMessageInlineContents(contents,plain+'x'),false,'persisted plain prompt and structured content cannot disagree')
assert.equal(validMessageInlineContents({schema:1,parts:[{kind:'skill',id:'x',name:'s',canOpen:true,simulated:false}]},'s'),false)
assert.equal(validMessageInlineContents({schema:1,parts:[{kind:'skill',id:'x',name:'s',icon:'__proto__',canOpen:true,simulated:true}]},'s'),false,'icons must be recorded names from the local catalogue')
assert.equal(validMessageInlineContents({schema:1,parts:[{kind:'session',sessionId:'',title:'任务',available:true,simulated:true}]},'任务'),false)
const video:MessageInlineContents={schema:1,parts:[{kind:'text',text:'参考 '},{kind:'video-reference',id:'video-1',title:'AI 视频',referenceKind:'video-model',simulated:true},{kind:'text',text:'。'}]}
assert.equal(validMessageInlineContents(video,'参考 AI 视频。'),true)
assert.equal(validMessageInlineContents({schema:1,parts:[{...video.parts[1],thumbnail:'https://example.invalid/preview.png'}]},'AI 视频'),false,'video reference media must be bounded local raster data')
assert.equal(validMessageInlineContents({schema:1,parts:[{...video.parts[1],referenceKind:'unknown'}]},'AI 视频'),false)
assert.equal(inlineMessageNodes('参考 AI 视频。',video).tags[0].kind,'video-reference','video references keep their inline identity')

const projected=inlineMessageNodes(plain,contents)
function flatten(nodes:MarkdownNode[]):MarkdownNode[]{return nodes.flatMap(node=>[node,...flatten(node.children)])}
const nodes=flatten(projected.nodes)
assert.deepEqual(nodes.filter(node=>node.tag==='inline').map(node=>projected.tags[node.inlineIndex!].kind),['skill','local-file','mention','session'])
assert.equal(nodes.find(node=>node.tag==='strong')?.children.some(node=>node.tag==='inline'),true,'inline tags preserve surrounding Markdown marks')
const collision:MessageInlineContents={schema:1,parts:[{kind:'text',text:'\uE000TEAM-HARNESS-INLINE:文字'}, {kind:'mention',mention:'all',name:'all'}]}
const collisionPlain=collision.parts.map(inlinePartText).join(''),collisionProjection=inlineMessageNodes(collisionPlain,collision)
assert.ok(flatten(collisionProjection.nodes).some(node=>node.text?.includes('\uE000TEAM-HARNESS-INLINE:文字')),'literal marker-like text remains text')
assert.equal(flatten(collisionProjection.nodes).filter(node=>node.tag==='inline').length,1)
const insideCode:MessageInlineContents={schema:1,parts:[{kind:'text',text:'`'},{kind:'mention',mention:'user',name:'小林'},{kind:'text',text:'`'}]}
const codeProjection=inlineMessageNodes(insideCode.parts.map(inlinePartText).join(''),insideCode)
assert.equal(codeProjection.tags.length,0,'unsupported inline positions fall back to readable source')
assert.equal(flatten(codeProjection.nodes).find(node=>node.tag==='code')?.text,'小林','code never leaks internal marker text')
const destination:MessageInlineContents={schema:1,parts:[{kind:'text',text:'[来源](https://'},{kind:'mention',mention:'agent',name:'example.com'},{kind:'text',text:')'}]}
const destinationProjection=inlineMessageNodes(destination.parts.map(inlinePartText).join(''),destination)
assert.equal(destinationProjection.tags.length,0,'a Markdown destination without an inline slot falls back to the plain source')
assert.equal(flatten(destinationProjection.nodes).find(node=>node.tag==='a')?.href,'https://example.com/')
const values=new Map<string,string>(),storage={getItem:(key:string)=>values.get(key)??null,setItem:(key:string,value:string)=>{values.set(key,value)}}
const original=new DemoModel(storage,()=>100000,false,false),id=await original.create('有序消息','developer','workstation');await original.stop(id)
const taskReferences:UserTaskReference[]=[{sessionId:'example-login-project-17',title:'登录排障',available:true,simulated:true},{sessionId:'missing',available:false,simulated:true}]
assert.ok(validUserTaskReferences(taskReferences));assert.equal(validUserTaskReferences([...taskReferences,taskReferences[0]]),false,'duplicate session identities cannot produce ambiguous rows')
assert.equal(validUserTaskReferences([{sessionId:'x',available:true,simulated:false}]),false,'references must be explicitly local simulation')
const data=structuredClone(original.getSnapshot()),task=data.tasks.find(item=>item.id===id)!;task.prompt=plain;task.inlineContents=contents;task.taskReferences=taskReferences
data.messages.push({id:'inline-message',author:'成员',content:plain,created:100000,conversationId:id,inlineContents:contents,taskReferences})
storage.setItem(STORAGE_KEY,JSON.stringify(data))
const restored=new DemoModel(storage,()=>100000,false,false)
assert.deepEqual(restored.getSnapshot().tasks.find(item=>item.id===id)?.inlineContents,contents)
assert.deepEqual(restored.getSnapshot().messages.find(item=>item.id==='inline-message')?.inlineContents,contents,'standalone human messages retain ordered content')
assert.deepEqual(restored.getSnapshot().tasks.find(item=>item.id===id)?.taskReferences,taskReferences)
assert.deepEqual(restored.getSnapshot().messages.find(item=>item.id==='inline-message')?.taskReferences,taskReferences,'separate message references survive restoration')
await restored.retry(id);assert.deepEqual(restored.getSnapshot().tasks.find(item=>item.id===id)?.inlineContents,contents)
assert.deepEqual(restored.getSnapshot().messages.find(item=>item.id==='inline-message')?.inlineContents,contents,'standalone human messages retain ordered content')
const malformed=structuredClone(data);malformed.tasks.find(item=>item.id===id)!.prompt='不一致'
storage.setItem(STORAGE_KEY,JSON.stringify(malformed));assert.throws(()=>new DemoModel(storage,()=>100000,false,false),'mismatched content is rejected at restoration')
const duplicate=structuredClone(data);duplicate.messages.find(item=>item.id==='inline-message')!.taskReferences=[taskReferences[0],taskReferences[0]]
storage.setItem(STORAGE_KEY,JSON.stringify(duplicate));assert.throws(()=>new DemoModel(storage,()=>100000,false,false),'invalid separate references are rejected at restoration')
original.dispose();restored.dispose()
console.log('PASS structured user message ordering, Markdown context, collision handling, reload and retry')
