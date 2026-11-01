import {text as t} from '../../../../../packages/demo/i18n'

export function BranchOrigin({title,onOpen,ariaLabel,eventId}:{title:string;onOpen?:()=>void;ariaLabel?:string;eventId?:string}){
 return <div className="th-branch-origin" data-testid={eventId?'fork-event':undefined} data-fork-id={eventId}><span>{t('branchContinuedFrom')}</span>{onOpen?<button type="button" title={title} aria-label={ariaLabel} onClick={onOpen}>{title}</button>:<span className="th-branch-unavailable" title={title+' · '+t('branchSourceMissing')}>{title} · {t('branchSourceMissing')}</span>}</div>
}
