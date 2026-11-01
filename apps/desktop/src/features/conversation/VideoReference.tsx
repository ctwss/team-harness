import {useEffect,useRef,useState} from 'react'
import {observeVideoReference} from '../../../../../packages/demo/browser/video-reference'
import type {VideoReference as Reference} from '../../../../../packages/demo/conversation/video-reference'
import {Icon} from '../../ui/Icon'
import '../../../../../packages/demo/visual/video-reference.css'
export function VideoReference({tag}:{tag:Reference}){
 const root=useRef<HTMLSpanElement>(null),[broken,setBroken]=useState('')
 useEffect(()=>root.current?observeVideoReference(root.current,tag):undefined,[tag])
 return <span ref={root} className="th-inline-video-reference" data-inline-kind="video-reference" data-video-reference-id={tag.id}><button type="button" className="th-inline-tag th-inline-tag-button" data-video-reference-trigger>{tag.thumbnail&&broken!==tag.thumbnail?<img src={tag.thumbnail} alt="" onError={()=>setBroken(tag.thumbnail!)}/>:<Icon name="image" size={14}/>}<span>{tag.title}</span></button></span>
}
