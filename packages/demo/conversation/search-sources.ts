import type {Task} from '../model'

export interface SearchSources {
 citations:{domain:string}[]
 queries:string[]
 results:{title:string;url:string;summary:string}[]
 state:'ready'|'loading'|'error'
 /** The scenario uses local example data and never performs a search. */
 simulated?:boolean
}

function validUrl(value:unknown):value is string {
 if(typeof value!=='string'||value.length>2048)return false
 try{const url=new URL(value);return ['http:','https:'].includes(url.protocol)&&!!url.hostname&&!url.username&&!url.password}catch{return false}
}
export function validSearchSources(value:unknown):value is SearchSources {
 if(!value||typeof value!=='object')return false
 const source=value as SearchSources
 const bounded=(v:unknown,max:number)=>typeof v==='string'&&v.length<=max
 return ['ready','loading','error'].includes(source.state)&&
  (source.simulated===undefined||typeof source.simulated==='boolean')&&
  Array.isArray(source.queries)&&source.queries.length<=50&&source.queries.every(q=>bounded(q,2000))&&
  Array.isArray(source.citations)&&source.citations.length<=50&&source.citations.every(c=>{
   if(!c||!bounded(c.domain,253)||!c.domain)return false
   try{const url=new URL('https://'+c.domain);return url.hostname===c.domain&&url.pathname==='/'&&!url.search&&!url.hash&&!url.port&&!url.username&&!url.password}catch{return false}
  })&&Array.isArray(source.results)&&source.results.length<=50&&source.results.every(r=>!!r&&bounded(r.title,1000)&&bounded(r.summary,2000)&&validUrl(r.url))
}

/** Source metadata belongs to an answer event, never to unrelated artifact references. */
export function answerSearchSources(task:Task){
 const answer=task.contentStream?.items.find(item=>item.type==='answer')
 return answer?.type==='answer'&&!answer.readOnly&&answer.searchSources&&validSearchSources(answer.searchSources)&&answer.searchSources.citations.length?{eventId:answer.id,metadata:answer.searchSources}:undefined
}
export function searchSourceDomains(metadata:SearchSources){return [...new Set(metadata.citations.map(citation=>citation.domain))].slice(0,5)}
export function searchSourceItems(metadata:SearchSources){
 const seen=new Map<string,number>()
 return metadata.results.map(result=>{
  const identity=JSON.stringify([result.url,result.title,result.summary]),occurrence=seen.get(identity)??0
  seen.set(identity,occurrence+1)
  return {key:JSON.stringify([identity,occurrence]),domain:new URL(result.url).hostname,...result}
 })
}
