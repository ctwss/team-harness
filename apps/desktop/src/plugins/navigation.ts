import {WORKSPACE_CONVERSATION} from '../../../../packages/demo/collaboration'
import type { Context } from '@deepseek-ai/cordis'
import { createSnapshotStore } from '@deepseek-ai/dsh-client-store'
import {routePages,customizeSection,type CustomizeSection} from '../../../../packages/demo/workspace-navigation'
import type { Page } from '../../../../packages/demo/model'
export interface Route {page:Page;id?:string;snapshot?:string;section?:CustomizeSection|'resources'}
export function parseRoute(hash:string):Route {
 const url=new URL(hash.replace(/^#/,'')||'/overview','http://demo.local')
 const segments=url.pathname.split('/').filter(Boolean)
 const page=segments[0] as Page
 if(page==='activity')return {page:'task',id:WORKSPACE_CONVERSATION}
 return {page:routePages.includes(page)?page:'overview',id:segments[1]?decodeURIComponent(segments[1]):url.searchParams.get('id')??undefined,snapshot:url.searchParams.get('snapshot')??undefined,section:page==='customize'?(url.searchParams.get('section')==='resources'?'resources':customizeSection(page,url.searchParams.get('section')??undefined)):undefined}
}
export function apply(ctx:Context):void{
 const source=createSnapshotStore(parseRoute(location.hash))
 const changed=()=>source.set(parseRoute(location.hash))
 ctx.reflect.provide('teamNavigation',{getSnapshot:source.getSnapshot,subscribe:source.subscribe,go:(route:Route)=>{
  const query=new URLSearchParams();if(route.snapshot)query.set('snapshot',route.snapshot);if(route.section)query.set('section',route.section)
  location.hash='/'+route.page+(route.id?'/'+encodeURIComponent(route.id):'')+(query.size?'?'+query.toString():'')
 }})
 ctx.effect(()=>{window.addEventListener('hashchange',changed);return()=>window.removeEventListener('hashchange',changed)},'team navigation')
}
declare module '@deepseek-ai/cordis' {interface Context {teamNavigation:{getSnapshot():Route;subscribe(listener:()=>void):()=>void;go(route:Route):void}}}

