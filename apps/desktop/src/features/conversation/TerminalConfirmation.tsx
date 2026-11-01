import {useState} from 'react'
import {Modal} from '@deepseek-ai/dsh-client-ui-primitives'
import {Menu} from '../../framework/Menu'
import type {TaskQuestion} from '../../../../../packages/demo/conversation/question'
import {text as t} from '../../../../../packages/demo/i18n'
import {Icon} from '../../ui/Icon'

export function TerminalConfirmation({question,active,submitting,onChoose,onExplain}:{question:TaskQuestion;active:boolean;submitting:boolean;onChoose:(id:string,acknowledgements?:string[])=>void;onExplain:(prompt:string)=>void}){
 const [menu,setMenu]=useState(false),[confirm,setConfirm]=useState(false),request=question.approval,terminal=question.terminalConfirmation
 if(!terminal||request?.kind!=='terminal')return null
 const enabled=active&&!terminal.readOnly&&!question.response
 return <><section id={'question-'+question.id} className="th-terminal-confirm" data-testid="terminal-confirmation" data-question-id={enabled?question.id:undefined} data-terminal-action={terminal.toolEventId} tabIndex={-1}>
  <header><Icon name="terminal" size={20}/><strong>{t('terminalConfirmTitle')}</strong></header>
  {request.purpose&&<p>{request.purpose}</p>}<div className="th-terminal-code"><strong>Bash</strong><pre>{request.target}</pre></div>
  <small>{t('terminalConfirmHint')}</small>
  {enabled?<div className="th-terminal-actions"><button type="button" data-terminal-explain disabled={submitting} onClick={()=>onExplain(t('terminalExplainPrompt')+' '+request.target)}>{t('terminalExplain')}</button><span className="th-terminal-spacer"/><button type="button" data-terminal-choice="deny" disabled={submitting} onClick={()=>onChoose('deny')}>{t('terminalDeny')}</button><button type="button" data-terminal-choice="allow" disabled={submitting} onClick={()=>onChoose('allow')}>{t('terminalAllowOnce')}</button><Menu open={menu} onClose={()=>setMenu(false)} portal autoFocus side="bottom" align="end" items={[{id:'always',label:t('terminalAllowTask')},...(terminal.folderAttached?[{id:'folder',label:t('terminalAllowFolder').replace('{folder}',terminal.folder!)}]:[])]} onSelect={id=>{setMenu(false);if(id==='always')setConfirm(true);else if(id==='folder')onChoose('folder')}} anchor={<button type="button" className="th-terminal-menu-trigger" data-terminal-menu aria-label={t('terminalMore')} aria-haspopup="menu" aria-expanded={menu} disabled={submitting} onClick={()=>setMenu(!menu)}><Icon name="down" size={16}/></button>}/></div>:<p>{t(terminal.readOnly?'terminalReadOnly':'questionStopped')}</p>}
 </section><Modal open={confirm} title={t('terminalConfirmAlways')} onClose={()=>setConfirm(false)} headless backdropBlur={false} className="th-terminal-dialog"><h2>{t('terminalConfirmAlways')}</h2><p>{t('terminalConfirmHint')}</p><footer><button type="button" onClick={()=>setConfirm(false)}>{t('close')}</button><button type="button" data-terminal-confirm disabled={submitting} onClick={()=>{setConfirm(false);onChoose('always',['terminal-confirm'])}}>{t('terminalConfirmButton')}</button></footer></Modal></>
}
