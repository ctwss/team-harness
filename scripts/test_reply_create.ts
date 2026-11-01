import assert from 'node:assert/strict'
import {DemoModel,type Task} from '../packages/demo/model'
import {replyCreatePrompt,replyCreateVisible,websiteSuggestionVisible} from '../packages/demo/conversation/reply-create'
import {presentConversation} from '../packages/demo/conversation/presentation'

const reply={chatOnly:true,status:'succeeded'} as Task
assert.equal(replyCreateVisible(reply,true,true),true)
assert.equal(replyCreateVisible(reply,false,true),false,'older turns cannot start a continuation')
assert.equal(replyCreateVisible(reply,true,false),false,'a final reply must actually have arrived')
assert.equal(replyCreateVisible(reply,true,true,true),false,'a later human message supersedes the reply action')
assert.equal(replyCreateVisible({...reply,status:'failed'},true,true),false,'failed replies do not offer creation')
assert.equal(replyCreateVisible({...reply,chatOnly:false},true,true),false,'the menu belongs to discussion replies')
assert.equal(replyCreateVisible({...reply,mode:'agent'},true,true),false,'an explicitly selected agent mode is not a discussion, even without a file output')
assert.equal(replyCreateVisible({...reply,mode:'unknown' as Task['mode']},true,true),false,'an unknown legacy mode is never presented as a certified discussion')
assert.equal(replyCreateVisible({...reply,contentStream:{schema:1,items:[{id:'answer',type:'answer',readOnly:true}]}},true,true),false,'read-only replies cannot start or create from the discussion')
assert.equal(replyCreateVisible({...reply,contentStream:{schema:1,items:[{id:'answer',type:'answer',errorType:'quota_limit'}]}},true,true),false,'error replies do not offer a discussion continuation')
assert.notEqual(replyCreatePrompt('slides'),replyCreatePrompt('website'))
const website={...reply,chatOnly:false,contentStream:{schema:1 as const,items:[{id:'answer',type:'answer' as const,isBuildWebsiteSuggestion:true}]}}
assert.equal(websiteSuggestionVisible(website,true,true),true,'an explicitly recorded website suggestion is independent of discussion mode')
assert.equal(websiteSuggestionVisible({...website,contentStream:{schema:1,items:[{id:'answer',type:'answer',isBuildWebsiteSuggestion:true,readOnly:true}]}},true,true),false)
assert.equal(websiteSuggestionVisible(website,true,true,true),false)
assert.equal(websiteSuggestionVisible(reply,true,true),false,'missing event data never fabricates a suggestion')
const values=new Map<string,string>(),storage={getItem:(key:string)=>values.get(key)??null,setItem:(key:string,value:string)=>{values.set(key,value)}}
const model=new DemoModel(storage,()=>5000,false),data=structuredClone(model.getSnapshot()),task=data.tasks[0]
task.chatOnly=true;task.mode='chat';task.status='succeeded';task.started=1000;task.answer.text='已有回答';task.answer.deliveryKind='result';task.events=[{status:'running',at:1000},{status:'succeeded',at:2000}];task.contentStream={schema:1,items:[{id:'answer',type:'answer'}]};task.parentTaskId=undefined;delete task.question
data.tasks=[task];data.messages=[]
assert.equal(presentConversation(data,task.id).turns[0].showReplyCreate,true)
data.messages.push({id:'later-human',taskId:task.id,author:'成员',authorRef:{id:'member',name:'成员',kind:'human'},content:'另一个问题',created:3000})
assert.equal(presentConversation(data,task.id).turns[0].showReplyCreate,false,'projection hides the action after a separately recorded human message')
const stored=structuredClone(model.getSnapshot()),storedTask=stored.tasks[0]
storedTask.contentStream={schema:1,items:[{id:'answer',type:'answer',isBuildWebsiteSuggestion:true,readOnly:false}]}
const read=(snapshot:unknown)=>new DemoModel({getItem:()=>JSON.stringify(snapshot),setItem:()=>{}},()=>5000,false,false)
assert.doesNotThrow(()=>read(stored).dispose(),'a recorded website suggestion survives snapshot validation')
const invalid=structuredClone(stored),invalidAnswer=invalid.tasks[0].contentStream!.items[0]
if(invalidAnswer.type==='answer')(invalidAnswer as {isBuildWebsiteSuggestion:unknown}).isBuildWebsiteSuggestion='yes'
assert.throws(()=>read(invalid),'a malformed website suggestion flag is rejected')
model.dispose()
console.log('PASS reply create: latest completed discussion, distinct follow-up prompts and stale-state gating')
