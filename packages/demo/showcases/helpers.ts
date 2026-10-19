import type {ShowcaseTurn} from '../showcase-types'
import type {ChatAttachment} from '../attachments'
export const reply=(prompt:string,answer:string,extra:Partial<ShowcaseTurn>={}):ShowcaseTurn=>({prompt,answer,...extra})
export const document=(key:string,title:string,prompt:string,answer:string,content:string,extra:Partial<ShowcaseTurn>={}):ShowcaseTurn=>({key,prompt,answer,document:content,deliverable:{key:title,title},...extra})
export const attachment=(id:string,name:string,excerpt:string,type='text/markdown'):ChatAttachment=>({id,name,type,excerpt,size:new TextEncoder().encode(excerpt).length})
export const chapter=(title:string,summary:string):ShowcaseTurn['milestone']=>({title,summary})
