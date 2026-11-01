import type {SlidePage} from '../conversation/slides'
import type {SlideEditCommand} from '../conversation/slide-edit'
import type {StructuredSlideElement} from '../conversation/structured-slide'
import {openSlideContextMenu} from './slide-context-menu'
import {appendSlideTextToolbar} from './slide-text-toolbar'
import {appendSlideShapeToolbar} from './slide-shape-toolbar'
import {appendSlideChartToolbar} from './slide-chart-toolbar'
import {openSlideChartDialog} from './slide-chart-dialog'
import {appendSlideImageToolbar} from './slide-image-toolbar'
import {mountSlideImageCrop} from './slide-image-crop'
import {appendSlideTableToolbar} from './slide-table-toolbar'
import {resizeSlideTableTracks,slideTableTracks} from '../conversation/slide-table-dimensions'
import {slideTableCellBoxes} from '../conversation/slide-table-layout'
import {snapSlideMove,snapSlideResize,type SlideSnapGuide} from '../conversation/slide-snap'
import {appendSlideCellToolbar} from './slide-cell-toolbar'
import {text} from '../i18n'
import '../visual/slide-editor.css'

type Bounds=[number,number,number,number]
type Handle='nw'|'n'|'ne'|'e'|'se'|'s'|'sw'|'w'
interface Change {undo:SlideEditCommand;redo:SlideEditCommand}
interface Drag {pointer:number;id:string;before:Bounds;after:Bounds;startX:number;startY:number;scale:number;handle?:Handle;guides?:SlideSnapGuide[]}
interface TableDrag {pointer:number;id:string;axis:'column'|'row';index:number;before?:number[];bounds:Bounds;lengths:number[];after:number[];start:number;scale:number}
const clone=<T>(value:T):T=>JSON.parse(JSON.stringify(value)) as T
const round=(n:number)=>Math.round(Math.max(-100000,Math.min(100000,n))*100)/100
const same=(a:unknown,b:unknown)=>JSON.stringify(a)===JSON.stringify(b)
const isRecord=(value:unknown):value is Record<string,unknown>=>!!value&&typeof value==='object'&&!Array.isArray(value)
const resize=(before:Bounds,handle:Handle,dx:number,dy:number):Bounds=>{
 let [x,y,w,h]=before;const right=x+w,bottom=y+h
 if(handle.includes('w')){x=Math.min(right-1,x+dx);w=right-x}else if(handle.includes('e'))w=Math.max(1,w+dx)
 if(handle.includes('n')){y=Math.min(bottom-1,y+dy);h=bottom-y}else if(handle.includes('s'))h=Math.max(1,h+dy)
 return [round(x),round(y),round(w),round(h)]
}

/** Local structured-page interaction. The validated model owns every committed edit. */
export function mountSlideEditor(host:HTMLElement,onAction:(command:SlideEditCommand)=>Promise<boolean|undefined>,notify:(message:string)=>void){
 const doc=host.ownerDocument,layer=doc.createElement('div'),toolbar=doc.createElement('div');layer.className='th-slide-edit-layer';layer.dataset.slideEditLayer='';layer.tabIndex=0;layer.setAttribute('role','region');layer.setAttribute('aria-label',text('slidesEditCanvas'));toolbar.className='th-slide-edit-toolbar';toolbar.dataset.slideEditToolbar='';toolbar.setAttribute('role','toolbar');toolbar.setAttribute('aria-label',text('slidesEditTools'));host.append(layer,toolbar)
 let page:SlidePage|undefined,allowed=false,selected:string|undefined,selectedCell:{id:string;row:number;column:number}|undefined,drag:Drag|undefined,tableDrag:TableDrag|undefined,busy=false,disposed=false,dialog:HTMLDialogElement|undefined,dialogTrigger:HTMLElement|undefined
 let past:Change[]=[],future:Change[]=[],generation=0,copySequence=0,clipboard:StructuredSlideElement|undefined,closeMenu:((restore?:boolean)=>void)|undefined,disposeTools:(()=>void)|undefined,chartDialog:ReturnType<typeof openSlideChartDialog>|undefined,cropSession:ReturnType<typeof mountSlideImageCrop>|undefined
 const elements=()=>page?.structured?.page.elements??[],current=()=>elements().find(item=>item.elementId===selected),order=()=>elements().map(item=>item.elementId)
 const button=(label:string,action:()=>void)=>{const item=doc.createElement('button');item.type='button';item.textContent=label;item.setAttribute('aria-label',label);item.onclick=action;return item}
 const drawGuides=(values:SlideSnapGuide[],size:[number,number],scale:number,left:number,top:number)=>{
  if(!values.length)return
  const ns='http://www.w3.org/2000/svg',svg=doc.createElementNS(ns,'svg'),rectangles=new Map<string,SlideSnapGuide['targets'][number]>()
  svg.classList.add('th-slide-snap-guides');svg.dataset.slideSnapGuides='';svg.setAttribute('aria-hidden','true');svg.setAttribute('viewBox',`0 0 ${size[0]} ${size[1]}`);svg.style.left=left+'px';svg.style.top=top+'px';svg.style.width=size[0]*scale+'px';svg.style.height=size[1]*scale+'px'
  for(const guide of values)for(const target of guide.targets)rectangles.set([target.x,target.y,target.width,target.height].join(','),target)
  for(const target of rectangles.values()){
   const rect=doc.createElementNS(ns,'rect');rect.dataset.slideGuideTarget='';rect.setAttribute('x',String(target.x));rect.setAttribute('y',String(target.y));rect.setAttribute('width',String(target.width));rect.setAttribute('height',String(target.height));rect.setAttribute('fill','none');rect.setAttribute('stroke','#888');rect.setAttribute('opacity','.5');rect.setAttribute('stroke-width',String(1/scale));rect.setAttribute('stroke-dasharray',`${2/scale} ${2/scale}`);svg.append(rect)
  }
  for(const guide of values){
   const line=doc.createElementNS(ns,'line');line.dataset.slideGuide=guide.orientation;line.setAttribute('stroke','#0081f2');line.setAttribute('stroke-width',String(1.5/scale));line.setAttribute('stroke-dasharray',`${3/scale} ${2/scale}`)
   const vertical=guide.orientation==='vertical';line.setAttribute('x1',String(vertical?guide.line:guide.start));line.setAttribute('x2',String(vertical?guide.line:guide.end));line.setAttribute('y1',String(vertical?guide.start:guide.line));line.setAttribute('y2',String(vertical?guide.end:guide.line));svg.append(line)
  }
  layer.append(svg)
 }
 const setBusy=(value:boolean)=>{busy=value;toolbar.querySelectorAll<HTMLButtonElement|HTMLInputElement|HTMLSelectElement>('button,input,select').forEach(item=>item.disabled=value||item.dataset.unavailable==='true')}
 const commit=async(command:SlideEditCommand,history?:Change,from?:'undo'|'redo')=>{
  if(!allowed||busy||!page||command.pageId!==page.id)return false
  const active=doc.activeElement instanceof HTMLElement?doc.activeElement:undefined,focusKeys=['slideEditLayer','slideEditElement','slideEditResize','slideTableDivider','slideTableCell','slideEditUndo','slideEditRedo','slideEditText','slideEditBackward','slideEditForward','slideEditDelete','slideTextControl','slidePaintControl','slideChartControl','slideImageControl','slideTableControl','slideCellControl'],focusKey=active&&host.contains(active)?focusKeys.find(key=>key in active.dataset):undefined,focusValue=focusKey?active?.dataset[focusKey]:undefined,focusIndex=active?.dataset.slideTableIndex
  const version=generation;setBusy(true)
  try{
   const ok=await onAction(command)
   if(disposed||version!==generation)return false
   if(!ok){notify(text('slidesEditFailed'));return false}
   if(from==='undo'){const item=past.pop();if(item)future.push(item)}else if(from==='redo'){const item=future.pop();if(item)past.push(item)}else if(history){past.push(history);if(past.length>50)past.shift();future=[]}
   return true
  }catch{if(!disposed&&version===generation)notify(text('slidesEditFailed'));return false}
  finally{if(!disposed&&version===generation){setBusy(false);draw();if(allowed&&focusKey&&doc.activeElement===doc.body){const target=[...host.querySelectorAll<HTMLElement>('[data-slide-edit-layer],[data-slide-edit-element],[data-slide-edit-resize],[data-slide-table-divider],[data-slide-table-cell],[data-slide-edit-undo],[data-slide-edit-redo],[data-slide-edit-text],[data-slide-edit-backward],[data-slide-edit-forward],[data-slide-edit-delete],[data-slide-text-control],[data-slide-paint-control],[data-slide-chart-control],[data-slide-image-control],[data-slide-table-control],[data-slide-cell-control]')].find(item=>focusKey in item.dataset&&item.dataset[focusKey]===focusValue&&(focusKey!=='slideTableDivider'||item.dataset.slideTableIndex===focusIndex)&&!item.matches(':disabled'));if(target)target.focus({preventScroll:true});else if(focusKey==='slideEditElement'||focusKey==='slideEditResize'||focusKey==='slideTableDivider'||focusKey==='slideTableCell')layer.focus({preventScroll:true})}}}
 }
 const changeBounds=(element:StructuredSlideElement,after:Bounds)=>{
  if(!page||same(element.bounds,after))return
  const before=[...element.bounds] as Bounds,id=element.elementId,pageId=page.id
  const redo:SlideEditCommand={kind:'bounds',pageId,elementId:id,before,after},undo:SlideEditCommand={kind:'bounds',pageId,elementId:id,before:after,after:before}
  void commit(redo,{undo,redo})
 }
 const styleText=(element:StructuredSlideElement,next:Record<string,unknown>)=>{
  if(!page||element.elementType!=='text'||!isRecord(element.content)||same(element.content,next))return
  const before=clone(element.content),after=clone(next),pageId=page.id,elementId=element.elementId
  const redo:SlideEditCommand={kind:'text-style',pageId,elementId,before,after},undo:SlideEditCommand={kind:'text-style',pageId,elementId,before:after,after:before};void commit(redo,{undo,redo})
 }
 const stylePaint=(element:StructuredSlideElement,next:StructuredSlideElement)=>{
  if(!page||!['shape','icon'].includes(element.elementType)||same(element,next))return
  const before=clone(element),after=clone(next),pageId=page.id,elementId=element.elementId
  const redo:SlideEditCommand={kind:'paint',pageId,elementId,before,after},undo:SlideEditCommand={kind:'paint',pageId,elementId,before:after,after:before};void commit(redo,{undo,redo})
 }
 const styleChart=(element:StructuredSlideElement,next:StructuredSlideElement)=>{
  if(!page||element.elementType!=='chart'||same(element,next))return Promise.resolve(false)
  const before=clone(element),after=clone(next),pageId=page.id,elementId=element.elementId
  const redo:SlideEditCommand={kind:'chart',pageId,elementId,before,after},undo:SlideEditCommand={kind:'chart',pageId,elementId,before:after,after:before};return commit(redo,{undo,redo})
 }
 const changeImage=(element:StructuredSlideElement,next:StructuredSlideElement,operation:'crop'|'replace')=>{
  if(!page||element.elementType!=='image')return Promise.resolve(false)
  if(same(element,next))return Promise.resolve(true)
  const before=clone(element),after=clone(next),pageId=page.id,elementId=element.elementId
  const redo:SlideEditCommand={kind:'image',operation,pageId,elementId,before,after},undo:SlideEditCommand={kind:'image',operation,pageId,elementId,before:after,after:before};return commit(redo,{undo,redo})
 }
 const styleTable=(element:StructuredSlideElement,next:StructuredSlideElement)=>{
  if(!page||element.elementType!=='table'||same(element,next))return
  const before=clone(element),after=clone(next),pageId=page.id,elementId=element.elementId
  const redo:SlideEditCommand={kind:'table-style',pageId,elementId,before,after},undo:SlideEditCommand={kind:'table-style',pageId,elementId,before:after,after:before};void commit(redo,{undo,redo})
 }
 const styleCell=(element:StructuredSlideElement,cell:Record<string,unknown>,next:Record<string,unknown>)=>{
  if(!page||element.elementType!=='table'||!selectedCell||selectedCell.id!==element.elementId||same(cell,next))return
  const before=clone(cell),after=clone(next),pageId=page.id,elementId=element.elementId,{row,column}=selectedCell
  const redo:SlideEditCommand={kind:'cell-style',pageId,elementId,row,column,before,after},undo:SlideEditCommand={kind:'cell-style',pageId,elementId,row,column,before:after,after:before};void commit(redo,{undo,redo})
 }
 const changeTableTracks=(element:StructuredSlideElement,axis:'column'|'row',before:number[]|undefined,lengths:number[],initial:number[])=>{
  if(!page||same(lengths,initial))return
  const pageId=page.id,elementId=element.elementId,bounds=[...element.bounds] as Bounds,after=axis==='column'?lengths.map(value=>value/bounds[2]):lengths
  const redo:SlideEditCommand={kind:'table-dimensions',axis,pageId,elementId,bounds,before,after},undo:SlideEditCommand={kind:'table-dimensions',axis,pageId,elementId,bounds,before:after,after:before};void commit(redo,{undo,redo})
 }
 const reorder=(direction:'front'|'back'|'forward'|'backward')=>{
  const element=current();if(!page||!element)return
  const before=order(),after=before.slice(),index=after.indexOf(element.elementId),destination=direction==='front'?after.length-1:direction==='back'?0:direction==='forward'?Math.min(after.length-1,index+1):Math.max(0,index-1)
  if(index===destination)return
  after.splice(index,1);after.splice(destination,0,element.elementId)
  const redo:SlideEditCommand={kind:'order',pageId:page.id,elementId:element.elementId,before,after},undo:SlideEditCommand={kind:'order',pageId:page.id,elementId:element.elementId,before:after,after:before};void commit(redo,{undo,redo})
 }
 const remove=()=>{
  const element=current();if(!page||!element)return
  const before=order(),index=before.indexOf(element.elementId),remaining=before.filter(id=>id!==element.elementId),copy=clone(element),hadEditorFocus=!!doc.activeElement&&layer.contains(doc.activeElement)
  const redo:SlideEditCommand={kind:'delete',pageId:page.id,elementId:element.elementId,before:copy},undo:SlideEditCommand={kind:'insert',pageId:page.id,elementId:element.elementId,before:remaining,index,element:copy};selected=undefined;selectedCell=undefined
  void commit(redo,{undo,redo}).then(ok=>{if(ok&&!disposed&&allowed&&hadEditorFocus&&doc.activeElement===doc.body)layer.focus({preventScroll:true})})
 }
 const copy=()=>{const element=current();if(element)clipboard=clone(element)}
 const insertCopy=(source:StructuredSlideElement|undefined)=>{
  if(!page||!allowed||busy||!source)return
  const pageId=page.id,before=order();let id:string
  do{id='slide-copy-'+(++copySequence)}while(before.includes(id))
  const element=clone(source);element.elementId=id;element.bounds=[round(element.bounds[0]+12),round(element.bounds[1]+12),element.bounds[2],element.bounds[3]]
  const redo:SlideEditCommand={kind:'insert',pageId,elementId:id,before,index:before.length,element},undo:SlideEditCommand={kind:'delete',pageId,elementId:id,before:clone(element)}
  void commit(redo,{undo,redo}).then(ok=>{if(ok&&!disposed&&allowed&&page?.id===pageId){const focused=!!doc.activeElement&&layer.contains(doc.activeElement);selected=id;selectedCell=undefined;draw(true);if(focused)restoreEditorFocus()}})
 }
 const restoreEditorFocus=()=>{const target=[...layer.querySelectorAll<HTMLElement>('[data-slide-edit-element]')].find(item=>item.dataset.slideEditElement===selected);(target??layer).focus({preventScroll:true})}
 const editChart=(element:StructuredSlideElement)=>{
  if(!allowed||busy||!page?.structured||chartDialog)return
  chartDialog=openSlideChartDialog(doc,element,page.structured.theme,next=>styleChart(element,next),restore=>{chartDialog=undefined;if(restore&&!disposed&&allowed)restoreEditorFocus()})
 }
 const cropImage=(element:StructuredSlideElement)=>{
  if(!allowed||busy||!page?.structured||cropSession)return
  cropSession=mountSlideImageCrop(host,page.structured.size,element,next=>changeImage(element,next,'crop'),restore=>{cropSession=undefined;if(restore&&!disposed){draw();if(allowed)restoreEditorFocus()}});draw()
 }
 const showMenu=(x:number,y:number,elementId?:string)=>{
  if(!allowed||busy)return
  closeMenu?.();if(selected!==elementId)selectedCell=undefined;selected=elementId;draw(true)
  const actions=elementId?[
   {id:'copy',label:text('slidesEditCopy'),shortcut:'Ctrl+C',run:copy},
   {id:'duplicate',label:text('slidesEditDuplicate'),shortcut:'Ctrl+D',run:()=>insertCopy(current())},
   {id:'delete',label:text('slidesEditDelete'),shortcut:'Del',run:remove},
  ]:[{id:'paste',label:text('slidesEditPaste'),shortcut:'Ctrl+V',disabled:!clipboard,run:()=>insertCopy(clipboard)}]
  closeMenu=openSlideContextMenu(doc,x,y,actions,restoreEditorFocus,()=>{closeMenu=undefined})
 }
 const closeDialog=()=>{if(!dialog)return;const value=dialog,trigger=dialogTrigger;dialog=undefined;dialogTrigger=undefined;if(value.open)value.close();value.remove();if(trigger?.isConnected&&!trigger.matches(':disabled'))trigger.focus({preventScroll:true});else if(layer.isConnected)layer.focus({preventScroll:true})}
 const edit=()=>{
  const element=current();if(!page||!element||busy||!allowed||!['text','table'].includes(element.elementType))return
  const pageId=page.id,id=element.elementId,box=doc.createElement('dialog'),form=doc.createElement('form'),title=doc.createElement('h2'),input=doc.createElement('textarea'),controls=doc.createElement('div'),cancel=button(text('cancel'),closeDialog),save=doc.createElement('button');box.className='th-slide-edit-dialog';box.setAttribute('aria-label',text(element.elementType==='text'?'slidesEditText':'slidesEditCell'));form.method='dialog';form.dataset.slideEditForm='';controls.dataset.slideEditActions='';input.dataset.slideEditInput='';title.textContent=text(element.elementType==='text'?'slidesEditText':'slidesEditCell');input.maxLength=32000;input.setAttribute('aria-label',title.textContent);save.type='submit';save.textContent=text('save');controls.append(cancel,save);form.append(title)
  let select:HTMLSelectElement|undefined
  const cells:{row:number;column:number;displayColumn:number;text:string}[]=[]
  if(element.elementType==='table'&&Array.isArray(element.rows)){
   const columns=new Map(slideTableCellBoxes(element).map(cell=>[cell.row+':'+cell.index,cell.column]))
   element.rows.forEach((row,rowIndex)=>{if(Array.isArray(row))row.forEach((cell,column)=>{if(isRecord(cell)){const content=isRecord(cell.content)?cell.content:undefined;cells.push({row:rowIndex,column,displayColumn:columns.get(rowIndex+':'+column)??column,text:typeof content?.text==='string'?content.text:''})}})})
   if(!cells.length||cells.length>500){notify(text('slidesEditTableUnavailable'));return}
   select=doc.createElement('select');select.setAttribute('aria-label',text('slidesEditChooseCell'));cells.forEach((cell,index)=>{const option=doc.createElement('option');option.value=String(index);option.textContent=text('slidesEditCellPosition').replace('{row}',String(cell.row+1)).replace('{column}',String(cell.displayColumn+1));select!.append(option)});const active=selectedCell?.id===element.elementId?cells.findIndex(cell=>cell.row===selectedCell?.row&&cell.column===selectedCell?.column):-1;select.value=String(Math.max(0,active));select.onchange=()=>{input.value=cells[Number(select!.value)].text};input.value=cells[Number(select.value)].text;form.append(select)
  }else input.value=isRecord(element.content)&&typeof element.content.text==='string'?element.content.text:''
  form.append(input,controls);box.append(form);dialogTrigger=doc.activeElement instanceof HTMLElement?doc.activeElement:undefined;doc.body.append(box);dialog=box
  box.addEventListener('cancel',event=>{event.preventDefault();closeDialog()});box.addEventListener('close',()=>{if(dialog===box){dialog=undefined;box.remove()}})
  form.onsubmit=event=>{event.preventDefault();const value=input.value;let redo:SlideEditCommand,undo:SlideEditCommand
   if(select){const cell=cells[Number(select.value)];redo={kind:'cell',pageId,elementId:id,row:cell.row,column:cell.column,before:cell.text,after:value};undo={...redo,before:value,after:cell.text}}
   else{const before=isRecord(element.content)&&typeof element.content.text==='string'?element.content.text:'';redo={kind:'text',pageId,elementId:id,before,after:value};undo={...redo,before:value,after:before}}
   closeDialog();if(redo.before!==redo.after)void commit(redo,{undo,redo})
  }
  try{box.showModal()}catch{box.setAttribute('open','')}input.focus()
 }
 const draw=(suppressFocus=false)=>{
  const active=doc.activeElement instanceof HTMLElement?doc.activeElement:undefined,focusedElement=active&&layer.contains(active)?active.dataset.slideEditElement:undefined,focusedHandle=active&&layer.contains(active)?active.dataset.slideEditResize:undefined,focusedDivider=active&&layer.contains(active)?active.dataset.slideTableDivider:undefined,focusedDividerIndex=active?.dataset.slideTableIndex,focusedCell=active&&layer.contains(active)?active.dataset.slideTableCell:undefined
  const focusedAction=active&&toolbar.contains(active)?['slideEditUndo','slideEditRedo','slideEditText','slideEditBackward','slideEditForward','slideEditDelete'].find(key=>key in active.dataset):undefined,focusedTextControl=active&&toolbar.contains(active)?active.dataset.slideTextControl:undefined,focusedPaintControl=active&&toolbar.contains(active)?active.dataset.slidePaintControl:undefined,focusedChartControl=active&&toolbar.contains(active)?active.dataset.slideChartControl:undefined,focusedImageControl=active&&toolbar.contains(active)?active.dataset.slideImageControl:undefined,focusedTableControl=active&&toolbar.contains(active)?active.dataset.slideTableControl:undefined,focusedCellControl=active&&toolbar.contains(active)?active.dataset.slideCellControl:undefined
  disposeTools?.();disposeTools=undefined;layer.replaceChildren();toolbar.replaceChildren();const slide=page?.structured
  layer.hidden=toolbar.hidden=!allowed||!slide||!!page?.previewState||!!cropSession;host.dataset.slideEditorActive=String(!toolbar.hidden)
  if(layer.hidden||!slide)return
  if(selected&&!elements().some(item=>item.elementId===selected))selected=undefined
  const width=host.clientWidth,height=host.clientHeight,scale=Math.min(width/slide.size[0],height/slide.size[1]);if(!width||!height||!scale)return
  const left=(width-slide.size[0]*scale)/2,top=(height-slide.size[1]*scale)/2
  if(drag?.guides)drawGuides(drag.guides,slide.size,scale,left,top)
  elements().forEach(element=>{
   const hit=doc.createElement('button'),bounds=drag?.id===element.elementId?drag.after:element.bounds,[x,y,w,h]=bounds
   const typeName={text:text('slidesElementText'),shape:text('slidesElementShape'),image:text('slidesElementImage'),icon:text('slidesElementIcon'),table:text('slidesElementTable'),chart:text('slidesElementChart')}[element.elementType]
   hit.type='button';hit.className='th-slide-edit-element';hit.dataset.slideEditElement=element.elementId;hit.dataset.selected=String(element.elementId===selected);hit.setAttribute('aria-label',text('slidesEditElement').replace('{type}',typeName).replace('{id}',element.elementId));hit.setAttribute('aria-pressed',String(element.elementId===selected));hit.style.left=(left+x*scale)+'px';hit.style.top=(top+y*scale)+'px';hit.style.width=Math.max(8,w*scale)+'px';hit.style.height=Math.max(8,h*scale)+'px';if(element.rotation)hit.style.transform=`rotate(${element.rotation}deg)`
   hit.onpointerdown=event=>{if(event.button!==0||busy)return;event.preventDefault();event.stopPropagation();selectedCell=undefined;selected=element.elementId;drag={pointer:event.pointerId,id:element.elementId,before:[...element.bounds] as Bounds,after:[...element.bounds] as Bounds,startX:event.clientX,startY:event.clientY,scale};layer.setPointerCapture(event.pointerId);draw()}
   hit.onfocus=()=>{if(selected!==element.elementId){selectedCell=undefined;selected=element.elementId;draw();[...layer.querySelectorAll<HTMLElement>('[data-slide-edit-element]')].find(item=>item.dataset.slideEditElement===element.elementId)?.focus({preventScroll:true})}}
   hit.onkeydown=event=>{if(!allowed||busy)return;if(event.key==='Delete'||event.key==='Backspace'){event.preventDefault();selected=element.elementId;remove();return}if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(event.key)){event.preventDefault();selected=element.elementId;const amount=event.shiftKey?10:1,[x,y,w,h]=element.bounds;changeBounds(element,[round(x+(event.key==='ArrowRight'?amount:event.key==='ArrowLeft'?-amount:0)),round(y+(event.key==='ArrowDown'?amount:event.key==='ArrowUp'?-amount:0)),w,h])}}
   layer.append(hit)
  })
  const chosen=current(),box=chosen&&(drag?.id===chosen.elementId?drag.after:chosen.bounds)
  const cellSelection=selectedCell,cellRows=chosen?.elementType==='table'&&Array.isArray(chosen.rows)?chosen.rows:undefined,cellValue=cellSelection&&cellSelection.id===chosen?.elementId&&cellRows&&Array.isArray(cellRows[cellSelection.row])?cellRows[cellSelection.row][cellSelection.column]:undefined,activeCell=isRecord(cellValue)?cellValue:undefined
  if(selectedCell&&!activeCell)selectedCell=undefined
  if(chosen?.elementType==='table'&&!chosen.rotation&&!drag){const cells=slideTableCellBoxes(chosen);if(cells.length<=500)cells.forEach(item=>{const [x,y,w,h]=item.bounds,control=button(text('slidesTableCell').replace('{row}',String(item.row+1)).replace('{column}',String(item.column+1)),()=>{}),id=item.row+':'+item.index;control.textContent='';control.className='th-slide-table-cell';control.dataset.slideTableCell=id;control.dataset.selected=String(selectedCell?.id===chosen.elementId&&selectedCell.row===item.row&&selectedCell.column===item.index);control.setAttribute('aria-pressed',control.dataset.selected);Object.assign(control.style,{left:(left+x*scale)+'px',top:(top+y*scale)+'px',width:(w*scale)+'px',height:(h*scale)+'px'})
   const choose=()=>{selectedCell={id:chosen.elementId,row:item.row,column:item.index};draw(true);[...layer.querySelectorAll<HTMLElement>('[data-slide-table-cell]')].find(target=>target.dataset.slideTableCell===id)?.focus({preventScroll:true})}
   control.onpointerdown=event=>{if(event.button!==0||busy)return;event.preventDefault();event.stopPropagation();choose()};control.onfocus=()=>{if(selectedCell?.id!==chosen.elementId||selectedCell.row!==item.row||selectedCell.column!==item.index)choose()};control.onkeydown=event=>{if(event.key==='Enter'&&!busy){event.preventDefault();event.stopPropagation();edit()}};layer.append(control)
  })}
  if(chosen&&box&&!chosen.rotation){const [x,y,w,h]=box;(['nw','n','ne','e','se','s','sw','w'] as Handle[]).forEach(handle=>{const control=button(text('slidesEditResize')+' '+handle,()=>{});control.textContent='';control.dataset.slideEditResize=handle;control.className='th-slide-edit-handle';const cx=handle.includes('w')?x:handle.includes('e')?x+w:x+w/2,cy=handle.includes('n')?y:handle.includes('s')?y+h:y+h/2;control.style.left=(left+cx*scale)+'px';control.style.top=(top+cy*scale)+'px';control.onpointerdown=event=>{if(event.button!==0||busy)return;event.preventDefault();event.stopPropagation();drag={pointer:event.pointerId,id:chosen.elementId,before:[...chosen.bounds] as Bounds,after:[...chosen.bounds] as Bounds,startX:event.clientX,startY:event.clientY,scale,handle};layer.setPointerCapture(event.pointerId)};control.onkeydown=event=>{if(busy||!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(event.key))return;event.preventDefault();event.stopPropagation();const step=event.shiftKey?10:1,dx=event.key==='ArrowRight'?step:event.key==='ArrowLeft'?-step:0,dy=event.key==='ArrowDown'?step:event.key==='ArrowUp'?-step:0;changeBounds(chosen,resize(chosen.bounds,handle,dx,dy))};layer.append(control)})}
  if(chosen?.elementType==='table'&&!chosen.rotation){const [x,y,w,h]=chosen.bounds;(['column','row'] as const).forEach(axis=>{
   const initial=slideTableTracks(chosen,axis),tracks=tableDrag?.id===chosen.elementId&&tableDrag.axis===axis?tableDrag.after:initial;if(!initial||!tracks)return
   let offset=0;tracks.slice(0,-1).forEach((length,index)=>{offset+=length;const control=button(text(axis==='column'?'slidesTableResizeColumn':'slidesTableResizeRow'),()=>{});control.textContent='';control.className='th-slide-table-divider';control.dataset.slideTableDivider=axis;control.dataset.slideTableIndex=String(index);control.disabled=tracks[index]+tracks[index+1]<24
    if(axis==='column')Object.assign(control.style,{left:(left+(x+offset)*scale)+'px',top:(top+y*scale)+'px',height:(h*scale)+'px'});else Object.assign(control.style,{left:(left+x*scale)+'px',top:(top+(y+offset)*scale)+'px',width:(w*scale)+'px'})
    const value=chosen[axis==='column'?'columnWidths':'rowHeights'],before=Array.isArray(value)?[...value] as number[]:undefined
    control.onpointerdown=event=>{if(event.button!==0||busy||control.disabled)return;event.preventDefault();event.stopPropagation();selectedCell=undefined;tableDrag={pointer:event.pointerId,id:chosen.elementId,axis,index,before,bounds:[...chosen.bounds] as Bounds,lengths:[...initial],after:[...initial],start:axis==='column'?event.clientX:event.clientY,scale};layer.setPointerCapture(event.pointerId)}
    control.onkeydown=event=>{const positive=axis==='column'?'ArrowRight':'ArrowDown',negative=axis==='column'?'ArrowLeft':'ArrowUp';if(busy||control.disabled||![positive,negative].includes(event.key))return;event.preventDefault();event.stopPropagation();const next=resizeSlideTableTracks(initial,index,(event.key===positive?1:-1)*(event.shiftKey?10:1));if(next)changeTableTracks(chosen,axis,before,next,initial)};layer.append(control)
   })
  })}
  const undo=button(text('slidesEditUndo'),()=>{const item=past.at(-1);if(item)void commit(item.undo,undefined,'undo')}),redo=button(text('slidesEditRedo'),()=>{const item=future.at(-1);if(item)void commit(item.redo,undefined,'redo')});undo.dataset.slideEditUndo='';redo.dataset.slideEditRedo='';undo.dataset.unavailable=String(!past.length);redo.dataset.unavailable=String(!future.length);toolbar.append(undo,redo)
  if(chosen){if(chosen.elementType==='text'||chosen.elementType==='table'){const control=button(text(chosen.elementType==='text'?'slidesEditText':'slidesEditCell'),edit);control.dataset.slideEditText='';toolbar.append(control)}if(chosen.elementType==='text')disposeTools=appendSlideTextToolbar(toolbar,chosen,slide.theme,next=>styleText(chosen,next));else if(chosen.elementType==='shape'||chosen.elementType==='icon')disposeTools=appendSlideShapeToolbar(toolbar,chosen,slide.theme,next=>stylePaint(chosen,next),next=>changeBounds(chosen,next));else if(chosen.elementType==='chart')disposeTools=appendSlideChartToolbar(toolbar,chosen,()=>editChart(chosen),next=>{void styleChart(chosen,next)});else if(chosen.elementType==='image')disposeTools=appendSlideImageToolbar(toolbar,chosen,()=>cropImage(chosen),()=>insertCopy(chosen),next=>{void changeImage(chosen,next,'replace')},notify);else if(chosen.elementType==='table')disposeTools=activeCell?appendSlideCellToolbar(toolbar,chosen,activeCell,slide.theme,next=>styleCell(chosen,activeCell,next)):appendSlideTableToolbar(toolbar,chosen,slide.theme,next=>styleTable(chosen,next));const back=button(text('slidesEditBackward'),()=>reorder('backward')),front=button(text('slidesEditForward'),()=>reorder('forward')),del=button(text('slidesEditDelete'),remove);back.dataset.slideEditBackward='';front.dataset.slideEditForward='';del.dataset.slideEditDelete='';toolbar.append(back,front,del)}
  setBusy(busy)
  if(!suppressFocus&&!drag&&focusedElement){[...layer.querySelectorAll<HTMLElement>('[data-slide-edit-element]')].find(item=>item.dataset.slideEditElement===focusedElement)?.focus({preventScroll:true})}
  else if(!suppressFocus&&!drag&&focusedHandle){[...layer.querySelectorAll<HTMLElement>('[data-slide-edit-resize]')].find(item=>item.dataset.slideEditResize===focusedHandle)?.focus({preventScroll:true})}
  else if(!suppressFocus&&!drag&&!tableDrag&&focusedDivider){[...layer.querySelectorAll<HTMLElement>('[data-slide-table-divider]')].find(item=>item.dataset.slideTableDivider===focusedDivider&&item.dataset.slideTableIndex===focusedDividerIndex&&!item.matches(':disabled'))?.focus({preventScroll:true})}
  else if(!suppressFocus&&!drag&&!tableDrag&&focusedCell){[...layer.querySelectorAll<HTMLElement>('[data-slide-table-cell]')].find(item=>item.dataset.slideTableCell===focusedCell)?.focus({preventScroll:true})}
  else if(!suppressFocus&&!drag&&focusedAction){const target=[...toolbar.querySelectorAll<HTMLButtonElement>('button')].find(item=>focusedAction in item.dataset&&!item.disabled);target?.focus({preventScroll:true})}
  else if(!suppressFocus&&!drag&&focusedTextControl){[...toolbar.querySelectorAll<HTMLElement>('[data-slide-text-control]')].find(item=>item.dataset.slideTextControl===focusedTextControl&&!item.matches(':disabled'))?.focus({preventScroll:true})}
  else if(!suppressFocus&&!drag&&focusedPaintControl){[...toolbar.querySelectorAll<HTMLElement>('[data-slide-paint-control]')].find(item=>item.dataset.slidePaintControl===focusedPaintControl&&!item.matches(':disabled'))?.focus({preventScroll:true})}
  else if(!suppressFocus&&!drag&&focusedChartControl){[...toolbar.querySelectorAll<HTMLElement>('[data-slide-chart-control]')].find(item=>item.dataset.slideChartControl===focusedChartControl&&!item.matches(':disabled'))?.focus({preventScroll:true})}
  else if(!suppressFocus&&!drag&&focusedImageControl){[...toolbar.querySelectorAll<HTMLElement>('[data-slide-image-control]')].find(item=>item.dataset.slideImageControl===focusedImageControl&&!item.matches(':disabled'))?.focus({preventScroll:true})}
  else if(!suppressFocus&&!drag&&focusedTableControl){[...toolbar.querySelectorAll<HTMLElement>('[data-slide-table-control]')].find(item=>item.dataset.slideTableControl===focusedTableControl&&!item.matches(':disabled'))?.focus({preventScroll:true})}
  else if(!suppressFocus&&!drag&&focusedCellControl){[...toolbar.querySelectorAll<HTMLElement>('[data-slide-cell-control]')].find(item=>item.dataset.slideCellControl===focusedCellControl&&!item.matches(':disabled'))?.focus({preventScroll:true})}
 }
 layer.onpointermove=event=>{if(tableDrag?.pointer===event.pointerId){const delta=((tableDrag.axis==='column'?event.clientX:event.clientY)-tableDrag.start)/tableDrag.scale,next=resizeSlideTableTracks(tableDrag.lengths,tableDrag.index,delta);if(next){tableDrag.after=next;draw()}return}if(!drag||drag.pointer!==event.pointerId)return;const element=elements().find(item=>item.elementId===drag!.id),slide=page?.structured;if(!element||!slide)return;const dx=(event.clientX-drag.startX)/drag.scale,dy=(event.clientY-drag.startY)/drag.scale,bounds:Bounds=drag.handle?resize(drag.before,drag.handle,dx,dy):[round(drag.before[0]+dx),round(drag.before[1]+dy),drag.before[2],drag.before[3]],snapped=drag.handle?snapSlideResize(bounds,drag.handle,element,elements(),slide.size):snapSlideMove(bounds,element,elements(),slide.size);drag.after=snapped.bounds;drag.guides=snapped.guides;draw()}
 const end=(event:PointerEvent)=>{if(tableDrag?.pointer===event.pointerId){const value=tableDrag;tableDrag=undefined;if(event.type!=='pointercancel'){const element=elements().find(item=>item.elementId===value.id),key=value.axis==='column'?'columnWidths':'rowHeights';if(element&&same(element.bounds,value.bounds)&&same(element[key],value.before))changeTableTracks(element,value.axis,value.before,value.after,value.lengths)}draw();return}if(!drag||drag.pointer!==event.pointerId)return;const value=drag;drag=undefined;if(event.type!=='pointercancel'){const element=elements().find(item=>item.elementId===value.id);if(element&&same(element.bounds,value.before))changeBounds(element,value.after)}draw()}
 layer.onpointerup=end;layer.onpointercancel=end;layer.onpointerdown=event=>{if(event.target===layer){selected=undefined;selectedCell=undefined;draw()}}
 layer.oncontextmenu=event=>{event.preventDefault();event.stopPropagation();const target=event.target instanceof Element?event.target:undefined,element=target?.closest<HTMLElement>('[data-slide-edit-element]');showMenu(event.clientX,event.clientY,element?.dataset.slideEditElement??(target?.closest('[data-slide-edit-resize],[data-slide-table-divider],[data-slide-table-cell]')?selected:undefined))}
 layer.onkeydown=event=>{if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='z'){const redo=event.shiftKey,item=redo?future.at(-1):past.at(-1);if(item){event.preventDefault();event.stopPropagation();void commit(redo?item.redo:item.undo,undefined,redo?'redo':'undo')}return}if((event.ctrlKey||event.metaKey)&&!event.shiftKey&&['c','v','d'].includes(event.key.toLowerCase())){const key=event.key.toLowerCase();if(key==='c'&&current())copy();else if(key==='v'&&clipboard)insertCopy(clipboard);else if(key==='d'&&current())insertCopy(current());else return;event.preventDefault();event.stopPropagation();return}if(event.key==='Escape'){const pointer=tableDrag?.pointer??drag?.pointer;if(pointer!==undefined){tableDrag=undefined;drag=undefined;if(layer.hasPointerCapture(pointer))layer.releasePointerCapture(pointer);draw()}else if(selectedCell){selectedCell=undefined;draw(true);restoreEditorFocus()}else if(selected){selected=undefined;draw()}event.preventDefault();event.stopPropagation()}}
 const observer=new ResizeObserver(()=>draw());observer.observe(host)
 return {
  update(next:SlidePage|undefined,editable:boolean){if(next?.id!==page?.id){generation++;drag=undefined;tableDrag=undefined;selected=undefined;selectedCell=undefined;past=[];future=[];closeDialog();closeMenu?.();chartDialog?.dispose();cropSession?.dispose()}page=next;allowed=editable;if(!editable){drag=undefined;tableDrag=undefined;closeMenu?.();cropSession?.dispose()}chartDialog?.setEditable(editable);const submit=dialog?.querySelector<HTMLButtonElement>('button[type=submit]');if(submit)submit.disabled=!editable;draw()},
  dispose(){generation++;disposed=true;closeDialog();closeMenu?.();chartDialog?.dispose();cropSession?.dispose();disposeTools?.();observer.disconnect();delete host.dataset.slideEditorActive;layer.remove();toolbar.remove()},
 }
}
