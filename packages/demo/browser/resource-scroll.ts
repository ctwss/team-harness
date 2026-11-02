function scrollElement(node:HTMLElement):HTMLElement{
 const candidates=node.querySelectorAll('.uni-scroll-view')
 for(let index=0;index<candidates.length;index++){const candidate=candidates[index] as HTMLElement;if(['auto','scroll'].includes(getComputedStyle(candidate)?.overflowY??''))return candidate}
 return node
}
/** Only associated readers opt in. The transcript keeps its own existing scroll controller. */
export function rememberResourceScroll(host:HTMLElement,positions=new Map<string,number>(),onChange?:(key:string)=>void){
 const restored=new WeakMap<Element,string>()
 let frame=0
 const restore=()=>{const nodes=host.querySelectorAll('[data-resource-scroll]');for(let index=0;index<nodes.length;index++){
  const node=nodes[index] as HTMLElement
  const key=node.dataset.resourceScroll!
  if(restored.get(node)===key)continue
  const scroller=scrollElement(node)
  if(!scroller.clientHeight)continue
  if(!node.hasAttribute('data-resource-focus')){const value=positions.get(key)??0;if(node.dataset.resourceScrollAxis==='x')scroller.scrollLeft=value;else scroller.scrollTop=value}
  restored.set(node,key)
 }}
 const schedule=()=>{if(!frame)frame=requestAnimationFrame(()=>{frame=0;restore()})}
 const scroll=(event:Event)=>{const node=event.target as HTMLElement|null;if(!node)return;let resource:HTMLElement|null=node;while(resource&&!resource.dataset?.resourceScroll)resource=resource.parentElement;if(resource?.dataset.resourceScroll&&restored.get(resource)===resource.dataset.resourceScroll&&scrollElement(resource)===node){positions.set(resource.dataset.resourceScroll,resource.dataset.resourceScrollAxis==='x'?node.scrollLeft:node.scrollTop);onChange?.(resource.dataset.resourceScroll)}}
 const observer=new MutationObserver(schedule)
 host.addEventListener('scroll',scroll,true);observer.observe(host,{childList:true,subtree:true,attributes:true,attributeFilter:['data-resource-scroll']});schedule()
 return ()=>{observer.disconnect();cancelAnimationFrame(frame);host.removeEventListener('scroll',scroll,true)}
}
