import {developmentViewState,revealDevelopment,type DevelopmentViewState} from '../../../../packages/demo/artifacts/view-state'
import {composerFor,consumeSubmission,restoreSubmission,addComposerReference,continueFromHistory,forkComposer,type ComposerDraft,type SubmittedDraft} from '../../../../packages/demo/browser/composers'
import {type ContextReference,type ConversationIntent} from '../../../../packages/demo/conversation/context'
export {composerFor} from '../../../../packages/demo/browser/composers'
import type {ConnectorInput} from '../../../../packages/demo/connectors'
import type {DevelopmentCommand,DevelopmentAnchor} from '../../../../packages/demo/development'
import type {ChatAttachment} from '../../../../packages/demo/attachments'
import type { Context } from '@deepseek-ai/cordis'
import type { InjectFace,PropsLocale,PropsStore } from '@deepseek-ai/dsh-client-ui-slots'
import { defineStore,type BoundActions } from '@deepseek-ai/dsh-client-store'
import type { Artifact, Task, FeedbackTarget, ConnectionInput, ConversationMode } from '../../../../packages/demo/model'
import { downloadArtifact } from '../../../../packages/demo/browser/download'
import type { createConversationPanels,ConversationPanelView } from '../../../../packages/demo/conversation-panels'
import {clearChatReadingPositions} from '../../../../packages/demo/web-ui'
import {text,type Word} from '../../../../packages/demo/i18n'
interface DocumentSource {artifactId:string;range:{start:number;end:number};request:number}
export interface ConversationExtensionProps {view:ConversationPanelView;onOpen:()=>void}
export function createViewStore(initialComposers:Record<string,ComposerDraft>={}){
 return defineStore({init:()=>({resourceTrail:[] as {artifactId:string;}[],documentSource:undefined as DocumentSource|undefined,artifactViews:{} as Record<string,DevelopmentViewState>,composers:initialComposers,bot:'developer',machine:'workstation',mode:'auto' as ConversationMode,query:'',searchRequested:false,selected:'artifact-demo',selectedForTask:'',panelTaskId:'',contextOpen:false,workPanel:'details' as 'details'|'plan'|'files'|'plugin',preview:false,previewWidth:.55,nav:true,confirmation:null as 'reset'|'empty'|null}),
 actions:{
  revealReference:(s,artifact:Artifact,reference:ContextReference,taskId='',remember=false)=>{if(remember&&s.selected!==artifact.id)s.resourceTrail.push({artifactId:s.selected});else if(!remember)s.resourceTrail=[];s.selected=artifact.id;s.selectedForTask=taskId;s.contextOpen=false;s.preview=true;s.documentSource=(reference.range??reference.codeRange)?{artifactId:artifact.id,range:(reference.range??reference.codeRange)!,request:(s.documentSource?.request??0)+1}:undefined;if(artifact.development&&reference.codeRange)s.artifactViews[artifact.id]={...(s.artifactViews[artifact.id]??developmentViewState(artifact.development)),mode:'code'};if(artifact.development&&reference.anchor)s.artifactViews[artifact.id]=revealDevelopment(s.artifactViews[artifact.id]??developmentViewState(artifact.development),reference.anchor)},
  previousResource:s=>{const previous=s.resourceTrail.pop();if(previous){s.selected=previous.artifactId;s.documentSource=undefined;s.contextOpen=false;s.preview=true}},
  artifactView:(s,artifact:Artifact,patch:Partial<DevelopmentViewState>)=>{if(artifact.development)s.artifactViews[artifact.id]={...(s.artifactViews[artifact.id]??developmentViewState(artifact.development)),...patch}},
  references:(s,refs:ContextReference[],key:string)=>{s.composers[key]={...composerFor(s.composers,key),references:refs}},
  reuseHistory:(s,task:Task,key:string)=>{s.composers[key]=continueFromHistory(composerFor(s.composers,key),task)},
  forkHistory:(s,turns:{task:Task;response:string}[],key='new')=>{s.composers[key]=forkComposer(turns)},
  reference:(s,reference:ContextReference,key:string,prompt?:string)=>{s.composers[key]=addComposerReference(composerFor(s.composers,key),reference,prompt)},
  submitted:(s,key:string,submitted:SubmittedDraft,resultKey:string,migrate:boolean)=>{const remaining=consumeSubmission(composerFor(s.composers,key),submitted);s.composers[key]=remaining;if(key==='new'&&migrate){s.composers[resultKey]={...remaining,connectorIds:submitted.connectorIds};s.composers[key]={draft:'',attachments:[]}}},
  submissionFailed:(s,key:string,submitted:SubmittedDraft)=>{s.composers[key]={...composerFor(s.composers,key),failed:submitted}},
  restoreSubmitted:(s,key:string)=>{s.composers[key]=restoreSubmission(composerFor(s.composers,key))},
  attachments:(s,v:ChatAttachment[],key:string)=>{const current=s.composers[key]??{draft:'',attachments:[]};s.composers[key]={...current,attachments:v}},draft:(s,v:string,key:string)=>{const current=s.composers[key]??{draft:'',attachments:[]};s.composers[key]={...current,draft:v}},bot:(s,v:string)=>{s.bot=v},machine:(s,v:string)=>{s.machine=v},mode:(s,v:ConversationMode)=>{s.mode=v},
  connectors:(s,ids:string[],key:string)=>{const current=s.composers[key]??{draft:'',attachments:[]};s.composers[key]={...current,connectorIds:ids}},
  search:(s,v:boolean)=>{s.searchRequested=v},
  query:(s,v:string)=>{s.query=v},selected:(s,id:string,taskId='')=>{s.resourceTrail=[];s.documentSource=undefined;s.selected=id;s.selectedForTask=taskId;s.contextOpen=false;s.preview=true},
  workPanel:(s,v:'details'|'plan'|'files'|'plugin',taskId?:string)=>{if(taskId!==undefined)s.panelTaskId=taskId;s.workPanel=v;s.contextOpen=true},context:(s,v:boolean)=>{s.contextOpen=v},
  confirmation:(s,v:'reset'|'empty'|null)=>{s.confirmation=v},
  previewWidth:(s,v:number)=>{s.previewWidth=v},preview:(s,v:boolean)=>{s.preview=v;if(!v)s.resourceTrail=[]},nav:(s)=>{s.nav=!s.nav},clear:(s)=>{s.resourceTrail=[];s.documentSource=undefined;s.contextOpen=false;s.artifactViews={};delete s.composers.new;s.query='';s.preview=false},resetComposers:(s)=>{s.composers={}},
 }})
}
export function uiFace(ctx:Context,actions:BoundActions<ReturnType<typeof createViewStore>>){
 const model=ctx.team
 const safe=async<T>(operation:()=>Promise<T>):Promise<T|undefined>=>{
  try{return await operation()}catch(error){model.notify(error instanceof Error?error.message:String(error));return undefined}
 }
 return {hooks:{data:{getSnapshot:model.getSnapshot,subscribe:model.subscribe},route:ctx.teamNavigation},panels:ctx.teamConversationPanels,
 go:ctx.teamNavigation.go,
 openReference:(reference:ContextReference,taskId?:string,remember=false)=>{const artifact=model.getSnapshot().artifacts.find(item=>item.id===reference.artifactId&&item.version===reference.version);if(!artifact){model.notify(text('referenceUnavailable'));return}actions.revealReference(artifact,reference,taskId,remember)},
 converse:(scope:string|undefined,prompt:string,bot:string,machine:string,attachments:ChatAttachment[]=[],connectorIds?:string[],references:ContextReference[]=[],mode:ConversationMode='auto')=>safe(()=>model.converse(scope,prompt,bot,machine,attachments,connectorIds,references,mode)),
 submitIntent:(scope:string,intent:Extract<ConversationIntent,{kind:'submit'}>)=>safe(async()=>{const id=await model.submitIntent(scope,intent);ctx.teamNavigation.go({page:'task',id});return id}),
 coordinator:(scope:string,bot:string)=>safe(()=>model.coordinator(scope,bot)),
 reactTask:(id:string,reaction:'up'|'down')=>safe(async()=>{await model.reactTask(id,reaction);return true}),
 toggleTodo:(id:string,index:number)=>safe(async()=>{await model.toggleTodo(id,index);return true}),
 renameConversation:(id:string,title:string)=>safe(async()=>{await model.renameConversation(id,title);return true}),
 pinConversation:(id:string)=>safe(async()=>{await model.pinConversation(id);return true}),
 favoriteConversation:(id:string)=>safe(async()=>{await model.favoriteConversation(id);return true}),
 archiveConversation:(id:string,archived:boolean)=>safe(async()=>{await model.archiveConversation(id,archived);return true}),
 setConversationDone:(id:string,done:boolean)=>safe(async()=>{await model.setConversationDone(id,done);return true}),
 setConversationUnread:(id:string,unread:boolean,silent=false)=>safe(async()=>{await model.setConversationUnread(id,unread,silent);return true}),
 create:(prompt:string,bot:string,machine:string,fail=false,attachments:ChatAttachment[]=[],connectorIds:string[]=[])=>safe(async()=>{const id=await model.create(prompt,bot,machine,fail,undefined,attachments,connectorIds);ctx.teamNavigation.go({page:'task',id});return id}),
 develop:(id:string,command:DevelopmentCommand,artifactId?:string)=>safe(async()=>{const next=await model.develop(id,command,artifactId);ctx.teamNavigation.go({page:'task',id:next});return next}),
 stop:(id:string)=>safe(()=>model.stop(id)),retry:(id:string)=>safe(()=>model.retry(id)),approve:(id:string,artifactId?:string)=>safe(()=>model.approve(id,artifactId)),
 goalStatus:(id:string,status:'active'|'paused')=>safe(()=>model.goalStatus(id,status)),
 followup:(id:string,prompt:string,attachments:ChatAttachment[]=[],connectorIds?:string[],mode:ConversationMode='auto')=>safe(async()=>{const next=await model.followup(id,prompt,attachments,connectorIds,undefined,[],mode);ctx.teamNavigation.go({page:'task',id:next});return next}),
 queue:(scope:string,prompt:string,bot:string,machine:string,attachments:ChatAttachment[]=[],connectorIds?:string[],references:ContextReference[]=[],mode:ConversationMode='auto')=>safe(()=>model.queue(scope,prompt,bot,machine,attachments,connectorIds,references,mode)),
 removeQueued:(id:string)=>safe(()=>model.removeQueued(id)),
 sendQueuedNow:(id:string)=>safe(()=>model.sendQueuedNow(id)),
 addAppConnection:(input:ConnectorInput)=>safe(()=>model.addAppConnection(input)),removeAppConnection:(id:string)=>safe(async()=>{await model.removeAppConnection(id);return true}),connectorFailure:(id:string)=>safe(async()=>{await model.connectorFailure(id);return true}),reconnectAppConnection:(id:string)=>safe(async()=>{await model.reconnectAppConnection(id);return true}),
 bot:(id:string)=>safe(()=>model.bot(id)),machine:(id:string)=>safe(()=>model.machine(id)),deploy:(id:string)=>safe(()=>model.deploy(id)),
 addConnection:(input:ConnectionInput)=>safe(async()=>{const id=await model.addConnection(input);ctx.teamNavigation.go({page:'machines',id});return id}),
 prepareRuntime:(id:string)=>safe(()=>model.prepareRuntime(id)),
 connectionFailure:(id:string)=>safe(()=>model.connectionFailure(id)),
 control:(id:string,action:'request'|'take'|'release')=>safe(()=>model.control(id,action)),
 feedback:(id:string,target:FeedbackTarget,content:string,anchor?:DevelopmentAnchor)=>safe(async()=>{await model.feedback(id,target,content,anchor);return true}),
 revise:(id:string,bot:string,contextTaskId?:string)=>safe(async()=>{const next=await model.revise(id,bot,contextTaskId);ctx.teamNavigation.go({page:'task',id:next});return next}),
 message:(message:string,taskId?:string)=>safe(async()=>{await model.message(message,taskId);return true}),
 openShare:(id:string)=>safe(async()=>{await model.openShare(id);return true}),
 share:(id:string)=>safe(async()=>{const key=await model.share(id);const share=model.getSnapshot().shares.find(g=>g.id===key);ctx.teamNavigation.go({page:'share',id:key,snapshot:share?JSON.stringify(share.artifact):undefined})}),
 revoke:(id:string)=>safe(()=>model.revoke(id)),theme:(theme:'light'|'dark')=>safe(()=>model.theme(theme)),
 reset:(empty=false)=>safe(async()=>{await model.reset(empty);clearChatReadingPositions();ctx.teamNavigation.go({page:'overview'});return true}),
 notify:(message:string)=>model.notify(message),download:(artifact:Artifact)=>{downloadArtifact(artifact);model.notify(text('downloadStarted'))}}
}
export type UIProps=InjectFace<ReturnType<typeof uiFace>>&PropsLocale<'team'>&PropsStore<ReturnType<typeof createViewStore>>
declare module '@deepseek-ai/cordis'{interface Context{teamView:ReturnType<typeof createViewStore>;teamConversationPanels:ReturnType<typeof createConversationPanels>}}
declare module '@deepseek-ai/dsh-client-ui-slots'{
 interface LocaleNamespaceMap{team:Word}
 interface SlotMap{'team.sidebar':{kind:'single';scope:'root'};'team.main':{kind:'keyed';scope:'root'};'team.preview':{kind:'single';scope:'root'};'team.conversation.extension':{kind:'keyed';scope:'root';owner:ConversationExtensionProps}}
}

