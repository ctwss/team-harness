import type { Context } from '@deepseek-ai/cordis'
import { createSnapshotStore } from '@deepseek-ai/dsh-client-store'
import type { Page } from '../../../../packages/demo/model'
export interface Route {page:Page;id?:string;snapshot?:string}
export const pages:Page[]=['overview','inbox','team','tasks','machines','infrastructure','artifacts','activity','settings']
export function parseRoute(hash:string):Route {
 const url=new URL(hash.replace(/^#/,'')||'/overview','http://demo.local')
 const segments=url.pathname.split('/').filter(Boolean)
 const page=segments[0] as Page
 return {page:[...pages,'task','share'].includes(page)?page:'overview',id:segments[1]?decodeURIComponent(segments[1]):url.searchParams.get('id')??undefined,snapshot:url.searchParams.get('snapshot')??undefined}
}
export function apply(ctx:Context):void{
 const source=createSnapshotStore(parseRoute(location.hash))
 const changed=()=>source.set(parseRoute(location.hash))
 ctx.reflect.provide('teamNavigation',{getSnapshot:source.getSnapshot,subscribe:source.subscribe,go:(route:Route)=>{
  location.hash='/'+route.page+(route.id?'/'+encodeURIComponent(route.id):'')+(route.snapshot?'?snapshot='+encodeURIComponent(route.snapshot):'')
 }})
 ctx.effect(()=>{window.addEventListener('hashchange',changed);return()=>window.removeEventListener('hashchange',changed)},'team navigation')
}
declare module '@deepseek-ai/cordis' {interface Context {teamNavigation:{getSnapshot():Route;subscribe(listener:()=>void):()=>void;go(route:Route):void}}}

