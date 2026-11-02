import type {DevelopmentAnchor,DevelopmentElement,DevelopmentPage,DevelopmentTurn,DirectionId} from '../development'
export interface DevelopmentAppState {page:DevelopmentPage;index:number;history:string[];rounds?:{itemId:string;outcome:'guessed'|'skipped'}[]}
export interface DevelopmentReveal {anchor:DevelopmentAnchor;request:number}
export interface CodeWorkspaceView {file:string;sourceView:boolean;expandedFolders?:string[]}
/** Lightweight UI state only; fixed artifact content and execution remain in DemoModel. */
export interface DevelopmentViewState {
 direction:DirectionId;mode:'preview'|'code'|'settings'|'database'|'dashboard';device:'mobile'|'desktop';overview:boolean
 annotating:boolean;referencing:boolean;anchor?:DevelopmentAnchor
 commentDrafts:Partial<Record<DevelopmentElement,string>>;reveal?:DevelopmentReveal;app:DevelopmentAppState;codeWorkspace?:CodeWorkspaceView
}
export function developmentViewState(development:DevelopmentTurn):DevelopmentViewState{return {direction:development.direction,mode:'preview',device:'mobile',overview:development.stage==='prototype',annotating:false,referencing:false,commentDrafts:{},app:{page:'home',index:0,history:[]}}}
export function commentDraft(state:DevelopmentViewState):string{return state.anchor?state.commentDrafts[state.anchor.element]??'':''}
/** Clear only the accepted selection; newer text and another active editor survive. */
export function acceptedComment(state:DevelopmentViewState,anchor:DevelopmentAnchor,content:string):Partial<DevelopmentViewState>{
 if(state.commentDrafts[anchor.element]!==content)return {}
 const commentDrafts={...state.commentDrafts};delete commentDrafts[anchor.element]
 return {commentDrafts,...(state.anchor?.element===anchor.element?{anchor:undefined}:{})}
}
export function revealDevelopment(state:DevelopmentViewState,anchor:DevelopmentAnchor):DevelopmentViewState{
 return {...state,mode:'preview',overview:false,referencing:false,annotating:false,anchor:undefined,app:{...state.app,page:anchor.page},reveal:{anchor,request:(state.reveal?.request??0)+1}}
}
