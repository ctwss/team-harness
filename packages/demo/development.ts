import type {Artifact, Task, Snapshot, Feedback} from './model'
import {text as t, type Word} from './i18n'

export type DevelopmentStage = 'brief'|'design'|'prototype'|'build'
export type DirectionId = 'clear'|'warm'|'night'
export type DevelopmentPage = 'home'|'topics'|'history'
export interface DevelopmentTurn {
 stage:DevelopmentStage
 /** Fixed behavior of this delivered family preview; absent on legacy fixtures. */
 familyRelease?:1|2|3
 /** Versioned behavior for the local focus-list sample. */
 focusRelease?:1|2
 /** Local reconstruction of the recorded expense-app preview. */
 expenseRelease?:1|2|3
 /** Explicit platform for project cards; absent for legacy development records. */
 projectPlatform?:'web'|'game'
 /** The recorded example showed unbracketed counts before its revision. */
 focusRecordedCounts?:true
 name:string
 direction:DirectionId
 changes:Partial<Record<DevelopmentElement,string>>
}
export type DevelopmentElement = 'home.title'|'home.action'|'topics.title'|'history.title'
export interface DevelopmentAnchor {page:DevelopmentPage;element:DevelopmentElement}
export interface DevelopmentCommand {stage:DevelopmentStage;direction?:DirectionId}
export type DevelopmentAction = {kind:'advance';taskId:string;artifactId?:string;command:DevelopmentCommand}|{kind:'feedback';artifactId:string;anchor:DevelopmentAnchor;content:string}|{kind:'revise';artifactId:string}

export const directions:readonly {id:DirectionId;title:Word;description:Word;number:string}[]=[
 {id:'clear',title:'devClear',description:'devClearDescription',number:'01'},
 {id:'warm',title:'devWarm',description:'devWarmDescription',number:'02'},
 {id:'night',title:'devNight',description:'devNightDescription',number:'03'},
]
export const developmentStages:readonly DevelopmentStage[]=['brief','design','prototype','build']
export const developmentPages:readonly DevelopmentPage[]=['home','topics','history']
const elements:readonly DevelopmentAnchor[]=[{page:'home',element:'home.title'},{page:'home',element:'home.action'},{page:'topics',element:'topics.title'},{page:'history',element:'history.title'}]
export const stageLabel=(stage:DevelopmentStage):Word=>({brief:'devBrief',design:'devDesign',prototype:'devPrototype',build:'devBuild'} as const)[stage]
export const developmentKind=(dev:DevelopmentTurn)=>dev.name===t('devFamilyName')?'family':dev.name===t('devSiteName')?'site':'notes'
export const pageLabel=(page:DevelopmentPage,dev?:DevelopmentTurn):Word=>page==='topics'&&dev&&developmentKind(dev)==='site'?'devCases':page==='topics'&&dev&&developmentKind(dev)==='notes'?'devLibrary':({home:'devHome',topics:'devTopics',history:'devHistory'} as const)[page]
export const elementLabel=(element:DevelopmentElement):Word=>({'home.title':'devHeading','home.action':'devMainAction','topics.title':'devTopicHeading','history.title':'devHistoryHeading'} as const)[element]
export const anchorLabel=(anchor:DevelopmentAnchor)=>t(pageLabel(anchor.page))+' · '+t(elementLabel(anchor.element))
export const isDevelopmentAnchor=(value:unknown):value is DevelopmentAnchor=>!!value&&typeof value==='object'&&elements.some(a=>a.page===Reflect.get(value,'page')&&a.element===Reflect.get(value,'element'))
export function isDevelopmentTurn(value:unknown):value is DevelopmentTurn {
 if(!value||typeof value!=='object')return false
 const v=value as Partial<DevelopmentTurn>
 return (v.familyRelease===undefined||[1,2,3].includes(v.familyRelease))&&(v.focusRelease===undefined||[1,2].includes(v.focusRelease))&&(v.expenseRelease===undefined||[1,2,3].includes(v.expenseRelease))&&(v.projectPlatform===undefined||['web','game'].includes(v.projectPlatform)&&!v.expenseRelease&&(!v.focusRelease||v.projectPlatform==='web'))&&(v.focusRecordedCounts===undefined||v.focusRecordedCounts===true&&v.focusRelease!==undefined)&&[v.familyRelease,v.focusRelease,v.expenseRelease].filter(Boolean).length<=1&&developmentStages.includes(v.stage as DevelopmentStage)&&typeof v.name==='string'&&v.name.length>0&&v.name.length<=60&&directions.some(d=>d.id===v.direction)&&!!v.changes&&typeof v.changes==='object'&&!Array.isArray(v.changes)&&Object.entries(v.changes).every(([key,text])=>elements.some(a=>a.element===key)&&typeof text==='string'&&text.length<=100)
}

/** Only software creation requests enter this scenario. Ordinary conversation keeps its existing route. */
export function initialDevelopment(prompt:string,feature?:'website'):DevelopmentTurn|undefined {
 if(!feature&&/^(?:请)?(?:解释|介绍|说明|为什么|如何|怎么|讨论|聊聊)/.test(prompt.trim()))return undefined
 if(!feature&&(!/(应用|app\b|官网|网页|网站|前端|小程序|软件|仪表盘|控制台)/i.test(prompt)||!/(做|创建|设计|开发|实现|制作|搭建|build|create|implement)/i.test(prompt)))return undefined
 const name=/亲子|猜猜|猜谜|你画我猜/.test(prompt)?t('devFamilyName'):feature==='website'||/官网|网站|网页/.test(prompt)?t('devSiteName'):t('devNotesName')
 const stage:DevelopmentStage=/直接|立即.*开发/.test(prompt)?'build':/原型/.test(prompt)?'prototype':/设计方向|设计风格|套.{0,6}设计|个.{0,6}设计|先.{0,6}设计/.test(prompt)?'design':'brief'
 return {name,stage,direction:'clear',changes:{}}
}
export function nextDevelopment(current:DevelopmentTurn,command:DevelopmentCommand):DevelopmentTurn {
 if(!developmentStages.includes(command.stage)||command.direction!==undefined&&!directions.some(d=>d.id===command.direction))throw new Error(t('invalid'))
 return {...current,stage:command.stage,direction:command.direction??current.direction,changes:{...current.changes}}
}
export function developmentPrompt(current:DevelopmentTurn,command:DevelopmentCommand):string {
 const direction=directions.find(d=>d.id===(command.direction??current.direction))!
 return t('devUseDirection')+'「'+t(direction.title)+'」，'+t(stageLabel(command.stage))+'：'+current.name
}
export function developmentTask(data:Snapshot,task:Task):Task|undefined {
 let current:Task|undefined=task
 const seen=new Set<string>()
 while(current&&!seen.has(current.id)){
  seen.add(current.id)
  if(current.development)return current
  current=data.tasks.find(t=>t.id===current?.parentTaskId)
 }
 return undefined
}
export function developmentArtifact(data:Snapshot,task:Task):Artifact|undefined {
 let fallback:Artifact|undefined
 let current:Task|undefined=task
 const seen=new Set<string>()
 while(current&&!seen.has(current.id)){
  seen.add(current.id)
  const artifact=data.artifacts.find(a=>a.id===current?.artifactId)
  if(artifact?.development)return artifact
  fallback??=artifact
  current=data.tasks.find(t=>t.id===current?.parentTaskId)
 }
 return fallback
}
export function developmentValue(dev:DevelopmentTurn,element:DevelopmentElement):string {
 if(dev.changes[element])return dev.changes[element]!
 if(element==='home.action'&&dev.familyRelease)return t('familyConfirm')
 const family=dev.name===t('devFamilyName'),site=dev.name===t('devSiteName')
 return t(element==='home.title'?family?'devFamilyHeading':site?'devSiteHeading':'devNotesHeading':element==='home.action'?family?'devFamilyAction':site?'devSiteAction':'devNotesAction':element==='topics.title'?family?'devTopicHeading':pageLabel('topics',dev):'devHistoryHeading')
}
export function developmentChanges(dev:DevelopmentTurn){
 return elements.flatMap(({element})=>dev.changes[element]?[{element,label:t(elementLabel(element)),value:dev.changes[element]!}]:[])
}
export function revisedDevelopment(dev:DevelopmentTurn,comments:Feedback[]):DevelopmentTurn {
 const changes={...dev.changes}
 for(const comment of comments){
  if(!comment.anchor)continue
  const explicit=comment.content.match(/[「“"]([^」”"\n]{1,100})[」”"]/)?.[1]??comment.content.match(/(?:改为|改成|改叫|替换为)[：:\s]*([^，。\n]{1,100})/)?.[1]
  changes[comment.anchor.element]=explicit??t(comment.anchor.element==='home.action'?'devRevisedAction':'devRevisedHeading')
 }
 return {...dev,changes}
}
export function developmentAnswer(dev:DevelopmentTurn):string {
 const copy:Record<DevelopmentStage,Word>={brief:'devBriefReply',design:'devDesignReply',prototype:'devPrototypeReply',build:'devBuildReply'}
 return '### '+dev.name+'\n\n'+t(copy[dev.stage])
}
export const developmentPlan=()=>[t('devChooseScope'),t('devConfirmPages'),t('devDeliverPreview')]
export function developmentTodos(stage:DevelopmentStage,complete:boolean){
 return developmentPlan().map((title,index)=>({title,status:(index<(stage==='brief'?0:stage==='design'?1:2)||index===2&&stage==='build'&&complete?'done':'active') as 'done'|'active'}))
}
export function developmentSource(dev:DevelopmentTurn):string {
 return '// '+t('devSourceNote')+'\nexport const app = '+JSON.stringify({name:dev.name,direction:dev.direction,pages:developmentPages.map(id=>({id,title:id==='home'?developmentValue(dev,'home.title'):t(pageLabel(id,dev))})),changes:dev.changes,...(dev.familyRelease?{familyRelease:dev.familyRelease}:{}),...(dev.focusRelease?{focusRelease:dev.focusRelease}:{}),...(dev.expenseRelease?{expenseRelease:dev.expenseRelease}:{}),...(dev.projectPlatform?{projectPlatform:dev.projectPlatform}:{}),...(dev.focusRecordedCounts?{focusRecordedCounts:true}:{})},null,2)
}

export interface DemoItem {id:string;title:string;detail:string;symbol:string}
export function developmentItems(dev:DevelopmentTurn):readonly DemoItem[] {
 if(developmentKind(dev)==='site')return [{id:'product',title:t('devCaseProduct'),detail:t('devCaseProductDetail'),symbol:'01'},{id:'design',title:t('devCaseDesign'),detail:t('devCaseDesignDetail'),symbol:'02'},{id:'build',title:t('devCaseBuild'),detail:t('devCaseBuildDetail'),symbol:'03'}]
 if(dev.name===t('devFamilyName'))return [
  {id:'cat',title:t('devCat'),detail:t('devAnimal'),symbol:'🐈'},
  {id:'sunflower',title:t('devSunflower'),detail:t('devPlant'),symbol:'🌻'},
  {id:'orange',title:t('devOrange'),detail:t('devFruit'),symbol:'🍊'},
 ]
 return [
  {id:'idea',title:t('devIdea'),detail:t('devIdeaDetail'),symbol:'✳'},
  {id:'moment',title:t('devMoment'),detail:t('devMomentDetail'),symbol:'◒'},
  {id:'tomorrow',title:t('devTomorrow'),detail:t('devTomorrowDetail'),symbol:'↗'},
 ]
}
