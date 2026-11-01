import {useEffect,useLayoutEffect,useRef,useState} from 'react'
import {mountSlideEditor} from '../../../../../packages/demo/browser/slide-editor'
import type {SlidePage} from '../../../../../packages/demo/conversation/slides'
import type {SlideEditCommand} from '../../../../../packages/demo/conversation/slide-edit'
import {SlideSurface} from './SlideSurface'

export function SlideEditor({page,onAction}:{page:SlidePage;onAction?:(command:SlideEditCommand)=>Promise<boolean|undefined>}){
 const root=useRef<HTMLDivElement>(null),controller=useRef<ReturnType<typeof mountSlideEditor>>(),action=useRef(onAction),[notice,setNotice]=useState('')
 useLayoutEffect(()=>{action.current=onAction},[onAction])
 useEffect(()=>{if(!root.current)return;const instance=mountSlideEditor(root.current,command=>action.current?.(command)??Promise.resolve(false),setNotice);controller.current=instance;return()=>{instance.dispose();controller.current=undefined}},[])
 useEffect(()=>{controller.current?.update(page,!!onAction)},[page,onAction])
 return <><div className="th-slide-editor" ref={root}><SlideSurface page={page} mode="page"/></div>{notice&&<p role="status">{notice}</p>}</>
}
