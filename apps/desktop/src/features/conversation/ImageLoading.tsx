import {useEffect,useRef} from 'react'
import {mountImageGeneration} from '../../../../../packages/demo/typing'
export function ImageLoading(){const host=useRef<HTMLSpanElement>(null);useEffect(()=>host.current?mountImageGeneration(host.current):undefined,[]);return <span ref={host} className="th-image-generation-animation" data-testid="image-generation-animation" aria-hidden="true"/>}
