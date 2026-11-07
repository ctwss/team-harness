import type {Artifact,Snapshot} from '../model'
import {artifactVersions} from '../artifacts/queries'
import {conversationScope,conversationTask} from '../collaboration'

/** A local project registry entry; it never represents a remote project service. */
export interface LocalProject {id:string;name:string;websiteFamilyId?:string}
/** The local project registry used by the demo even before a snapshot stores one. */
export const defaultLocalProjects:LocalProject[]=[{id:'project-starlight',name:'Starlight 官网',websiteFamilyId:'website-project-starlight'},{id:'project-expense',name:'报销助手'}]
export type InviteStatus='pending'|'rejected'|'frozen'
export type InviteRole='team'|'external'|'personal'
export interface InviteMeta {status?:InviteStatus;role?:InviteRole}
/** Local simulation of a project's version selection and publication. */
export interface ProjectDelivery {familyId:string;headArtifactId:string;activeArtifactId:string;publishedArtifactId?:string;publishedUrl?:string;visibility?:'private'|'team'|'link'|'public';readOnly?:boolean;autoPublish?:boolean;publishError?:string;invitedEmails?:string[];inviteMeta?:Record<string,InviteMeta>;projectId?:string}
export type ProjectDeliveryCommand={kind:'publish';expectedActiveArtifactId:string;visibility:'private'|'team'|'link'|'public'}|{kind:'rollback';expectedActiveArtifactId:string}|{kind:'set-auto-publish';expectedActiveArtifactId:string;enabled:boolean}|{kind:'add-invite'|'remove-invite';expectedActiveArtifactId:string;email:string}|{kind:'add-to-project';expectedActiveArtifactId:string;projectId:string;projectName:string}
/** Only explicitly recorded HTTP(S) addresses can be presented or encoded. */
export function projectPublishedUrl(value:unknown):string|undefined {
 if(typeof value!=='string'||value.length>2048)return
 try{const url=new URL(value);if(!['http:','https:'].includes(url.protocol)||url.username||url.password||url.href.length>2048)return;return url.href}catch{return}
}
export function projectInviteEmail(value:string):string|undefined {
 const email=value.trim().toLowerCase()
 return email.length<=254&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)?email:undefined
}
/** Validate the local project registry; duplicates or unsafe ids are rejected. */
export function validLocalProjects(value:unknown):value is LocalProject[] {
 if(!Array.isArray(value)||value.length>50)return false
 const ids=new Set<string>()
 return value.every(project=>{
  if(!project||typeof project!=='object'||Array.isArray(project)||Object.keys(project).some(key=>!['id','name','websiteFamilyId'].includes(key)))return false
  const id=Reflect.get(project,'id'),name=Reflect.get(project,'name'),website=Reflect.get(project,'websiteFamilyId')
  if(typeof id!=='string'||!id.trim()||id.length>120||ids.has(id)||typeof name!=='string'||!name.trim()||name.length>200||website!==undefined&&(typeof website!=='string'||!website.trim()||website.length>200))return false
  ids.add(id);return true
 })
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
 const projectRecord=saved?.projectId?data.projects?.find(item=>item.id===saved.projectId):undefined
 return {platform,familyId:root.id,head:visibleHead,active,published,publishedUrl:published&&saved?.visibility!=='private'?projectPublishedUrl(saved?.publishedUrl):undefined,visibility:published?saved?.visibility:undefined,autoPublish:!!saved?.autoPublish,publishError:saved?.publishError,invitedEmails:saved?.invitedEmails??[],inviteMeta:saved?.inviteMeta??{},projectId:projectRecord?.id,projectName:projectRecord?.name,projects:data.projects??defaultLocalProjects,readOnly:!!saved?.readOnly,canManage}
}
export function validProjectDeliveries(data:Snapshot):boolean {
 const records=data.projectDeliveries
 if(records===undefined)return true
 if(!Array.isArray(records)||new Set(records.map(item=>item?.familyId)).size!==records.length)return false
 return records.every(item=>{
  if(!item||typeof item!=='object'||Object.keys(item).some(key=>!['familyId','headArtifactId','activeArtifactId','publishedArtifactId','publishedUrl','visibility','readOnly','autoPublish','publishError','invitedEmails','inviteMeta','projectId'].includes(key))||typeof item.familyId!=='string'||typeof item.headArtifactId!=='string'||typeof item.activeArtifactId!=='string'||item.publishedArtifactId!==undefined&&typeof item.publishedArtifactId!=='string'||item.publishedUrl!==undefined&&(!item.publishedArtifactId||!projectPublishedUrl(item.publishedUrl))||item.visibility!==undefined&&!['private','team','link','public'].includes(item.visibility)||item.readOnly!==undefined&&typeof item.readOnly!=='boolean'||item.autoPublish!==undefined&&typeof item.autoPublish!=='boolean'||item.publishError!==undefined&&(typeof item.publishError!=='string'||!item.publishError.trim()||item.publishError.length>2000)||item.invitedEmails!==undefined&&(!Array.isArray(item.invitedEmails)||item.invitedEmails.length>50||item.invitedEmails.some(email=>typeof email!=='string'||projectInviteEmail(email)!==email)||new Set(item.invitedEmails).size!==item.invitedEmails.length))return false
  const emails=item.invitedEmails??[]
  if(item.inviteMeta!==undefined){
   if(!item.inviteMeta||typeof item.inviteMeta!=='object'||Array.isArray(item.inviteMeta))return false
   for(const [email,meta] of Object.entries(item.inviteMeta)){
    if(!emails.includes(email)||!meta||typeof meta!=='object'||Array.isArray(meta)||Object.keys(meta).some(key=>!['status','role'].includes(key))||meta.status!==undefined&&!['pending','rejected','frozen'].includes(meta.status)||meta.role!==undefined&&!['team','external','personal'].includes(meta.role))return false
   }
  }
  if(item.projectId!==undefined&&(typeof item.projectId!=='string'||!item.projectId.trim()||item.projectId.length>120||!data.projects?.some(project=>project.id===item.projectId)))return false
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
  if(Object.keys(command).some(key=>!['kind','expectedActiveArtifactId','visibility'].includes(key))||artifact.id!==view.active.id||!['private','team','link','public'].includes(command.visibility))throw new Error('模拟发布选项无效')
 }else if(command.kind==='rollback'){
  if(Object.keys(command).some(key=>!['kind','expectedActiveArtifactId'].includes(key))||artifact.id===view.active.id)throw new Error('模拟回滚选项无效')
 }else if(command.kind==='set-auto-publish'){
  if(Object.keys(command).some(key=>!['kind','expectedActiveArtifactId','enabled'].includes(key))||artifact.id!==view.active.id||typeof command.enabled!=='boolean')throw new Error('模拟自动发布选项无效')
 }else if(command.kind==='add-invite'||command.kind==='remove-invite'){
  const email=typeof command.email==='string'?projectInviteEmail(command.email):undefined
  if(Object.keys(command).some(key=>!['kind','expectedActiveArtifactId','email'].includes(key))||artifact.id!==view.active.id||!email||command.kind==='add-invite'&&(view.invitedEmails.length>=50||view.invitedEmails.includes(email))||command.kind==='remove-invite'&&!view.invitedEmails.includes(email))throw new Error('模拟成员选项无效')
 }else if(command.kind==='add-to-project'){
  if(Object.keys(command).some(key=>!['kind','expectedActiveArtifactId','projectId','projectName'].includes(key))||artifact.id!==view.active.id||typeof command.projectId!=='string'||!command.projectId.trim()||command.projectId.length>120||typeof command.projectName!=='string'||!command.projectName.trim()||command.projectName.length>200)throw new Error('模拟项目关联无效')
 }else throw new Error('模拟项目操作无效')
 const records=data.projectDeliveries??(data.projectDeliveries=[])
 let saved=records.find(item=>item.familyId===view.familyId)
 if(!saved){saved={familyId:view.familyId,headArtifactId:view.head.id,activeArtifactId:view.active.id};records.push(saved)}
 saved.headArtifactId=view.head.id
 if(command.kind==='publish'){saved.activeArtifactId=view.active.id;saved.publishedArtifactId=artifact.id;saved.visibility=command.visibility;delete saved.publishError}
 else if(command.kind==='rollback')saved.activeArtifactId=artifact.id
 else if(command.kind==='set-auto-publish')saved.autoPublish=command.enabled
 else if(command.kind==='add-to-project'){
  const projects=data.projects??(data.projects=defaultLocalProjects.map(item=>({...item})))
  let project=projects.find(item=>item.id===command.projectId)
  if(!project){if(projects.length>=50)throw new Error('模拟项目数量已达上限');project={id:command.projectId,name:command.projectName};projects.push(project)}
  else project.name=command.projectName
  if(saved.projectId&&saved.projectId!==project.id){const previous=projects.find(item=>item.id===saved.projectId);if(previous?.websiteFamilyId===view.familyId)delete previous.websiteFamilyId}
  for(const record of records)if(record.familyId!==view.familyId&&record.projectId===project.id)delete record.projectId
  project.websiteFamilyId=view.familyId;saved.projectId=project.id
 }else{
  const email=projectInviteEmail(command.email)!
  if(command.kind==='add-invite'){saved.invitedEmails=[...view.invitedEmails,email];saved.inviteMeta={...(view.inviteMeta??{}),[email]:{status:'pending',role:visibilityRole(view.visibility)}}}
  else{saved.invitedEmails=view.invitedEmails.filter(item=>item!==email);if(saved.inviteMeta)delete saved.inviteMeta[email]}
 }
}
function visibilityRole(visibility:'private'|'team'|'link'|'public'|undefined):InviteRole{return visibility==='team'?'team':visibility==='private'?'personal':'external'}
