/** Resolve the actual Web scroll element, including uni-app's inner scroll-view host. */
export function scrollingAncestor(node:HTMLElement):HTMLElement|undefined {
 let parent=node.parentElement
 while(parent){
  if(['auto','scroll'].includes(getComputedStyle(parent)?.overflowY??''))return parent
  parent=parent.parentElement
 }
}
