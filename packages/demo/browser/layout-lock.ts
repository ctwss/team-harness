// Animation adapters borrow the transcript's reading lock; they never scroll.
const owners=new WeakMap<HTMLElement,()=>()=>void>()
export function registerLayoutLock(root:HTMLElement,lock:()=>()=>void){
 owners.set(root,lock)
 return()=>owners.delete(root)
}
export function lockLayout(element:HTMLElement){
 for(let node:HTMLElement|null=element;node;node=node.parentElement){const lock=owners.get(node);if(lock)return lock()}
 return()=>{}
}
