// Catalog-usage input only; the application does not import this fixture.
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import path from 'node:path'
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..')
const require=createRequire(path.join(root,'apps/desktop/package.json'))
const result=await require('esbuild').build({entryPoints:[path.join(root,'packages/demo/model.ts')],bundle:true,write:false,format:'esm',platform:'node',target:'node24'})
const model=await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].text).toString('base64'))
const values=new Map(),storage={getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,String(value))}
const data=new model.DemoModel(storage,()=>1800000000000,false).getSnapshot()
const byConversation={}
const kindsByConversation={},skillsByConversation={}
for(const conversation of data.conversations){
  const tasks=data.tasks.filter(task=>task.id===conversation.id||task.id.startsWith(conversation.id+'-'))
  byConversation[conversation.id]=[...new Set(tasks.flatMap(task=>task.contentStream.items.map(item=>item.type)))].sort()
  kindsByConversation[conversation.id]=[...new Set(tasks.flatMap(task=>task.contentStream.items.flatMap(item=>item.type==='tool'&&item.output?[item.output.kind]:[])))].sort()
  skillsByConversation[conversation.id]=[...new Set(tasks.flatMap(task=>task.contentStream.items.flatMap(item=>item.type==='tool'&&item.skill?[item.skill.name]:[])))].sort()
}
const types=[...new Set(Object.values(byConversation).flat())].sort()
const toolKinds=[...new Set(data.tasks.flatMap(task=>task.contentStream.items.flatMap(item=>item.type==='tool'&&item.output?[item.output.kind]:[])))].sort()
const skills=[...new Set(data.tasks.flatMap(task=>task.contentStream.items.flatMap(item=>item.type==='tool'&&item.skill?[item.skill.name]:[])))].sort()
const tasks=data.tasks.map(task=>({id:task.id,title:task.title??'',conversation:data.conversations.find(c=>task.id===c.id||task.id.startsWith(c.id+'-'))?.id??'',
  types:[...new Set(task.contentStream.items.map(item=>item.type))].sort(),
  kinds:[...new Set(task.contentStream.items.flatMap(item=>item.type==='tool'&&item.output?[item.output.kind]:[]))].sort(),
  skills:[...new Set(task.contentStream.items.flatMap(item=>item.type==='tool'&&item.skill?[item.skill.name]:[]))].sort()}))
process.stdout.write(JSON.stringify({schema:data.schema,turns:data.tasks.length,conversations:data.conversations.map(item=>item.id),types,toolKinds,skills,byConversation,kindsByConversation,skillsByConversation,tasks}))
