import { iconPaths,type IconName } from '../../../../packages/demo/icons'
export function Icon({name,size=20}:{name:IconName;size?:number}){
 return <svg data-icon={name} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{flexShrink:0,verticalAlign:'middle'}}><path d={iconPaths[name]}/></svg>
}
