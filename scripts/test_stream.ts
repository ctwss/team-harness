import assert from 'node:assert/strict'
import {createTextStream,type StreamClock,type TextStreamValue} from '../packages/demo/conversation/text-stream'
import {markdownChunks,repairMarkdownTail} from '../packages/demo/conversation/markdown-stream'
import {markdownDocument} from '../packages/demo/markdown'
import {projectTurnDelivery} from '../packages/demo/conversation/delivery'
import type {Task} from '../packages/demo/model'

let now=0,id=0
const frames=new Map<number,(time:number)=>void>(),values:TextStreamValue[]=[]
const clock:StreamClock={now:()=>now,request:callback=>{frames.set(++id,callback);return id},cancel:id=>{frames.delete(id)}}
const stream=createTextStream(clock,value=>values.push(value))
const frame=()=>{now+=16;const pending=[...frames.values()];frames.clear();pending.forEach(callback=>callback(now))}
const drain=()=>{for(let n=0;frames.size&&n<400;n++)frame();assert.equal(frames.size,0)}
stream.update({key:'history',text:'历史立即显示',receiving:false})
assert.deepEqual(values.at(-1),{text:'历史立即显示',settled:true})
stream.update({key:'live',text:'逐帧出现的一段回复 🌏 继续',receiving:true})
frame();assert.ok(values.at(-1)!.text.length<'逐帧出现的一段回复 🌏 继续'.length)
drain();assert.equal(values.at(-1)?.settled,false)
stream.update({key:'live',text:'逐帧出现的一段回复 🌏 继续补尾',receiving:false})
assert.equal(values.at(-1)?.settled,false);drain()
assert.deepEqual(values.at(-1),{text:'逐帧出现的一段回复 🌏 继续补尾',settled:true})
stream.update({key:'emoji',text:'a\ud83c',receiving:true});drain()
assert.equal(values.at(-1)?.text,'a');assert.equal(frames.size,0)
stream.update({key:'emoji',text:'a🌏b',receiving:false});drain()
assert.equal(values.at(-1)?.text,'a🌏b')
for(const value of values)assert.ok(!/[\ud800-\udbff]$/.test(value.text),'a published prefix never ends inside a surrogate pair')
stream.update({key:'retry',text:'',receiving:true});assert.equal(values.at(-1)?.text,'')
stream.update({key:'retry',text:'替换后的最终回答',receiving:false});drain()
assert.equal(values.at(-1)?.text,'替换后的最终回答')
stream.update({key:'retry',text:'改写',receiving:false});assert.deepEqual(values.at(-1),{text:'改写',settled:true})
stream.update({key:'reduced',text:'减少动态效果即时显示',receiving:true,reduced:true});assert.equal(values.at(-1)?.text,'减少动态效果即时显示')
stream.update({key:'disposed',text:'尚未展示的内容',receiving:true});assert.ok(frames.size)
stream.dispose();const count=values.length;drain();stream.update({key:'disposed',text:'不再发布',receiving:false});assert.equal(values.length,count)

assert.equal(repairMarkdownTail('**正在生成'),'**正在生成**')
assert.equal(repairMarkdownTail('`const x ='),'`const x =`')
assert.equal(repairMarkdownTail('``a ` b'),'``a ` b``')
assert.equal(repairMarkdownTail('`**literal**`'),'`**literal**`')
assert.equal(repairMarkdownTail('\\**literal'),'\\**literal')
assert.equal(repairMarkdownTail('[来源](https://exa'),'来源')
assert.equal(repairMarkdownTail('```js\nconst x = "**"'),'```js\nconst x = "**"')
assert.equal(repairMarkdownTail('~~~js\n```\n**'),'~~~js\n```\n**')
const first=markdownChunks('# 标题\n\n段落 **逐步',true),next=markdownChunks('# 标题\n\n段落 **逐步补全**',true)
assert.deepEqual(first[0],next[0]);assert.equal(first[1].source,'段落 **逐步**')
assert.equal(markdownChunks('```js\nconst x = `')[0].source,'```js\nconst x = `')
const refs=markdownChunks('[引用][target]\n\n> [target]: https://example.com')
assert.equal(markdownDocument(refs[0].source)[0].children[0].href,'https://example.com/')
assert.equal(markdownChunks('**未完成',false)[0].source,'**未完成','settled source is never rewritten')
const base={id:'turn',attempt:2,status:'succeeded',answer:{text:'最终正文',deliveryKind:'result'},contentStream:{schema:1,items:[{id:'answer',type:'answer'}]}} as Task
assert.equal(projectTurnDelivery(base).canCollapse,true)
assert.equal(projectTurnDelivery({...base,answer:{...base.answer,deliveryKind:'progress'}}).canCollapse,false)
assert.equal(projectTurnDelivery({...base,answer:{...base.answer,text:''}}).canCollapse,false)
assert.equal(projectTurnDelivery({...base,status:'cancelled'}).canCollapse,false)
assert.equal(projectTurnDelivery({...base,status:'failed'}).canCollapse,false)
assert.equal(projectTurnDelivery({...base,status:'running'}).isRunEnded,false)
assert.equal(projectTurnDelivery({...base,attempt:3}).key,'turn:3')
console.log('PASS stream lifecycle, final delivery, surrogate boundaries, Markdown block stability and reference definitions')
