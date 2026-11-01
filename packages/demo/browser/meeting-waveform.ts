/** Draw only explicitly recorded levels; this never accesses a microphone. */
export function attachMeetingWaveform(canvas:HTMLCanvasElement,initial:readonly number[]=[]){
 let heights=initial
 function draw(){
  const rect=canvas.getBoundingClientRect(),context=canvas.getContext('2d')
  if(!context||!rect.width||!rect.height)return
  const ratio=window.devicePixelRatio||1,style=getComputedStyle(canvas)
  canvas.width=Math.round(rect.width*ratio);canvas.height=Math.round(rect.height*ratio)
  context.setTransform(ratio,0,0,ratio,0,0);context.clearRect(0,0,rect.width,rect.height)
  const count=Math.floor(rect.width/6),samples=heights.slice(-count),empty=count-samples.length
  for(let index=0;index<count;index++){
   const height=index<empty?4:Math.max(2,Math.min(rect.height,samples[index-empty]))
   context.fillStyle=style.getPropertyValue(index<empty?'--line':'--secondary').trim()||'#999'
   context.beginPath();context.roundRect(index*6,(rect.height-height)/2,3,height,2);context.fill()
  }
 }
 const resize=new ResizeObserver(draw);resize.observe(canvas)
 const theme=new MutationObserver(draw);theme.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme','class']})
 const screen=canvas.closest('.screen');if(screen)theme.observe(screen,{attributes:true,attributeFilter:['class']})
 draw()
 return {update:(values:readonly number[])=>{heights=values;draw()},dispose:()=>{resize.disconnect();theme.disconnect()}}
}
