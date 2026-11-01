interface SlideContextAction {id:string;label:string;shortcut?:string;disabled?:boolean;checked?:boolean;run:()=>void}

/** One scoped, keyboard-accessible menu for the local slide editor. */
export function openSlideContextMenu(doc:Document,x:number,y:number,actions:SlideContextAction[],restoreFocus:()=>void,onClose:()=>void){
 const menu=doc.createElement('div'),view=doc.defaultView
 menu.className='th-slide-context-menu';menu.dataset.slideContextMenu='';menu.setAttribute('role','menu')
 let closed=false
 const close=(restore=false)=>{
  if(closed)return
  closed=true;doc.removeEventListener('pointerdown',outside,true);doc.removeEventListener('keydown',key,true);view?.removeEventListener('scroll',scrolled,true);view?.removeEventListener('resize',scrolled);menu.remove();onClose();if(restore)restoreFocus()
 }
 const outside=(event:PointerEvent)=>{if(!menu.contains(event.target as Node))close()}
 const scrolled=()=>close()
 const key=(event:KeyboardEvent)=>{
  if(event.key==='Escape'){event.preventDefault();event.stopPropagation();close(true);return}
  if(event.key==='Tab'){close(true);return}
  if(!['ArrowUp','ArrowDown','Home','End'].includes(event.key))return
  const buttons=[...menu.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')];if(!buttons.length)return
  event.preventDefault();event.stopPropagation()
  const index=buttons.indexOf(doc.activeElement as HTMLButtonElement),next=event.key==='Home'?0:event.key==='End'?buttons.length-1:event.key==='ArrowDown'?(index+1)%buttons.length:(index+buttons.length-1)%buttons.length
  buttons[next].focus()
 }
 actions.forEach(action=>{
  const button=doc.createElement('button'),label=doc.createElement('span')
  button.type='button';button.setAttribute('role',action.checked===undefined?'menuitem':'menuitemcheckbox');if(action.checked!==undefined)button.setAttribute('aria-checked',String(action.checked));button.dataset.slideContextAction=action.id;button.disabled=!!action.disabled;label.textContent=action.label;button.append(label)
  if(action.shortcut){const hint=doc.createElement('kbd');hint.textContent=action.shortcut;button.append(hint)}
  button.onclick=()=>{close(true);action.run()};menu.append(button)
 })
 doc.body.append(menu)
 const width=menu.offsetWidth,height=menu.offsetHeight,viewportWidth=view?.innerWidth??doc.documentElement.clientWidth,viewportHeight=view?.innerHeight??doc.documentElement.clientHeight
 menu.style.left=Math.max(8,Math.min(x,viewportWidth-width-8))+'px';menu.style.top=Math.max(8,Math.min(y,viewportHeight-height-8))+'px'
 doc.addEventListener('pointerdown',outside,true);doc.addEventListener('keydown',key,true);view?.addEventListener('scroll',scrolled,true);view?.addEventListener('resize',scrolled)
 menu.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus({preventScroll:true})
 return close
}
