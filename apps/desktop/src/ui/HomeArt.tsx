import {useEffect,useRef} from 'react'
import {bindHomeArt,type ArtKind} from '../../../../packages/demo/home-art'
export function HomeArt({kind,dark}:{kind:ArtKind;dark:boolean}){
 const host=useRef<HTMLSpanElement>(null)
 useEffect(()=>{if(host.current)return bindHomeArt(host.current,kind,dark,'./visual')},[kind,dark])
 return <span ref={host} data-home-art={kind} aria-hidden="true" style={{display:'block',position:'relative',flexShrink:0,width:kind==='folder'?80:162,height:kind==='folder'?80:130}}/>
}
