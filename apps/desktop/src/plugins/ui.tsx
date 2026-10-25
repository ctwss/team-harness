import {questionDrafts} from '../features/conversation/question-drafts'
import {readComposers,type ComposerDraft} from '../../../../packages/demo/browser/composers'
import type { Context } from '@deepseek-ai/cordis'
import type {} from '@deepseek-ai/dsh-client-ui-renderer/client'
import { createSnapshotStore,type BoundActions } from '@deepseek-ai/dsh-client-store'
import { text, type Word } from '../../../../packages/demo/i18n'
import { createViewStore,uiFace } from '../framework/ui-face'
import { createConversationPanels } from '../../../../packages/demo/conversation-panels'
import { Shell,Sidebar,Main,TaskMain } from '../ui/Workspace'
import { Preview } from '../features/artifacts/ArtifactWorkspace'
import {routePages} from '../../../../packages/demo/workspace-navigation'
export const inject=['slots','team','teamNavigation']
export function apply(ctx:Context):void{
 const binding={key:undefined,hooks:{},keyedHooks:{},props:{}}
 const current={getSnapshot:()=>binding,subscribe:()=>()=>{}}
 ctx.slots.installScope('session',{current,bindingSource:()=>current})
 const locale=createSnapshotStore({revision:0})
 ctx.slots.installLocale({getSnapshot:locale.getSnapshot,subscribe:locale.subscribe,bind:()=>key=>text(key as Word)})
 const present=()=>{document.documentElement.dataset.theme=ctx.team.getSnapshot().theme
  if(ctx.team.getSnapshot().theme==='dark')document.body.setAttribute('data-ds-dark-theme','');else document.body.removeAttribute('data-ds-dark-theme')}
 questionDrafts.reconcile(ctx.team.getSnapshot().tasks);ctx.effect(()=>ctx.team.subscribe(()=>questionDrafts.reconcile(ctx.team.getSnapshot().tasks)),'question drafts')
 present();ctx.effect(()=>ctx.team.subscribe(present),'team theme observer')
 let drafts:Record<string,ComposerDraft>={}
 try{drafts=readComposers(localStorage,'team-harness.composers.desktop.v1')}catch{ctx.team.notify(text('composerStorageError'))}
 const store=createViewStore(drafts);ctx.reflect.provide('teamView',store)
 const panels=createConversationPanels();ctx.reflect.provide('teamConversationPanels',panels)
 const base={locale:'team' as const,store,inject:(actions:BoundActions<typeof store>)=>uiFace(ctx,actions)}
 ctx.slots.register({...base,name:'root',children:{'team.sidebar':{kind:'single',scope:'root'},'team.main':{kind:'keyed',scope:'root'},'team.preview':{kind:'single',scope:'root'}}},Shell)
 ctx.slots.register({...base,name:'team.sidebar'},Sidebar)
 ctx.slots.register({...base,name:'team.preview'},Preview)
 for(const page of routePages.filter(page=>page!=='task'))ctx.slots.register({...base,name:'team.main',key:page},Main)
 ctx.slots.register({...base,name:'team.main',key:'task',children:{'team.conversation.extension':{kind:'keyed',scope:'root'}}},TaskMain)
}

