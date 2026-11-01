import {text} from '../i18n'

/** Identity and display status captured for a project initialization event. */
export interface ProjectCardData {id:string;status:'running'|'succeeded'|'failed';platform:'web'|'mobile'|'game';fromAttached?:boolean;sourceTitle?:string;features?:string[];targetArtifactId?:string;readOnly?:boolean}
const named=(value:unknown,max:number)=>typeof value==='string'&&!!value.trim()&&value.length<=max
export function validProjectCard(value:ProjectCardData):boolean {
 return !!value&&typeof value==='object'&&Object.keys(value).every(key=>['id','status','platform','fromAttached','sourceTitle','features','targetArtifactId','readOnly'].includes(key))&&named(value.id,200)&&['running','succeeded','failed'].includes(value.status)&&['web','mobile','game'].includes(value.platform)&&(value.fromAttached===undefined||typeof value.fromAttached==='boolean')&&(value.readOnly===undefined||typeof value.readOnly==='boolean')&&(value.sourceTitle===undefined||named(value.sourceTitle,500))&&(value.targetArtifactId===undefined||named(value.targetArtifactId,200))&&(value.features===undefined||Array.isArray(value.features)&&value.features.length<=30&&value.features.every(feature=>named(feature,200))&&new Set(value.features).size===value.features.length)
}
export function projectCardStatus(project:ProjectCardData):string {
 return text(project.fromAttached?(project.status==='running'?'projectLoading':project.status==='failed'?'projectLoadFailed':'projectLoaded'):(project.status==='running'?'projectInitializing':project.status==='failed'?'projectInitFailed':'projectInitialized'))
}
