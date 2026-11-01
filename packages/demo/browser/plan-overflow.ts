/** Match the plan card's 400 px reading limit using rendered content, including wrapped text. */
export function observePlanOverflow(content:HTMLElement,onChange:(overflow:boolean)=>void):()=>void {
 let frame=0,last:boolean|undefined
 const measure=()=>{
  cancelAnimationFrame(frame)
  frame=requestAnimationFrame(()=>{
   const rect=content.getBoundingClientRect()
   // Closed process groups have no layout. ResizeObserver will measure them when opened.
   if(!rect.width)return
   const overflow=rect.height>400
   if(last!==overflow){last=overflow;onChange(overflow)}
  })
 }
 const observer=new ResizeObserver(measure)
 observer.observe(content);measure()
 return()=>{observer.disconnect();cancelAnimationFrame(frame)}
}
