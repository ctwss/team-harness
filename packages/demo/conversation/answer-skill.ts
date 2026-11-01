import {validateReadyAttachments,type ChatAttachment} from '../attachments'
import type {Word} from '../i18n'

export type SkillScope='personal'|'project'|'team'
export interface SkillTarget {scope:SkillScope;installedVersion?:string;enabled?:boolean;required?:boolean}
/** A reply's simulated skill delivery; it never installs a real skill. */
export interface AnswerSkill {name:string;version:string;file:ChatAttachment;targets:SkillTarget[];defaultScope:SkillScope;simulated:true}

export function validAnswerSkill(value:unknown):value is AnswerSkill {
 if(!value||typeof value!=='object'||Array.isArray(value))return false
 const skill=value as Partial<AnswerSkill>
 if(Object.keys(skill).some(key=>!['name','version','file','targets','defaultScope','simulated'].includes(key))||typeof skill.name!=='string'||!skill.name.trim()||skill.name.length>200||typeof skill.version!=='string'||!skill.version.trim()||skill.version.length>100||skill.simulated!==true||!Array.isArray(skill.targets)||!skill.targets.length||skill.targets.length>3)return false
 if(skill.targets.some(target=>!target||typeof target!=='object'||Object.keys(target).some(key=>!['scope','installedVersion','enabled','required'].includes(key))||!['personal','project','team'].includes(target.scope)||target.installedVersion!==undefined&&(typeof target.installedVersion!=='string'||!target.installedVersion.trim()||target.installedVersion.length>100)||target.enabled!==undefined&&typeof target.enabled!=='boolean'||target.required!==undefined&&typeof target.required!=='boolean'||(target.enabled!==undefined||target.required!==undefined)&&!target.installedVersion||target.required===true&&target.enabled===false)||new Set(skill.targets.map(target=>target.scope)).size!==skill.targets.length||!skill.targets.some(target=>target.scope===skill.defaultScope))return false
 try{validateReadyAttachments([skill.file!]);return true}catch{return false}
}
export function answerSkillView(skill:AnswerSkill){
 const installed=skill.targets.find(target=>target.installedVersion===skill.version)
 return {installed,defaultTarget:skill.targets.find(target=>target.scope===skill.defaultScope)!}
}
export function answerSkillActionLabel(target:SkillTarget):Word {
 const updating=!!target.installedVersion
 return target.scope==='project'?(updating?'answerSkillUpdateProject':'answerSkillAddProject'):target.scope==='team'?(updating?'answerSkillUpdateTeam':'answerSkillAddTeam'):(updating?'answerSkillUpdatePersonal':'answerSkillAddPersonal')
}
export function answerSkillAddedLabel(scope:SkillScope):Word {return scope==='project'?'answerSkillAddedProject':scope==='team'?'answerSkillAddedTeam':'answerSkillAddedPersonal'}
export function applyAnswerSkillCommand(skill:AnswerSkill,scope:SkillScope,enabled?:boolean):void {
 const target=skill.targets.find(item=>item.scope===scope)
 if(enabled!==undefined){if(!target||typeof enabled!=='boolean'||target.installedVersion!==skill.version||target.required)throw new Error('Skill action is unavailable');target.enabled=enabled;return}
 if(!target||target.installedVersion===skill.version||answerSkillView(skill).installed)throw new Error('Skill action is unavailable')
 target.installedVersion=skill.version
}
