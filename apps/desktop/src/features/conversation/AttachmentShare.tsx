import {useEffect,useRef,useState} from 'react'
import {observeFloatingDetails} from '../../../../../packages/demo/browser/details-menu'
import {navigateRadioGroup} from '../../../../../packages/demo/browser/radio-group'
import {fileShareScopes,type FileShareCommand,type FileShareRecord,type FileShareScope} from '../../../../../packages/demo/conversation/file-share'
import {text as t} from '../../../../../packages/demo/i18n'
import {Icon} from '../../ui/Icon'
import '../../../../../packages/demo/visual/file-share.css'

const names={task:['fileShareTask','fileShareTaskHint','lock'],team:['fileShareTeam','fileShareTeamHint','team'],public:['fileSharePublic','fileSharePublicHint','globe']} as const
export function AttachmentShare({record,onAction,openRequest=0}:{record:FileShareRecord;onAction:(command:FileShareCommand)=>Promise<boolean|undefined>;openRequest?:number}){
 const menu=useRef<HTMLDetailsElement>(null),[busy,setBusy]=useState(false)
 useEffect(()=>menu.current?observeFloatingDetails(menu.current,'[data-file-share-panel]',480):undefined,[])
 useEffect(()=>{const node=menu.current;if(!node||!openRequest)return;node.open=true;const frame=requestAnimationFrame(()=>{if(node.isConnected&&node.open)node.querySelector<HTMLElement>('summary')?.focus({preventScroll:true})});return()=>cancelAnimationFrame(frame)},[openRequest])
 async function act(command:FileShareCommand){if(busy)return;setBusy(true);try{await onAction(command)}finally{setBusy(false)}}
 return <details ref={menu} className="th-file-share" data-testid="file-share"><summary aria-label={t('fileShareAction')} title={t('fileShareAction')}><Icon name="share" size={18}/></summary><div className="th-file-share-panel" data-file-share-panel role="region" aria-label={t('fileShareTitle')}>
  <div className="th-file-share-header">{t('fileShareTitle')}</div><div className="th-file-share-body">
   {record.status==='ready'?<><div role="radiogroup" aria-label={t('fileShareTitle')} onKeyDown={navigateRadioGroup}>{fileShareScopes(record).map((scope:FileShareScope)=>{const [label,hint,icon]=names[scope];return <button key={scope} type="button" role="radio" tabIndex={record.scope===scope?0:-1} aria-checked={record.scope===scope} data-file-share-scope={scope} disabled={!record.owner} aria-disabled={busy||undefined} className="th-file-share-option" onClick={()=>void act({type:'scope',expected:record.scope,value:scope})}><span className="th-file-share-icon"><Icon name={icon} size={16}/></span><span className="th-file-share-copy"><strong>{t(label)}</strong><small>{t(hint)}</small></span>{record.scope===scope&&<Icon name="check" size={18}/>}</button>})}</div>{!record.owner&&<p className="th-file-share-status">{t('fileShareOwnerOnly')}</p>}</>:<div role="status" className="th-file-share-status">{t(record.status==='loading'?'fileShareLoading':record.status==='blocked'?'fileShareBlocked':'fileShareError')}{record.status==='error'&&record.owner&&<button type="button" className="th-file-share-retry" disabled={busy} onClick={()=>void act({type:'retry'})}>{t('fileShareRetry')}</button>}</div>}
   <p className="th-file-share-mock">{t('fileShareMock')}</p>
  </div>
 </div></details>
}
