import {useEffect,useRef} from 'react'
import {createPortal} from 'react-dom'
import type {OfficePresentationCommand,OfficeSlide} from '../../../../../packages/demo/browser/office-state'
import {observeFloatingDetails} from '../../../../../packages/demo/browser/details-menu'
import {trapDialog} from '../../../../../packages/demo/web-ui'
import {text as t} from '../../../../../packages/demo/i18n'
import {Icon} from '../../ui/Icon'
import '../../../../../packages/demo/visual/file-actions.css'

type Mode=OfficePresentationCommand['mode']
type Start=OfficePresentationCommand['start']
export function OfficePresenterMenu({onStart}:{onStart:(mode:Mode,start:Start)=>void}){
 const root=useRef<HTMLDetailsElement>(null)
 useEffect(()=>root.current?observeFloatingDetails(root.current,'[data-file-link-menu]'):undefined,[])
 function start(mode:Mode,from:Start){if(root.current){root.current.open=false;root.current.querySelector<HTMLElement>('summary')?.focus({preventScroll:true})}onStart(mode,from)}
 return <details ref={root} className="th-file-link-menu" data-testid="office-presenter-menu"><summary aria-label={t('officePresent')} title={t('officePresent')}><Icon name="play" size={16}/></summary><div data-file-link-menu><button type="button" data-office-presenter-view onClick={()=>start('presenter','current')}>{t('officePresenterView')}</button><button type="button" data-office-present-start onClick={()=>start('slideshow','beginning')}>{t('officePresentBeginning')}</button><button type="button" data-office-present-current onClick={()=>start('slideshow','current')}>{t('officePresentCurrent')}</button></div></details>
}
export function OfficePresentation({slides,current,mode,onSelect,onClose}:{slides:OfficeSlide[];current:number;mode:Mode;onSelect:(index:number)=>void;onClose:()=>void}){
 const root=useRef<HTMLElement>(null)
 useEffect(()=>root.current?trapDialog(root.current,onClose):undefined,[onClose])
 function key(event:React.KeyboardEvent){const next=event.key==='ArrowRight'?Math.min(current+1,slides.length-1):event.key==='ArrowLeft'?Math.max(current-1,0):event.key==='Home'?0:event.key==='End'?slides.length-1:undefined;if(next===undefined)return;event.preventDefault();event.stopPropagation();onSelect(next)}
 const slide=slides[current],next=slides[current+1]
 return createPortal(<section ref={root} className="th-office-present" role="dialog" aria-modal="true" aria-label={t('officePresent')} data-testid="office-presentation" onKeyDown={key}><header><strong>{mode==='presenter'?t('officePresenterView'):t('officePresent')}</strong><span>{t('officePresentLocal')}</span><button type="button" aria-label={t('officePresentClose')} onClick={onClose}><Icon name="close" size={18}/></button></header><div className="th-office-present-body"><article data-present-slide><h2>{slide?.name}</h2><p>{slide?.text||t('officeEmpty')}</p></article>{mode==='presenter'&&<aside><strong>{t('officePresentNextSlide')}</strong><p>{next?.text||t('officePresentNoNext')}</p></aside>}</div><nav><button type="button" data-present-previous disabled={current===0} onClick={()=>onSelect(current-1)}>{t('officePresentPrevious')}</button><span data-present-position>{current+1} / {slides.length}</span><button type="button" data-present-next disabled={current===slides.length-1} onClick={()=>onSelect(current+1)}>{t('officePresentNext')}</button></nav></section>,document.body)
}
