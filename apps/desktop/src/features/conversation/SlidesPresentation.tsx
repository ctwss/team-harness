import {useEffect,useLayoutEffect,useRef,useState} from 'react'
import type {SlidesOutput} from '../../../../../packages/demo/conversation/slides'
import {mountSlidesPresenter} from '../../../../../packages/demo/browser/slides-presenter'
import {text as t} from '../../../../../packages/demo/i18n'
import {SlideSurface} from './SlideSurface'

export function SlidesPresentation({output,scope,onClose}:{output:SlidesOutput;scope:string;onClose:()=>void}){
 const dialog=useRef<HTMLDialogElement>(null),controller=useRef<ReturnType<typeof mountSlidesPresenter>>(),latest=useRef({output,onClose}),[current,setCurrent]=useState(0)
 useLayoutEffect(()=>{latest.current={output,onClose}},[output,onClose])
 useLayoutEffect(()=>{if(!dialog.current)return;const instance=mountSlidesPresenter(dialog.current,scope,move=>setCurrent(index=>Math.max(0,Math.min(index+move,latest.current.output.pages.length-1))),slideId=>{const index=latest.current.output.pages.findIndex(page=>page.id===slideId);if(index<0)return false;setCurrent(index);return true},()=>latest.current.onClose());controller.current=instance;return()=>{instance.dispose();if(controller.current===instance)controller.current=undefined}},[scope])
 const index=Math.min(current,Math.max(0,output.pages.length-1)),page=output.pages[index]
 useEffect(()=>{if(page)controller.current?.publish(page.id)},[page?.id,scope])
 return <dialog ref={dialog} tabIndex={-1} className="th-slide-presentation" data-slide-presentation data-presentation-scope={scope} aria-label={t('slidesPresentation')}><div className="th-slide-presentation-stage">{page?<SlideSurface key={page.id} page={page} mode="page"/>:<p>{t('slidesEmpty')}</p>}</div><div className="th-slide-presentation-controls" data-presentation-control><span>{t('slidesPosition').replace('{current}',String(page?index+1:0)).replace('{total}',String(output.pages.length))}</span><button type="button" data-presentation-close onClick={onClose} aria-label={t('slidesExitPresentation')}>×</button></div></dialog>
}
