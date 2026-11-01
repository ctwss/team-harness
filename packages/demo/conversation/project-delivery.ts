import type {Artifact,Snapshot} from '../model'
import {artifactVersions} from '../artifacts/queries'
import {conversationScope,conversationTask} from '../collaboration'

/** Local simulation of a project's version selection and publication. */
export interface ProjectDelivery {familyId:string;headArtifactId:string;activeArtifactId:string;publishedArtifactId?:string;publishedUrl?:string;visibility?:'private'|'link'|'public';readOnly?:boolean;autoPublish?:boolean;publishError?:string;invitedEmails?:string[]}
export type ProjectDeliveryCommand={kind:'publish';expectedActiveArtifactId:string;visibility:'private'|'link'|'public'}|{kind:'rollback';expectedActiveArtifactId:string}|{kind:'set-auto-publish';expectedActiveArtifactId:string;enabled:boolean}|{kind:'add-invite'|'remove-invite';expectedActiveArtifactId:string;email:string}
/** Only explicitly recorded HTTP(S) addresses can be presented or encoded. */
export function projectPublishedUrl(value:unknown):string|undefined {
 if(typeof value!=='string'||value.length>2048)return
 try{const url=new URL(value);if(!['http:','https:'].includes(url.protocol)||url.username||url.password||url.href.length>2048)return;return url.href}catch{return}
}
export function projectInviteEmail(value:string):string|undefined {
 const email=value.trim().toLowerCase()
 return email.length<=254&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)?email:undefined
}
export function projectPlatform(artifact:Artifact):'mobile'|'web'|'game'|undefined {
 const development=artifact.development
 if(development?.stage!=='build')return undefined
 return development.expenseRelease?'mobile':development.focusRelease?'web':development.projectPlatform
}
function family(data:Snapshot,artifact:Artifact){
 const scope=conversationScope(data,artifact.taskId)
 const platform=projectPlatform(artifact)
 return artifactVersions(data,artifact).filter(item=>platform&&projectPlatform(item)===platform&&conversationScope(data,item.taskId)===scope)
}
export function projectDeliveryView(data:Snapshot,artifact:Artifact,viewTaskId?:string){
 const platform=projectPlatform(artifact)
 if(!platform)return undefined
 const versions=family(data,artifact),head=versions[0],root=versions.at(-1)
 if(!head||!root)return undefined
 const saved=data.projectDeliveries?.find(item=>item.familyId===root.id)
 const ambiguous=versions[1]?.version===head.version
 if(ambiguous&&!viewTaskId)return undefined
 let visible=versions
 if(viewTaskId){
  const tasks=new Map(data.tasks.map(task=>[task.id,task])),seen=new Set<string>()
  let current=conversationTask(data,viewTaskId)
  while(current&&!seen.has(current.id)){seen.add(current.id);current=tasks.get(current.parentTaskId??'')}
  visible=versions.filter(item=>seen.has(item.taskId))
 }
 const visibleHead=visible[0]
 if(!visibleHead||visible[1]?.version===visibleHead.version)return undefined
 const globalActive=!ambiguous&&saved?.headArtifactId===head.id?versions.find(item=>item.id===saved.activeArtifactId)??head:head
 const canManage=!ambiguous&&visibleHead.id===head.id&&visible.some(item=>item.id===globalActive.id)&&!saved?.readOnly
 const active=visible.find(item=>item.id===globalActive.id)??visibleHead
 const published=saved?.publishedArtifactId?visible.find(item=>item.id===saved.publishedArtifactId):undefined
 return {platform,familyId:root.id,head:visibleHead,active,published,publishedUrl:published&&saved?.visibility!=='private'?projectPublishedUrl(saved?.publishedUrl):undefined,visibility:published?saved?.visibility:undefined,autoPublish:!!saved?.autoPublish,publishError:saved?.publishError,invitedEmails:saved?.invitedEmails??[],readOnly:!!saved?.readOnly,canManage}
}
export function validProjectDeliveries(data:Snapshot):boolean {
 const records=data.projectDeliveries
 if(records===undefined)return true
 if(!Array.isArray(records)||new Set(records.map(item=>item?.familyId)).size!==records.length)return false
 return records.every(item=>{
  if(!item||typeof item!=='object'||Object.keys(item).some(key=>!['familyId','headArtifactId','activeArtifactId','publishedArtifactId','publishedUrl','visibility','readOnly','autoPublish','publishError','invitedEmails'].includes(key))||typeof item.familyId!=='string'||typeof item.headArtifactId!=='string'||typeof item.activeArtifactId!=='string'||item.publishedArtifactId!==undefined&&typeof item.publishedArtifactId!=='string'||item.publishedUrl!==undefined&&(!item.publishedArtifactId||!projectPublishedUrl(item.publishedUrl))||item.visibility!==undefined&&!['private','link','public'].includes(item.visibility)||item.readOnly!==undefined&&typeof item.readOnly!=='boolean'||item.autoPublish!==undefined&&typeof item.autoPublish!=='boolean'||item.publishError!==undefined&&(typeof item.publishError!=='string'||!item.publishError.trim()||item.publishError.length>2000)||item.invitedEmails!==undefined&&(!Array.isArray(item.invitedEmails)||item.invitedEmails.length>50||item.invitedEmails.some(email=>typeof email!=='string'||projectInviteEmail(email)!==email)||new Set(item.invitedEmails).size!==item.invitedEmails.length))return false
  const root=data.artifacts.find(artifact=>artifact.id===item.familyId)
  if(!root||!projectPlatform(root))return false
  const versions=family(data,root),ids=new Set(versions.map(version=>version.id))
  return versions.at(-1)?.id===root.id&&ids.has(item.headArtifactId)&&ids.has(item.activeArtifactId)&&(item.publishedArtifactId===undefined||ids.has(item.publishedArtifactId))&&(item.publishedArtifactId===undefined?item.visibility===undefined:item.visibility!==undefined)
 })
}
export function applyProjectDeliveryCommand(data:Snapshot,artifactId:string,command:ProjectDeliveryCommand):void {
 const artifact=data.artifacts.find(item=>item.id===artifactId),view=artifact&&projectDeliveryView(data,artifact)
 if(!artifact||!view||view.readOnly||!command||typeof command!=='object'||command.expectedActiveArtifactId!==view.active.id)throw new Error('项目版本或权限已变化')
 if(command.kind==='publish'){
  if(Object.keys(command).some(key=>!['kind','expectedActiveArtifactId','visibility'].includes(key))||artifact.id!==view.active.id||!['private','link','public'].includes(command.visibility))throw new Error('模拟发布选项无效')
 }else if(command.kind==='rollback'){
  if(Object.keys(command).some(key=>!['kind','expectedActiveArtifactId'].includes(key))||artifact.id===view.active.id)throw new Error('模拟回滚选项无效')
 }else if(command.kind==='set-auto-publish'){
  if(Object.keys(command).some(key=>!['kind','expectedActiveArtifactId','enabled'].includes(key))||artifact.id!==view.active.id||typeof command.enabled!=='boolean')throw new Error('模拟自动发布选项无效')
 }else if(command.kind==='add-invite'||command.kind==='remove-invite'){
  const email=typeof command.email==='string'?projectInviteEmail(command.email):undefined
  if(Object.keys(command).some(key=>!['kind','expectedActiveArtifactId','email'].includes(key))||artifact.id!==view.active.id||!email||command.kind==='add-invite'&&(view.invitedEmails.length>=50||view.invitedEmails.includes(email))||command.kind==='remove-invite'&&!view.invitedEmails.includes(email))throw new Error('模拟成员选项无效')
 }else throw new Error('模拟项目操作无效')
 const records=data.projectDeliveries??(data.projectDeliveries=[])
 let saved=records.find(item=>item.familyId===view.familyId)
 if(!saved){saved={familyId:view.familyId,headArtifactId:view.head.id,activeArtifactId:view.active.id};records.push(saved)}
 saved.headArtifactId=view.head.id
 if(command.kind==='publish'){saved.activeArtifactId=view.active.id;saved.publishedArtifactId=artifact.id;saved.visibility=command.visibility;delete saved.publishError}
 else if(command.kind==='rollback')saved.activeArtifactId=artifact.id
 else if(command.kind==='set-auto-publish')saved.autoPublish=command.enabled
 else {const email=projectInviteEmail(command.email)!;saved.invitedEmails=command.kind==='add-invite'?[...view.invitedEmails,email]:view.invitedEmails.filter(item=>item!==email)}
}
