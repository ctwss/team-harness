/** Compact elapsed playback time. Invalid browser metadata is treated as zero. */
export function voiceTime(seconds:number):string {
 const value=Number.isFinite(seconds)&&seconds>0?Math.floor(seconds):0
 return Math.floor(value/60)+':'+String(value%60).padStart(2,'0')
}
