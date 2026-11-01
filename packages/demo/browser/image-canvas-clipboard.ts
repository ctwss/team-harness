export interface CanvasClipboardShape {sourceId:string;x:number;y:number;width:number;height:number}

/** The clipboard carries only local source identities and geometry, never object URLs or file bytes in HTML. */
export function canvasClipboardHtml(scope:string,shapes:CanvasClipboardShape[]):string{
 const value=encodeURIComponent(JSON.stringify({type:'team-harness-canvas',version:1,scope,shapes}))
 return '<div data-team-harness-canvas="'+value+'"></div>'
}

/** Foreign, stale or malformed payloads cannot create references to a different task. */
export function canvasClipboardShapes(html:string,scope:string):CanvasClipboardShape[]|undefined{
 if(html.length>200000)return
 try{
  // Inspect inert text only: parsing foreign clipboard HTML can load embedded resources.
  const matches=[...html.matchAll(/(?:^|\s)data-team-harness-canvas\s*=\s*(?:"([^"]*)"|'([^']*)')/gi)]
  if(matches.length!==1)return
  const encoded=matches[0][1]??matches[0][2];if(!encoded)return
  const value:unknown=JSON.parse(decodeURIComponent(encoded))
  if(!value||typeof value!=='object')return
  const data=value as {type?:unknown;version?:unknown;scope?:unknown;shapes?:unknown}
  if(data.type!=='team-harness-canvas'||data.version!==1||data.scope!==scope||!Array.isArray(data.shapes)||!data.shapes.length||data.shapes.length>50)return
  if(!data.shapes.every(shape=>shape&&typeof shape==='object'&&typeof shape.sourceId==='string'&&!!shape.sourceId&&shape.sourceId.length<=200&&['x','y','width','height'].every(key=>typeof shape[key]==='number'&&Number.isFinite(shape[key])&&Math.abs(shape[key])<=10000000)&&shape.width>0&&shape.height>0))return
  return data.shapes.map(shape=>({sourceId:shape.sourceId,x:shape.x,y:shape.y,width:shape.width,height:shape.height}))
 }catch{return}
}
