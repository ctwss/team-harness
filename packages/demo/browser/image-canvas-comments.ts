import {text} from '../i18n'

interface Point {imageId:string;x:number;y:number;width?:number;height?:number}
interface Comment extends Point {id:number;content:string}
interface Camera {x:number;y:number;scale:number}
interface ImageBounds {x:number;y:number;width:number;height:number}
interface Draft extends Point {id?:number;content:string}
interface CommentState {comments:Comment[];draft?:Draft}
const retained=new Map<string,CommentState>()
let nextId=0
let pageActive=true
if(typeof window!=='undefined'){window.addEventListener('pagehide',()=>{retained.clear();pageActive=false});window.addEventListener('pageshow',()=>{pageActive=true})}

/** Drafts use image-relative coordinates, belong to a canvas scope and stay in this tab. */
export function mountCanvasComments(stage:HTMLElement,world:HTMLElement,camera:()=>Camera,imageBounds:(imageId:string)=>ImageBounds|undefined,onNotice:(value:string)=>void){
 const doc=stage.ownerDocument,layer=doc.createElement('div');layer.className='th-canvas-comment-layer';world.append(layer)
 let scope='',comments:Comment[]=[],draft:Draft|undefined,editor:HTMLElement|undefined,dialog:HTMLElement|undefined
 const keep=()=>{if(!scope||!pageActive)return;retained.set(scope,{comments:comments.map(comment=>({...comment})),...(draft?{draft:{...draft}}:{})})}
 const closeEditor=()=>{editor?.remove();editor=undefined}
 const closeDialog=()=>{dialog?.remove();dialog=undefined}
 const button=(label:string)=>{const node=doc.createElement('button');node.type='button';node.className='th-canvas-comment-button';node.textContent=label;return node}
 const project=(point:Point)=>{const bounds=imageBounds(point.imageId);if(!bounds)return;return {x:bounds.x+point.x*bounds.width,y:bounds.y+point.y*bounds.height,width:(point.width??0)*bounds.width,height:(point.height??0)*bounds.height}}
 const positionEditor=()=>{if(!draft||!editor)return;const point=project(draft);if(!point)return;const transform=camera();editor.style.left=Math.max(8,Math.min(stage.clientWidth-300,(point.x+point.width)*transform.scale+transform.x+12))+'px';editor.style.top=Math.max(8,Math.min(stage.clientHeight-112,(point.y+point.height)*transform.scale+transform.y+12))+'px'}
 const draw=()=>{
  const focused=doc.activeElement instanceof HTMLElement?doc.activeElement.dataset.canvasComment:undefined,zoom=camera().scale;layer.replaceChildren()
  comments.forEach((comment,index)=>{const point=project(comment);if(!point)return;if(comment.width!==undefined&&comment.height!==undefined){const area=doc.createElement('div');area.className='th-canvas-comment-region';area.dataset.canvasCommentRegion=String(comment.id);area.style.left=point.x+'px';area.style.top=point.y+'px';area.style.width=point.width+'px';area.style.height=point.height+'px';area.style.borderWidth=(1/zoom)+'px';layer.append(area)}const marker=button(String(index+1));marker.className='th-canvas-comment-marker';marker.dataset.canvasComment=String(comment.id);marker.setAttribute('aria-label',text('imageCanvasComment')+' '+(index+1));marker.title=comment.content;marker.style.left=(point.x+point.width)+'px';marker.style.top=(point.y+point.height)+'px';marker.style.transform=`translate(-50%,-100%) scale(${1/zoom})`;marker.onclick=event=>{event.stopPropagation();open(comment)};layer.append(marker)})
  if(focused)layer.querySelector<HTMLElement>('[data-canvas-comment="'+focused+'"]')?.focus({preventScroll:true});positionEditor()
 }
 const open=(existing:Comment|undefined,coordinates?:Point,initial?:string)=>{
  if(editor){onNotice(text('imageCanvasFinishComment'));editor.querySelector('textarea')?.focus();return}closeDialog();const form=doc.createElement('div'),input=doc.createElement('textarea'),cancel=button(text('cancel')),send=button(text('send'))
  form.className='th-canvas-comment-editor';form.dataset.canvasCommentEditor='';form.setAttribute('role','group');form.setAttribute('aria-label',text('imageCanvasComment'));input.placeholder=text('imageCanvasCommentPlaceholder');input.setAttribute('aria-label',text('imageCanvasCommentPlaceholder'));input.maxLength=1000;input.rows=2;input.value=initial??existing?.content??'';send.disabled=!input.value.trim();send.dataset.canvasCommentSend=''
  const point=existing??coordinates;if(!point||!project(point))return
  draft={...(existing?{id:existing.id}:{}),imageId:point.imageId,x:point.x,y:point.y,...(point.width!==undefined&&point.height!==undefined?{width:point.width,height:point.height}:{}),content:input.value};keep()
  const done=()=>{const content=input.value.trim();if(existing){if(content)existing.content=content;else comments=comments.filter(item=>item.id!==existing.id)}else if(content&&draft)comments.push({...draft,id:++nextId,content});draft=undefined;closeEditor();draw();keep()}
  const cancelEdit=()=>{draft=undefined;closeEditor();keep();stage.focus({preventScroll:true})}
  input.oninput=()=>{send.disabled=!input.value.trim()&&!existing;if(draft){draft.content=input.value;keep()}};input.onkeydown=event=>{if(event.key==='Escape'){event.preventDefault();event.stopPropagation();cancelEdit()}else if(event.key==='Enter'&&!event.shiftKey&&!event.isComposing){event.preventDefault();done()}}
  send.onclick=done;cancel.onclick=cancelEdit;form.onclick=event=>event.stopPropagation();form.onpointerdown=event=>event.stopPropagation();form.append(input,cancel,send);stage.append(form);editor=form;positionEditor();input.focus({preventScroll:true})
 }
 const point=(clientX:number,clientY:number,imageId:string,endX=clientX,endY=clientY):Point|undefined=>{
  const bounds=imageBounds(imageId);if(!bounds||bounds.width<=0||bounds.height<=0)return
  const rect=stage.getBoundingClientRect(),transform=camera(),within=(value:number,min:number,max:number)=>Math.max(min,Math.min(max,value)),at=(x:number,y:number)=>({x:within((x-rect.left-transform.x)/transform.scale,bounds.x,bounds.x+bounds.width),y:within((y-rect.top-transform.y)/transform.scale,bounds.y,bounds.y+bounds.height)}),start=at(clientX,clientY),end=at(endX,endY)
  if(Math.hypot(end.x-start.x,end.y-start.y)<5)return {imageId,x:(start.x-bounds.x)/bounds.width,y:(start.y-bounds.y)/bounds.height}
  return {imageId,x:(Math.min(start.x,end.x)-bounds.x)/bounds.width,y:(Math.min(start.y,end.y)-bounds.y)/bounds.height,width:Math.abs(end.x-start.x)/bounds.width,height:Math.abs(end.y-start.y)/bounds.height}
 }
 return {
  setScope(value:string){if(value===scope)return comments.length>0||!!draft;keep();scope=value;const saved=retained.get(scope);comments=(saved?.comments??[]).map(comment=>({...comment}));draft=saved?.draft?{...saved.draft}:undefined;closeEditor();closeDialog();draw();return comments.length>0||!!draft},
  openAt(clientX:number,clientY:number,imageId:string,endX=clientX,endY=clientY){if(comments.length>=10){onNotice(text('imageCanvasCommentLimit'));return}const coordinates=point(clientX,clientY,imageId,endX,endY);if(coordinates)open(undefined,coordinates)},
  remove(id:number){if(!comments.some(comment=>comment.id===id))return false;if(draft?.id===id){draft=undefined;closeEditor()}comments=comments.filter(comment=>comment.id!==id);draw();keep();return true},
  refresh(){draw();if(draft&&!editor&&project(draft)){const value=draft;open(comments.find(comment=>comment.id===value.id),value,value.content)}},
  requestExit(onExit:()=>void){
   if(editor){onNotice(text('imageCanvasFinishComment'));editor.querySelector('textarea')?.focus();return}if(!comments.length){onExit();return}closeDialog()
   const box=doc.createElement('div'),title=doc.createElement('strong'),description=doc.createElement('p'),cancel=button(text('cancel')),discard=button(text('imageCanvasDiscard')),apply=button(text('imageCanvasApplyMock'))
   box.className='th-canvas-comment-dialog';box.dataset.canvasCommentDialog='';box.setAttribute('role','dialog');box.setAttribute('aria-label',text('imageCanvasPendingComments'));title.textContent=text('imageCanvasPendingComments');description.textContent=text('imageCanvasApplyExplanation');discard.dataset.canvasCommentDiscard='';apply.dataset.canvasCommentApply=''
   cancel.onclick=()=>{closeDialog();stage.focus({preventScroll:true})};discard.onclick=()=>{comments=[];keep();draw();closeDialog();onExit()};apply.onclick=()=>{comments=[];keep();draw();closeDialog();onNotice(text('imageCanvasAppliedMock'));onExit()};box.onclick=event=>event.stopPropagation();box.onpointerdown=event=>event.stopPropagation();box.append(title,description,cancel,discard,apply);stage.append(box);dialog=box;cancel.focus({preventScroll:true})
  },
  dispose(){keep();closeEditor();closeDialog();layer.remove()},
 }
}
