import assert from 'node:assert/strict'
import {DemoModel} from '../packages/demo/model'
import {conversationScope} from '../packages/demo/collaboration'
import {attachedImageGallery} from '../packages/demo/conversation/image-preview-gallery'

const values=new Map<string,string>(),storage={getItem:(key:string)=>values.get(key)??null,setItem:(key:string,value:string)=>{values.set(key,value)}}
const model=new DemoModel(storage,()=>10000,false,false),id=await model.create('多图附件测试','developer','workstation'),data=structuredClone(model.getSnapshot()),scope=conversationScope(data,id),task=data.tasks.find(item=>item.id===id)!
const first={id:'a',name:'第一.png',type:'image/png',size:10},other={id:'t',name:'说明.txt',type:'text/plain',size:1},second={id:'b',name:'第二.png',type:'image/png',size:20}
task.status='succeeded';task.attachments=[first,other,second]
const selection={taskId:id,attempt:1,fileId:'a',origin:'upload' as const},gallery=attachedImageGallery(data,scope,selection,first)
assert.deepEqual(gallery?.items.map(item=>item.file.id),['a','b'],'only images in the recorded upload group participate')
assert.equal(gallery?.items.find(item=>item.key===gallery.current)?.file.id,'a')
assert.equal(attachedImageGallery(data,'another-scope',selection,first),undefined)
assert.equal(attachedImageGallery(data,scope,{...selection,origin:'reply'},first),undefined,'reply files do not inherit an inferred group')
assert.equal(attachedImageGallery(data,scope,selection,{...first,name:'其他.png'}),undefined,'a reused file ID cannot attach a gallery to another file')
const missing=structuredClone(data);missing.tasks.find(item=>item.id===id)!.attachments=[first,other]
assert.equal(attachedImageGallery(missing,scope,selection,first),undefined,'a single image has no gallery')
const conflict=structuredClone(data);conflict.tasks.find(item=>item.id===id)!.attachments=[first,{...first,name:'冲突.png'},second]
assert.equal(attachedImageGallery(conflict,scope,selection,first),undefined,'ambiguous source identities cannot form a gallery')
model.dispose()
console.log('PASS image gallery grouping, original ordering, scoped identity and ambiguity guards')
