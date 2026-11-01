const resolutions=[2048,4096,8192] as const
export type CanvasUpscaleResolution=typeof resolutions[number]

export function canvasUpscaleOptions(width:number,height:number){
 if(!Number.isFinite(width)||!Number.isFinite(height)||width<=0||height<=0)return []
 const longest=Math.max(width,height)
 return resolutions.map(value=>({value,label:value===2048?'2K':value===4096?'4K':'8K',width:Math.round(width*value/longest),height:Math.round(height*value/longest),disabled:longest>=value}))
}
