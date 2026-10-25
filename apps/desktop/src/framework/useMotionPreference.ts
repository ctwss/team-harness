import {useSyncExternalStore} from 'react'

// Motion's current useReducedMotion snapshots the initial preference. Product
// overlays must also react when the user changes it while a surface is open.
const media=matchMedia('(prefers-reduced-motion: reduce)')
const subscribe=(change:()=>void)=>{media.addEventListener('change',change);return()=>media.removeEventListener('change',change)}
export function useMotionPreference(){return useSyncExternalStore(subscribe,()=>media.matches)}
