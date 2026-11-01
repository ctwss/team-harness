import assert from 'node:assert/strict'
import {DemoModel,STORAGE_KEY,type StoragePort} from '../packages/demo/model'
import {answerSkillView,validAnswerSkill,type AnswerSkill} from '../packages/demo/conversation/answer-skill'
import {answerFiles} from '../packages/demo/conversation/answer-text'
import {attachmentDetail} from '../packages/demo/conversation/attachment-reader'
import {conversationResources} from '../packages/demo/conversation/tool-detail'
import {answerSkillReader} from '../packages/demo/conversation/answer-skill-reader'

const source='# 示例技能\n本地示例。'
const skill:AnswerSkill={name:'示例技能',version:'2',file:{id:'skill-file',name:'SKILL.md',type:'text/markdown',size:new TextEncoder().encode(source).length,excerpt:source,reconstructedText:true},targets:[{scope:'personal',installedVersion:'1'},{scope:'project'},{scope:'team'}],defaultScope:'personal',simulated:true}
assert.equal(validAnswerSkill(skill),true)
assert.equal(validAnswerSkill({...skill,simulated:false}),false)
assert.equal(validAnswerSkill({...skill,targets:[{scope:'personal'},{scope:'personal'}]}),false)
assert.equal(answerSkillView(skill).defaultTarget.installedVersion,'1')
const values=new Map<string,string>(),storage:StoragePort={getItem:key=>values.get(key)??null,setItem:(key,value)=>{values.set(key,value)}}
let now=1000
const initial=new DemoModel(storage,()=>now,false,false),id=await initial.create('技能成果组件测试','developer','workstation')
now+=9000;initial.advance()
const saved=JSON.parse(values.get(STORAGE_KEY)!),task=saved.tasks.find((item:{id:string})=>item.id===id)
task.contentStream={schema:1,items:[{id:'skill-answer',type:'answer'}]}
task.answer.contents={schema:1,blocks:[{id:'skill-card',type:'skill',skill}]};values.set(STORAGE_KEY,JSON.stringify(saved));initial.dispose()
const model=new DemoModel(storage,()=>now,false,false),snapshot=()=>model.getSnapshot(),current=()=>snapshot().tasks.find(item=>item.id===id)!
assert.deepEqual(answerFiles(current().answer.contents).map(file=>file.id),['skill-file'])
assert.equal(attachmentDetail(snapshot(),id,{taskId:id,attempt:1,fileId:'skill-file',origin:'reply'})?.file.name,'SKILL.md','the skill file opens from the exact answer and attempt')
const selection={taskId:id,attempt:1,fileId:'skill-file',origin:'reply' as const}
assert.equal(answerSkillReader(snapshot(),id,selection)?.actionEventId,'skill-answer')
assert.equal(answerSkillReader(snapshot(),id,{...selection,origin:'upload'}),undefined)
const ambiguous=structuredClone(snapshot()),ambiguousTask=ambiguous.tasks.find(item=>item.id===id)!
ambiguousTask.answer.contents!.blocks.push({id:'skill-card-duplicate',type:'skill',skill:structuredClone(skill)})
assert.equal(answerSkillReader(ambiguous,id,selection),undefined,'a file shared by two skill blocks cannot select an action')
const multipleAnswers=structuredClone(snapshot()),multipleTask=multipleAnswers.tasks.find(item=>item.id===id)!
multipleTask.contentStream!.items.push({id:'second-answer',type:'answer'})
assert.equal(answerSkillReader(multipleAnswers,id,selection)?.actionEventId,undefined,'an ambiguous answer event is never guessed')
assert.ok(conversationResources(snapshot(),id).replies.some(item=>item.file.id==='skill-file'),'the same recorded file is in the task file library')
await assert.rejects(model.updateWorkCard(id,1,'skill-answer',{kind:'answer-skill',childId:'skill-card',scope:'invalid' as 'personal'}))
await model.updateWorkCard(id,1,'skill-answer',{kind:'answer-skill',childId:'skill-card',scope:'personal'})
const savedSkill=(current().answer.contents!.blocks[0] as {skill:AnswerSkill}).skill
assert.equal(answerSkillView(savedSkill).installed?.scope,'personal')
await assert.rejects(model.updateWorkCard(id,1,'skill-answer',{kind:'answer-skill',childId:'skill-card',scope:'team'}),'an already-added version cannot be added again')
await model.updateWorkCard(id,1,'skill-answer',{kind:'answer-skill',childId:'skill-card',scope:'personal',enabled:false})
assert.equal((current().answer.contents!.blocks[0] as {skill:AnswerSkill}).skill.targets[0].enabled,false)
await assert.rejects(model.updateWorkCard(id,1,'skill-answer',{kind:'answer-skill',childId:'skill-card',scope:'team',enabled:true}),'only the installed version can be toggled')
const reloaded=new DemoModel(storage,()=>now,false,false)
assert.equal(((reloaded.getSnapshot().tasks.find(item=>item.id===id)!.answer.contents!.blocks[0]) as {skill:AnswerSkill}).skill.targets[0].installedVersion,'2')
assert.equal(((reloaded.getSnapshot().tasks.find(item=>item.id===id)!.answer.contents!.blocks[0]) as {skill:AnswerSkill}).skill.targets[0].enabled,false,'the local enabled state survives reload')
const required=structuredClone(saved),requiredSkill=required.tasks.find((item:{id:string})=>item.id===id).answer.contents.blocks[0].skill
requiredSkill.targets[0]={scope:'personal',installedVersion:'2',required:true}
const requiredModel=new DemoModel({getItem:()=>JSON.stringify(required),setItem:()=>{}},()=>now,false,false)
await assert.rejects(requiredModel.updateWorkCard(id,1,'skill-answer',{kind:'answer-skill',childId:'skill-card',scope:'personal',enabled:false}),'a recorded required skill cannot be disabled')
await reloaded.retry(id)
assert.equal(answerSkillReader(reloaded.getSnapshot(),id,selection)?.actionEventId,undefined,'a past attempt is readable but not actionable')
await assert.rejects(reloaded.updateWorkCard(id,1,'skill-answer',{kind:'answer-skill',childId:'skill-card',scope:'project'}),'an old attempt cannot modify its successor')
const readonly=structuredClone(saved);readonly.tasks.find((item:{id:string})=>item.id===id).contentStream.items[0].readOnly=true
const readOnlyModel=new DemoModel({getItem:()=>JSON.stringify(readonly),setItem:()=>{}},()=>now,false,false)
assert.equal(answerSkillReader(readOnlyModel.getSnapshot(),id,selection)?.actionEventId,undefined)
await assert.rejects(readOnlyModel.updateWorkCard(id,1,'skill-answer',{kind:'answer-skill',childId:'skill-card',scope:'project'}),'read-only answers cannot mutate skill state')
model.dispose();reloaded.dispose();readOnlyModel.dispose();requiredModel.dispose()
console.log('PASS answer skill: exact file scope, versioned local targets, retry and read-only boundaries')
