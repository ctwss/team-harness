import {useEffect,useRef,useState} from 'react'
import {Modal} from '@deepseek-ai/dsh-client-ui-primitives'
import {observeDetailsMenu} from '../../../../../packages/demo/browser/details-menu'
import {answerSkillActionLabel,answerSkillAddedLabel,answerSkillView,type AnswerSkill,type SkillScope} from '../../../../../packages/demo/conversation/answer-skill'
import {text as t} from '../../../../../packages/demo/i18n'
import {Icon} from '../../ui/Icon'

/** Shared by the answer card and its file reader; actions only update the recorded mock. */
export function AnswerSkillActions({skill,onAction,onTry,showToggle,onToggle}:{skill:AnswerSkill;onAction?:(scope:SkillScope)=>Promise<boolean|undefined>;onTry?:()=>void;showToggle?:boolean;onToggle?:(scope:SkillScope,enabled:boolean)=>Promise<boolean|undefined>}){
 const view=answerSkillView(skill),menu=useRef<HTMLDetailsElement>(null),[confirm,setConfirm]=useState<SkillScope>(),[busy,setBusy]=useState(false)
 useEffect(()=>menu.current?observeDetailsMenu(menu.current):undefined,[view.installed,onAction])
 async function act(scope:SkillScope){if(!onAction||busy)return;setBusy(true);try{await onAction(scope)}finally{setBusy(false)}}
 async function toggle(scope:SkillScope,enabled:boolean){if(!onToggle||busy)return;setBusy(true);try{await onToggle(scope,enabled)}finally{setBusy(false)}}
 function choose(scope:SkillScope){const target=skill.targets.find(item=>item.scope===scope);if(!target)return;if(target.installedVersion)setConfirm(scope);else void act(scope)}
 return <>{view.installed?<><span className="th-answer-skill-added"><Icon name="check" size={14}/>{t(answerSkillAddedLabel(view.installed.scope))}</span>{onTry&&<div className="th-answer-skill-actions"><button type="button" data-answer-skill-try onClick={onTry}>{t('answerSkillTry')}</button></div>}{showToggle&&<label className="th-file-skill-toggle" title={view.installed.required?t('answerSkillRequired'):undefined}>{t('answerSkillEnable')}<input type="checkbox" data-answer-skill-enabled checked={view.installed.enabled!==false} disabled={!onToggle||busy||view.installed.required} onChange={event=>void toggle(view.installed!.scope,event.currentTarget.checked)}/></label>}</>:onAction&&<div className="th-answer-skill-actions"><button type="button" disabled={busy} onClick={()=>choose(view.defaultTarget.scope)}>{t(answerSkillActionLabel(view.defaultTarget))}</button>{skill.targets.length>1&&<details ref={menu} className="th-answer-skill-menu"><summary aria-label={t('answerSkillMore')}><Icon name="down" size={16}/></summary><div>{skill.targets.map(target=><button type="button" key={target.scope} disabled={busy} onClick={event=>{event.currentTarget.closest('details')?.removeAttribute('open');choose(target.scope)}}>{t(answerSkillActionLabel(target))}</button>)}</div></details>}</div>}
 <Modal open={!!confirm} title={t('answerSkillUpdateTitle')} onClose={()=>setConfirm(undefined)} headless backdropBlur={false} className="th-terminal-dialog"><h2>{t('answerSkillUpdateTitle')}</h2><p>{t('answerSkillUpdateHint')}</p><footer><button type="button" onClick={()=>setConfirm(undefined)}>{t('close')}</button><button type="button" data-answer-skill-confirm disabled={busy} onClick={()=>{const scope=confirm;setConfirm(undefined);if(scope)void act(scope)}}>{t('answerSkillConfirm')}</button></footer></Modal></>
}
