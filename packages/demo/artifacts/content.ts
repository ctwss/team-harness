import type {Artifact,Snapshot} from '../model'
import {developmentSource} from '../development'
export interface DocumentRange {start:number;end:number}
export function documentBlocks(content:string):{text:string;range:DocumentRange}[]{
 const blocks:{text:string;range:DocumentRange}[]=[]
 // Keep fenced blocks together, including blank lines in code examples.
 let start=0,fence=false,offset=0
 for(const line of content.split('\n')){if(/^\s*```/.test(line))fence=!fence;if(!fence&&!line.trim()){if(offset>start)blocks.push({text:content.slice(start,offset).trimEnd(),range:{start,end:offset}});start=offset+line.length+1}offset+=line.length+1}
 if(start<content.length)blocks.push({text:content.slice(start),range:{start,end:content.length}})
 return blocks
}
export function validDocumentRange(range:unknown):range is DocumentRange{return !!range&&typeof range==='object'&&Number.isSafeInteger(Reflect.get(range,'start'))&&Number.isSafeInteger(Reflect.get(range,'end'))&&Reflect.get(range,'start')>=0&&Reflect.get(range,'end')>Reflect.get(range,'start')&&Reflect.get(range,'end')-Reflect.get(range,'start')<=600}
export interface DiffLine {kind:'same'|'add'|'remove';text:string;before?:number;after?:number}
/** Bounded line LCS for human review, not an executable patch. */
export function contentDiff(before:string,after:string):{lines:DiffLine[];truncated:boolean}{
 const a=before.split('\n'),b=after.split('\n'),limit=400,truncated=a.length>limit||b.length>limit
 const left=a.slice(0,limit),right=b.slice(0,limit),grid=Array.from({length:left.length+1},()=>new Uint16Array(right.length+1))
 for(let i=left.length-1;i>=0;i--)for(let j=right.length-1;j>=0;j--)grid[i][j]=left[i]===right[j]?grid[i+1][j+1]+1:Math.max(grid[i+1][j],grid[i][j+1])
 const lines:DiffLine[]=[];let i=0,j=0
 while(i<left.length||j<right.length){if(i<left.length&&j<right.length&&left[i]===right[j]){lines.push({kind:'same',text:left[i],before:++i,after:++j})}else if(i<left.length&&(j===right.length||grid[i+1][j]>=grid[i][j+1])){lines.push({kind:'remove',text:left[i],before:++i})}else{lines.push({kind:'add',text:right[j],after:++j})}}
 return {lines,truncated}
}
export function artifactComparison(data:Snapshot,artifact:Artifact){
 const previous=data.artifacts.find(a=>a.id===artifact.previousArtifactId)
 if(!previous)return undefined
 const value=(a:Artifact)=>a.development?developmentSource(a.development):a.content
 return {previous,...contentDiff(value(previous),value(artifact))}
}
