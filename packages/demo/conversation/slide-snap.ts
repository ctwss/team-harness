import type {StructuredSlideElement} from './structured-slide'

type Bounds=[number,number,number,number]
export type SlideSnapHandle='nw'|'n'|'ne'|'e'|'se'|'s'|'sw'|'w'
type Edge='start'|'center'|'end'
type Element=Pick<StructuredSlideElement,'elementId'|'elementType'|'bounds'|'rotation'>
export interface SlideSnapRect {x:number;y:number;width:number;height:number}
export interface SlideSnapGuide {orientation:'vertical'|'horizontal';line:number;start:number;end:number;targets:SlideSnapRect[]}
interface Candidate {value:number;start:number;end:number;canvas:boolean;target?:SlideSnapRect}
const round=(value:number)=>Math.round(Math.max(-100000,Math.min(100000,value))*100)/100
const positions=(start:number,size:number):Record<Edge,number>=>({start,center:start+size/2,end:start+size})

/** Axis-aligned visible bounds are used for snapping rotated objects. */
function visualRect([x,y,width,height]:Bounds,rotation=0):SlideSnapRect {
 const angle=rotation*Math.PI/180,c=Math.abs(Math.cos(angle)),s=Math.abs(Math.sin(angle)),w=c*width+s*height,h=s*width+c*height
 return {x:x+(width-w)/2,y:y+(height-h)/2,width:w,height:h}
}
function candidates(elements:readonly Element[],id:string,size:[number,number],vertical:boolean):Candidate[]{
 const result:Candidate[]=[]
 for(const element of elements){
  if(element.elementId===id)continue
  const rect=visualRect(element.bounds,element.rotation),values=vertical?positions(rect.x,rect.width):positions(rect.y,rect.height)
  const start=vertical?rect.y:rect.x,end=start+(vertical?rect.height:rect.width)
  for(const value of Object.values(values))result.push({value,start,end,canvas:false,target:rect})
 }
 const extent=vertical?size[0]:size[1],cross=vertical?size[1]:size[0]
 for(const value of [0,extent/2,extent])result.push({value,start:0,end:cross,canvas:true})
 return result
}
function nearest(rect:SlideSnapRect,vertical:boolean,edges:readonly Edge[],items:readonly Candidate[]):number|undefined {
 const values=vertical?positions(rect.x,rect.width):positions(rect.y,rect.height)
 let best:{distance:number;offset:number;canvas:boolean}|undefined
 for(const item of items)for(const edge of edges){
  const offset=item.value-values[edge],distance=Math.abs(offset)
  if(distance<=4&&(!best||distance<best.distance||distance===best.distance&&item.canvas&&!best.canvas))best={distance,offset,canvas:item.canvas}
 }
 return best?.offset
}
function guides(rect:SlideSnapRect,vertical:boolean,edges:readonly Edge[],items:readonly Candidate[]):SlideSnapGuide[]{
 const values=vertical?positions(rect.x,rect.width):positions(rect.y,rect.height),crossStart=vertical?rect.y:rect.x,crossEnd=crossStart+(vertical?rect.height:rect.width)
 const matches=items.flatMap(item=>edges.map(edge=>({item,distance:Math.abs(item.value-values[edge])})).filter(match=>match.distance<=4))
 const filtered=matches.some(match=>match.item.canvas)?matches.filter(match=>match.item.canvas):matches
 const grouped=new Map<number,{distance:number;start:number;end:number;targets:SlideSnapRect[]}>()
 for(const {item,distance} of filtered){
  let group=grouped.get(item.value)
  if(!group){group={distance,start:crossStart,end:crossEnd,targets:[]};grouped.set(item.value,group)}
  group.distance=Math.min(group.distance,distance);group.start=Math.min(group.start,item.start);group.end=Math.max(group.end,item.end)
  if(item.target&&!group.targets.some(target=>target.x===item.target!.x&&target.y===item.target!.y&&target.width===item.target!.width&&target.height===item.target!.height))group.targets.push(item.target)
 }
 return [...grouped.entries()].sort((a,b)=>a[1].distance-b[1].distance).slice(0,3).map(([line,group])=>({orientation:vertical?'vertical':'horizontal',line,start:group.start,end:group.end,targets:group.targets}))
}

/** Snap a local drag to the page and other recorded elements, keeping model ownership unchanged. */
export function snapSlideMove(bounds:Bounds,element:Element,elements:readonly Element[],size:[number,number]):{bounds:Bounds;guides:SlideSnapGuide[]} {
 const rect=visualRect(bounds,element.rotation),vertical=candidates(elements,element.elementId,size,true),horizontal=candidates(elements,element.elementId,size,false),edges:Edge[]=['start','center','end']
 const dx=nearest(rect,true,edges,vertical)??0,dy=nearest(rect,false,edges,horizontal)??0,moved={...rect,x:rect.x+dx,y:rect.y+dy}
 return {bounds:[round(bounds[0]+dx),round(bounds[1]+dy),round(bounds[2]),round(bounds[3])],guides:[...guides(moved,true,edges,vertical),...guides(moved,false,edges,horizontal)]}
}

/** Resizing uses only the dragged edge; rotated and proportional-icon resizing remain separate. */
export function snapSlideResize(bounds:Bounds,handle:SlideSnapHandle,element:Element,elements:readonly Element[],size:[number,number]):{bounds:Bounds;guides:SlideSnapGuide[]} {
 if(element.rotation||element.elementType==='icon')return {bounds,guides:[]}
 const vertical=candidates(elements,element.elementId,size,true),horizontal=candidates(elements,element.elementId,size,false)
 const xEdges:Edge[]=handle.includes('w')?['start']:handle.includes('e')?['end']:[],yEdges:Edge[]=handle.includes('n')?['start']:handle.includes('s')?['end']:[]
 const rect=visualRect(bounds),dx=xEdges.length?(nearest(rect,true,xEdges,vertical)??0):0,dy=yEdges.length?(nearest(rect,false,yEdges,horizontal)??0):0
 let [x,y,width,height]=bounds,appliedX=false,appliedY=false
 if(xEdges[0]==='start'&&width-dx>=1){x+=dx;width-=dx;appliedX=true}else if(xEdges[0]==='end'&&width+dx>=1){width+=dx;appliedX=true}
 if(yEdges[0]==='start'&&height-dy>=1){y+=dy;height-=dy;appliedY=true}else if(yEdges[0]==='end'&&height+dy>=1){height+=dy;appliedY=true}
 const next:Bounds=[round(x),round(y),round(width),round(height)],updated=visualRect(next)
 return {bounds:next,guides:[...(appliedX?guides(updated,true,xEdges,vertical):[]),...(appliedY?guides(updated,false,yEdges,horizontal):[])]}
}
