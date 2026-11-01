import {useEffect,useRef} from 'react'
import {observeDetailsMenu} from '../../../../../packages/demo/browser/details-menu'
import {observeReferenceHover} from '../../../../../packages/demo/browser/reference-hover'
import type {ExecutionTargetRequest as Request} from '../../../../../packages/demo/conversation/execution-target'
import {text as t} from '../../../../../packages/demo/i18n'
import {Icon} from '../../ui/Icon'
import '../../../../../packages/demo/visual/execution-target.css'
import '../../../../../packages/demo/visual/reference-hover.css'

export function ExecutionTargetRequest({request}:{request:Request}){
 const root=useRef<HTMLDetailsElement>(null)
 useEffect(()=>{if(!root.current)return;const releaseMenu=observeDetailsMenu(root.current),releaseHover=observeReferenceHover(root.current);return()=>{releaseMenu();releaseHover()}},[])
 const label=t(request.folderPath?'targetRequestFolder':'targetRequestSwitch'),device=request.kind==='device'?request.deviceName||request.deviceId:t('targetRequestCloud')
 const summary=[request.deviceName&&request.deviceId?`${t('targetRequestId')}: ${request.deviceId}`:'',request.folderPath?`${t('targetRequestPath')}: ${request.folderPath}`:'',t('targetRequestMock')].filter(Boolean).join('\n')
 return <details ref={root} className="th-target-request" data-target-request={request.kind} data-reference-hover-anchor data-hover-title={`${t('targetRequestDevice')}: ${device}`} data-hover-summary={summary}><summary title={label} data-reference-open><Icon name={request.folderPath?'folder':'machines'} size={14}/>{label}</summary><div className="th-target-request-panel" data-target-request-detail><div>{t('targetRequestDevice')}: {device}</div>{request.deviceName&&request.deviceId&&<div>{t('targetRequestId')}: {request.deviceId}</div>}{request.folderPath&&<div>{t('targetRequestPath')}: {request.folderPath}</div>}<small>{t('targetRequestMock')}</small></div></details>
}
