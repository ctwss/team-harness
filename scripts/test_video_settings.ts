import assert from 'node:assert/strict'
import {DemoModel,STORAGE_KEY} from '../packages/demo/model'
import {validVideoSettings,videoSettingBadges,type VideoSettings} from '../packages/demo/conversation/video-settings'
const classic:VideoSettings={generation:'classic',mode:'quality',aspectRatio:'landscape',duration:65,music:false,simulated:true}
assert.equal(validVideoSettings(classic),true)
assert.deepEqual(videoSettingBadges(classic).map(item=>item.label),['约 1 分 5 秒','16:9','高质量','无背景音乐'])
const auto:VideoSettings={...classic,generation:'auto',aspectRatio:'portrait',duration:30,music:true,explicit:{aspectRatio:true}}
assert.deepEqual(videoSettingBadges(auto).map(item=>item.label),['9:16'],'auto mode displays only explicitly chosen attributes and never a quality mode')
assert.deepEqual(videoSettingBadges({...auto,explicit:{}}),[])
for(const invalid of [{...classic,duration:4},{...classic,duration:601},{...classic,generation:'manual'},{...classic,explicit:{music:'yes'}},{...classic,simulated:false},{...classic,unknown:true}])assert.equal(validVideoSettings(invalid),false)
const values=new Map<string,string>(),storage={getItem:(key:string)=>values.get(key)??null,setItem:(key:string,value:string)=>{values.set(key,value)}}
const original=new DemoModel(storage,()=>100000,false,false),id=await original.create('本地视频参数','developer','workstation');await original.stop(id)
const data=structuredClone(original.getSnapshot());data.tasks.find(item=>item.id===id)!.videoSettings=classic
data.messages.push({id:'video-message',author:'成员',content:'查看参数',created:100000,conversationId:id,videoSettings:auto})
storage.setItem(STORAGE_KEY,JSON.stringify(data))
const restored=new DemoModel(storage,()=>100000,false,false)
assert.deepEqual(restored.getSnapshot().tasks.find(item=>item.id===id)?.videoSettings,classic)
assert.deepEqual(restored.getSnapshot().messages.find(item=>item.id==='video-message')?.videoSettings,auto)
await restored.retry(id);assert.deepEqual(restored.getSnapshot().tasks.find(item=>item.id===id)?.videoSettings,classic)
original.dispose();restored.dispose()
console.log('PASS simulated video settings selection, explicit visibility, restoration and retry')
