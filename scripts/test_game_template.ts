import assert from 'node:assert/strict'
import {DemoModel,STORAGE_KEY} from '../packages/demo/model'
import {gameTemplateImages,validGameTemplate} from '../packages/demo/conversation/game-template'

const image='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII='
const template={id:'local-game',title:'本地游戏模板',description:'本地示例',prompt:'创建一个游戏',thumbnail:image,cover:image,images:[image,image],simulated:true as const}
assert.equal(validGameTemplate(template),true)
for(const invalid of [{...template,cover:'https://example.com/image.png'},{...template,thumbnail:'data:image/svg+xml;base64,PHN2Zz4='},{...template,images:Array(7).fill(image)},{...template,id:''},{...template,id:' '},{...template,title:' '},{...template,prompt:'x'.repeat(4001)},{...template,simulated:false},{...template,unknown:true}])assert.equal(validGameTemplate(invalid),false,'malformed snapshots cannot be restored')
assert.deepEqual(gameTemplateImages(template),[image,image]);assert.deepEqual(gameTemplateImages({...template,images:[]}),[image]);assert.deepEqual(gameTemplateImages({...template,images:[],cover:undefined}),[])
const values=new Map<string,string>(),storage={getItem:(key:string)=>values.get(key)??null,setItem:(key:string,value:string)=>{values.set(key,value)}}
const original=new DemoModel(storage,()=>100000,false,false),id=await original.create('本地模板测试','developer','workstation')
await original.stop(id)
const data=structuredClone(original.getSnapshot()),task=data.tasks.find(item=>item.id===id)!
task.gameTemplate=template
data.messages.push({id:'template-message',author:'成员',content:'查看模板',created:100000,conversationId:id,gameTemplate:template})
storage.setItem(STORAGE_KEY,JSON.stringify(data))
const restored=new DemoModel(storage,()=>100000,false,false)
assert.deepEqual(restored.getSnapshot().tasks.find(item=>item.id===id)?.gameTemplate,template,'the snapshot survives reload')
assert.deepEqual(restored.getSnapshot().messages.find(item=>item.id==='template-message')?.gameTemplate,template,'standalone human messages retain the template')
assert.doesNotThrow(()=>new DemoModel({getItem:()=>JSON.stringify({...data,tasks:data.tasks.map(item=>({...item,gameTemplate:undefined}))}),setItem:()=>{}},()=>100000,false,false),'older tasks remain readable')
await restored.retry(id)
assert.deepEqual(restored.getSnapshot().tasks.find(item=>item.id===id)?.gameTemplate,template,'retry preserves the source message template')
original.dispose();restored.dispose()
console.log('PASS local game template validation, image fallback, restoration and retry identity')
