/** Geometry for the local canvas; the caller owns selection, history and persistence. */
export interface CanvasShape {id:string;x:number;y:number;width:number;height:number}
export type CanvasAlignment='left'|'horizontalCenter'|'right'|'top'|'verticalCenter'|'bottom'
export type CanvasArrangement='horizontalSpace'|'verticalSpace'|'autoArrange'
export type CanvasCorner='top-left'|'top-right'|'bottom-left'|'bottom-right'

function bounds(shapes:CanvasShape[]){return {left:Math.min(...shapes.map(shape=>shape.x)),top:Math.min(...shapes.map(shape=>shape.y)),right:Math.max(...shapes.map(shape=>shape.x+shape.width)),bottom:Math.max(...shapes.map(shape=>shape.y+shape.height))}}

/** EditorBrushing selects every shape intersecting the dragged rectangle. */
export function canvasShapesInBounds(shapes:CanvasShape[],start:{x:number;y:number},end:{x:number;y:number}):string[]{
 const left=Math.min(start.x,end.x),right=Math.max(start.x,end.x),top=Math.min(start.y,end.y),bottom=Math.max(start.y,end.y)
 return shapes.filter(shape=>shape.x<right&&shape.x+shape.width>left&&shape.y<bottom&&shape.y+shape.height>top).map(shape=>shape.id)
}

/** Corner transforms keep the selection's aspect ratio and its opposite corner fixed. */
export function resizeCanvas(shapes:CanvasShape[],corner:CanvasCorner,pointer:{x:number;y:number}):CanvasShape[]{
 const next=shapes.map(shape=>({...shape}));if(!next.length||next.some(shape=>shape.width<=0||shape.height<=0)||!Number.isFinite(pointer.x)||!Number.isFinite(pointer.y))return next
 const box=bounds(next),anchorX=corner.endsWith('left')?box.right:box.left,anchorY=corner.startsWith('top')?box.bottom:box.top
 const dx=(corner.endsWith('left')?box.left:box.right)-anchorX,dy=(corner.startsWith('top')?box.top:box.bottom)-anchorY,denominator=dx*dx+dy*dy
 if(!denominator)return next
 const factor=Math.max(...next.flatMap(shape=>[1/shape.width,1/shape.height]),((pointer.x-anchorX)*dx+(pointer.y-anchorY)*dy)/denominator)
 for(const shape of next){shape.x=anchorX+(shape.x-anchorX)*factor;shape.y=anchorY+(shape.y-anchorY)*factor;shape.width*=factor;shape.height*=factor}
 return next
}

/** The source aligns selected objects against their combined bounds. */
export function alignCanvas(shapes:CanvasShape[],alignment:CanvasAlignment):CanvasShape[]{
 const next=shapes.map(shape=>({...shape}));if(next.length<2)return next
 const box=bounds(next)
 for(const shape of next)switch(alignment){
  case 'left':shape.x=box.left;break
  case 'horizontalCenter':shape.x=(box.left+box.right-shape.width)/2;break
  case 'right':shape.x=box.right-shape.width;break
  case 'top':shape.y=box.top;break
  case 'verticalCenter':shape.y=(box.top+box.bottom-shape.height)/2;break
  case 'bottom':shape.y=box.bottom-shape.height;break
 }
 return next
}

/** Distribution needs three shapes; automatic layout uses four columns and a 40px gap. */
export function arrangeCanvas(shapes:CanvasShape[],arrangement:CanvasArrangement):CanvasShape[]{
 const next=shapes.map(shape=>({...shape}));if(next.length<(arrangement==='autoArrange'?2:3))return next
 if(arrangement==='autoArrange'){
  const box=bounds(next),averageHeight=next.reduce((sum,shape)=>sum+shape.height,0)/next.length
  const ordered=[...next].sort((a,b)=>Math.floor((a.y-box.top)/averageHeight)-Math.floor((b.y-box.top)/averageHeight)||a.x-b.x)
  let x=box.left,y=box.top,rowHeight=0,column=0
  for(const shape of ordered){if(column===4){x=box.left;y+=rowHeight;rowHeight=0;column=0}shape.x=x;shape.y=y;x+=shape.width+40;rowHeight=Math.max(rowHeight,shape.height+40);column++}
 }else{
  const horizontal=arrangement==='horizontalSpace',position=horizontal?'x':'y',size=horizontal?'width':'height',ordered=[...next].sort((a,b)=>a[position]-b[position])
  const first=ordered[0],last=ordered[ordered.length-1],gap=(last[position]+last[size]-first[position]-ordered.reduce((sum,shape)=>sum+shape[size],0))/(ordered.length-1)
  let cursor=first[position];for(const shape of ordered){shape[position]=cursor;cursor+=shape[size]+gap}
 }
 return next
}
