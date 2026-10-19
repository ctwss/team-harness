import {developmentItems,type DevelopmentTurn} from '../development'
import type {DevelopmentAppState} from './view-state'

export type RoundOutcome='guessed'|'skipped'
export interface RoundEntry {itemId:string;outcome:RoundOutcome}

/** A versioned preview behavior, shared by both renderers. Never mutates a fixed artifact. */
export function advanceFamilyGame(dev:DevelopmentTurn,state:DevelopmentAppState,outcome:RoundOutcome):DevelopmentAppState {
 if(outcome==='skipped'&&dev.familyRelease!==3)return state
 const item=developmentItems(dev)[state.index%developmentItems(dev).length]
 const history=outcome==='guessed'?(dev.familyRelease===1?[item.id]:[item.id,...state.history.filter(id=>id!==item.id)]):state.history
 return {...state,index:state.index+1,history,...(dev.familyRelease===3?{rounds:[...(state.rounds??[]),{itemId:item.id,outcome}]}:{})}
}
export function familyRoundEntries(dev:DevelopmentTurn,state:DevelopmentAppState){
 const items=developmentItems(dev)
 const entries=dev.familyRelease===3?state.rounds??[]:state.history.map(itemId=>({itemId,outcome:'guessed' as const}))
 return entries.flatMap((entry,index)=>{const item=items.find(item=>item.id===entry.itemId);return item?[{...entry,item,index}]:[]})
}
