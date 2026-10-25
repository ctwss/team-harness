import assert from 'node:assert/strict'
import {markdownDocument,type MarkdownNode} from '../packages/demo/markdown'
import {attachmentHref,referenceHref,resolveMarkdownResource,resourceAddress} from '../packages/demo/conversation/markdown-resources'
import {highlightCode} from '../packages/demo/browser/code-highlight'
import {markdownChunks} from '../packages/demo/conversation/markdown-stream'
import {mockAnswer} from '../packages/demo/mock/replies'
import {DemoModel} from '../packages/demo/model'
import {artifactReference} from '../packages/demo/conversation/context'
import type {Snapshot,Task} from '../packages/demo/model'
import type {ContextReference} from '../packages/demo/conversation/context'
const flatten=(nodes:MarkdownNode[]):MarkdownNode[]=>nodes.flatMap(node=>[node,...flatten(node.children)])
const rich=flatten(markdownDocument('**重点**\n\n- 一项\n- [来源](https://example.com)\n\n`<span>`\n\n<img src=x onerror=alert(1)>\n\n[危险](javascript:alert(1))'))
assert.ok(rich.some(node=>node.tag==='strong'&&node.children[0].text==='重点'))
assert.equal(rich.filter(node=>node.tag==='li').length,2)
assert.ok(rich.some(node=>node.tag==='a'&&node.href==='https://example.com/'))
assert.ok(rich.some(node=>node.tag==='text'&&node.text==='<img src=x onerror=alert(1)>'))
assert.ok(!rich.some(node=>node.href?.startsWith('javascript:')||node.tag==='img'))
assert.ok(!flatten(markdownDocument('$a^2$')).some(node=>node.tag==='math'),'user text does not turn currency or formulas into generated HTML')
const math=flatten(markdownDocument('$a^2$\n\n$$\n\\sum_{n=1}^N n\n$$',true))
assert.equal(markdownChunks('$$\na = 1\n\nb = 2\n$$')[0].source,'$$\na = 1\n\nb = 2\n$$','math blocks with internal spacing retain one stable chunk')
assert.deepEqual(math.filter(node=>node.tag==='math').map(node=>node.display),[false,true])
const file={id:"local []/?#(')🌏",name:'[规格]\\草图.png',size:64,type:'image/png'}
const ref:ContextReference={schema:1,id:'ref',artifactId:"result/?#(')",conversationId:'thread',taskId:'task',contentId:'content',title:'固定成果',version:2,summary:'摘要'}
const resources={attachments:[file],references:[ref]}
assert.deepEqual(resolveMarkdownResource(attachmentHref(file),resources),{kind:'attachment',file})
assert.deepEqual(resolveMarkdownResource(referenceHref(ref),resources),{kind:'reference',reference:ref})
assert.equal(resolveMarkdownResource(attachmentHref(file)),undefined,'resource lookup never searches outside the current turn')
assert.equal(resolveMarkdownResource(referenceHref({...ref,version:3}),resources),undefined,'fixed versions cannot silently open the latest result')
for(const value of ['attachment:%E0%A4','artifact:id?version=0','artifact:id?version=1.5','artifact:id?version=9007199254740992','artifact:id?version=1&x=2','https://example.com/attachment:id'])assert.equal(resourceAddress(value),undefined,value)
const image=flatten(markdownDocument('!['+file.name.replace(/\\/g,'\\\\').replace(/([\[\]])/g,'\\$1')+']('+attachmentHref(file)+')'))
assert.ok(image.some(node=>node.tag==='img'&&node.href===attachmentHref(file)))
assert.ok(!flatten(markdownDocument('![远程图](https://example.com/tracker.png)')).some(node=>node.tag==='img'),'external image addresses remain inert alt text')
const task={id:'task',chatOnly:true,prompt:'请解释资料',attachments:[file],references:[ref]} as Task
const reply=mockAnswer({tasks:[task]} as Snapshot,task),replyNodes=flatten(markdownDocument(reply,true))
assert.ok(replyNodes.some(node=>node.tag==='img'&&resolveMarkdownResource(node.href??'',resources)?.kind==='attachment'),'real mock response uses the same resource contract')
assert.ok(replyNodes.some(node=>node.tag==='a'&&resolveMarkdownResource(node.href??'',resources)?.kind==='reference'))
let clock=10000
const values=new Map<string,string>(),storage={getItem:(key:string)=>values.get(key)??null,setItem:(key:string,value:string)=>{values.set(key,value)}}
const model=new DemoModel(storage,()=>clock,false,false),sourceId=await model.create('生成一份说明文档')
clock+=8100;model.advance()
const artifact=model.getSnapshot().artifacts.find(item=>item.taskId===sourceId)!
const fixed=artifactReference(model.getSnapshot(),artifact)
const replyId=await model.converse(sourceId,'请解释这些材料？','developer','workstation',[file],[],[fixed])
clock+=8100;model.advance()
const completed=model.getSnapshot().tasks.find(item=>item.id===replyId)!
assert.equal(completed.answerContents?.blocks.filter(block=>block.type==='attachment').length,1)
assert.ok(completed.answerContents?.blocks.some(block=>block.type==='text'&&block.value.includes(referenceHref(fixed))),'structured attachment completion keeps its fixed source link')
model.dispose()
const code='const html = "<img src=x onerror=alert(1)>";'
const highlighted=await highlightCode(code,'ts')
assert.ok(highlighted?.includes('class="shiki'))
assert.ok(highlighted?.includes('--shiki-dark'))
assert.ok(new Set([...highlighted!.matchAll(/style="color:([^;]+)/g)].map(match=>match[1])).size>=3,'a cold grammar load must retain distinct light theme token colors')
assert.ok(highlighted?.includes('&#x3C;img')&&!highlighted.includes('<img '),'highlighted source remains escaped')
assert.equal(await highlightCode(code,'unknown-language'),undefined,'unsupported code retains the original source fallback')
console.log('PASS message rich text, inert HTML/images, opt-in math, scoped versioned resources, mock reply links and escaped code highlighting')
