import type {AnswerSkill,SkillScope} from '../../../../../packages/demo/conversation/answer-skill'
import {text as t} from '../../../../../packages/demo/i18n'
import {Icon} from '../../ui/Icon'
import {AnswerSkillActions} from './AnswerSkillActions'

export function AnswerSkillCard({skill,onOpen,onAction,onTry}:{skill:AnswerSkill;onOpen:(trigger:HTMLElement)=>void;onAction?:(scope:SkillScope)=>Promise<boolean|undefined>;onTry?:()=>void}){
 return <article className="th-answer-skill" data-answer-skill={skill.name}>
  <button type="button" className="th-answer-skill-open" onClick={event=>onOpen(event.currentTarget)}><span className="th-answer-skill-icon"><Icon name="sparkles" size={16}/></span><span><strong>{skill.name}</strong><small>{t('answerSkillKind')} · {skill.version}</small></span></button>
  <AnswerSkillActions skill={skill} onAction={onAction} onTry={onTry}/>
  <small className="th-answer-skill-mock">{t('answerSkillMock')}</small>
 </article>
}
