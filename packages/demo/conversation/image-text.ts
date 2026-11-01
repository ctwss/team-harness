export interface RecordedImageTextAnnotation {description:string;vertices:{x:number;y:number}[]}
/** Explicit, fictional recognition data attached to one retained image. */
export interface RecordedImageText {simulated:true;width:number;height:number;annotations:RecordedImageTextAnnotation[]}
/** Field order in a refreshed record does not change recognition identity. */
export function imageTextSignature(value:RecordedImageText):string {
 return JSON.stringify([value.width,value.height,value.annotations.map(item=>[item.description,item.vertices.map(point=>[point.x,point.y])])])
}

function validVertex(value:unknown,width:number,height:number):value is {x:number;y:number} {
 if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).some(key=>!['x','y'].includes(key)))return false
 const point=value as {x?:unknown;y?:unknown}
 return typeof point.x==='number'&&typeof point.y==='number'&&Number.isFinite(point.x)&&Number.isFinite(point.y)&&point.x>=0&&point.y>=0&&point.x<=width&&point.y<=height
}

export function validRecordedImageText(value:unknown):value is RecordedImageText {
 if(!value||typeof value!=='object'||Array.isArray(value))return false
 const data=value as Record<string,unknown>
 if(Object.keys(data).some(key=>!['simulated','width','height','annotations'].includes(key))||data.simulated!==true||typeof data.width!=='number'||typeof data.height!=='number'||!Number.isFinite(data.width)||!Number.isFinite(data.height)||data.width<1||data.height<1||data.width>100000||data.height>100000||!Array.isArray(data.annotations)||!data.annotations.length||data.annotations.length>30)return false
 const width=data.width,height=data.height
 return data.annotations.every(annotation=>{
  if(!annotation||typeof annotation!=='object'||Array.isArray(annotation)||Object.keys(annotation).some(key=>!['description','vertices'].includes(key))||typeof annotation.description!=='string'||!annotation.description.trim()||annotation.description.length>1000||!Array.isArray(annotation.vertices)||annotation.vertices.length<4||annotation.vertices.length>8)return false
  const points:unknown[]=annotation.vertices
  if(!points.every((point):point is {x:number;y:number}=>validVertex(point,width,height)))return false
  const xs=points.map(point=>point.x),ys=points.map(point=>point.y)
  return Math.min(...xs)<Math.max(...xs)&&Math.min(...ys)<Math.max(...ys)
 })
}
