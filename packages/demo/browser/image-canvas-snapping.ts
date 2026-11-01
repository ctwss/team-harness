import type {CanvasShape} from './image-canvas-layout'

export interface CanvasGuide {orientation:'vertical'|'horizontal';line:number;start:number;end:number;points:number[]}
interface Edge {value:number;start:number;end:number;relative?:boolean}
interface Match {edge:Edge;position:'start'|'center'|'end';offset:number}

/** Snap the bounds of the moved selection to other visible shapes within six screen pixels. */
export function snapCanvas(moving:CanvasShape[],targets:CanvasShape[],delta:{x:number;y:number},scale:number):{x:number;y:number;guides:CanvasGuide[]} {
 if(!moving.length||!targets.length||!Number.isFinite(scale)||scale<=0)return {...delta,guides:[]}
 const left=Math.min(...moving.map(shape=>shape.x))+delta.x,top=Math.min(...moving.map(shape=>shape.y))+delta.y
 const right=Math.max(...moving.map(shape=>shape.x+shape.width))+delta.x,bottom=Math.max(...moving.map(shape=>shape.y+shape.height))+delta.y
 const vertical:Edge[]=[],horizontal:Edge[]=[]
 for(const shape of targets){
  const above=shape.y<top,leftOf=shape.x<left,cx=shape.x+shape.width/2,cy=shape.y+shape.height/2
  vertical.push({value:shape.x,start:shape.y,end:shape.y+shape.height},{value:cx,start:above?cy:shape.y,end:above?shape.y+shape.height:cy,relative:above},{value:shape.x+shape.width,start:shape.y,end:shape.y+shape.height})
  horizontal.push({value:shape.y,start:shape.x,end:shape.x+shape.width},{value:cy,start:leftOf?cx:shape.x,end:leftOf?shape.x+shape.width:cx,relative:leftOf},{value:shape.y+shape.height,start:shape.x,end:shape.x+shape.width})
 }
 const guides:CanvasGuide[]=[],tolerance=6/scale
 function snap(start:number,end:number,crossStart:number,crossEnd:number,edges:Edge[],orientation:CanvasGuide['orientation']):number {
  const own:[number,Match['position']][]=[[start,'start'],[(start+end)/2,'center'],[end,'end']]
  let distance=Infinity,matches:Match[]=[]
  for(const edge of edges)for(const [value,position] of own){const offset=edge.value-value,current=Math.abs(offset);if(current>tolerance)continue;if(current<distance){distance=current;matches=[{edge,position,offset}]}else if(current===distance)matches.push({edge,position,offset})}
  if(!matches.length)return 0
  const middle=(crossStart+crossEnd)/2
  for(const {edge,position} of matches){
   let startLine=Math.min(edge.start,crossStart),endLine=Math.max(edge.end,crossEnd),ownStart=crossStart,ownEnd=crossEnd
   if(position==='center'){if(middle<(edge.start+edge.end)/2){ownStart=middle;startLine+=(crossEnd-crossStart)/2}else{ownEnd=middle;endLine-=(crossEnd-crossStart)/2}}
   const points=edge.relative===undefined?[edge.start,edge.end,ownStart,ownEnd]:[edge.relative?edge.start:edge.end,edge.relative?ownEnd:ownStart]
   guides.push({orientation,line:edge.value,start:startLine,end:endLine,points})
  }
  return matches[0].offset
 }
 const x=snap(left,right,top,bottom,vertical,'vertical'),y=snap(top,bottom,left,right,horizontal,'horizontal')
 return {x:delta.x+x,y:delta.y+y,guides}
}
