import {useEffect,useRef} from 'react'
import {mountTyping} from '../../../../../packages/demo/typing'
export function Thinking({dark}:{dark:boolean}){
 const host=useRef<HTMLSpanElement>(null)
 useEffect(()=>{if(host.current)return mountTyping(host.current,dark)},[dark])
 return <span className="th-typing" ref={host} aria-hidden="true"/>
}
