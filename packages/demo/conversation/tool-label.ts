import type {WorkTraceItem} from '../model'
import {text} from '../i18n'
import {sourceToolIcon} from './tool-presentation'
import type {IconName} from '../icons'

/** Skill identity is emitted by the event; a filename alone is never treated as a skill. */
export function toolLabel(item:Extract<WorkTraceItem,{type:'tool'}>){
 const skill=item.skill
 if(!skill)return item.title
 const owners={user:'skillOwnerUser',team:'skillOwnerTeam',official:'skillOwnerOfficial',project:'skillOwnerProject'} as const
 const owner=skill.duplicateName&&skill.owner?'（'+text(owners[skill.owner])+'）':''
 return text('skillLoading').replace('{name}',skill.name)+owner
}
export function toolDetailIcon(item:Extract<WorkTraceItem,{type:'tool'}>):IconName {
 if(item.skill)return 'bookOpen'
 const source=sourceToolIcon(item);if(source)return source
 if(item.tool==='integration')return 'browser'
 if(item.tool==='terminal'||item.tool==='team'||item.tool==='browser')return item.tool
 return 'tasks'
}
export function toolSkillPath(item:Extract<WorkTraceItem,{type:'tool'}>){return item.skill&&item.output?.kind==='file'?item.output.path:undefined}
