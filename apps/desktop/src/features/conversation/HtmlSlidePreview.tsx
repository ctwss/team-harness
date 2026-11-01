import {useEffect,useLayoutEffect,useRef,useState} from 'react'
import {mountSlideHtml} from '../../../../../packages/demo/browser/slide-html-preview'
import {text as t} from '../../../../../packages/demo/i18n'

export function HtmlSlidePreview({html,title,thumbnail}:{html:string;title:string;thumbnail:boolean}){
 const root=useRef<HTMLDivElement>(null),renderer=useRef<ReturnType<typeof mountSlideHtml>>()
 const [state,setState]=useState<'loading'|'ready'|'error'>('loading')
 useLayoutEffect(()=>{if(!root.current)return;const instance=mountSlideHtml(root.current,thumbnail,setState);renderer.current=instance;return()=>{instance.dispose();if(renderer.current===instance)renderer.current=undefined}},[thumbnail])
 useEffect(()=>{renderer.current?.update(html,title)},[html,title,thumbnail])
 return <div ref={root} className="th-slide-html" data-slide-html-state={state}>{state!=='ready'&&<div className="th-slide-image-loading" role={state==='error'?'alert':'status'}>{t(state==='error'?'slidesUnavailablePreview':'slidesLoadingPreview')}</div>}</div>
}
