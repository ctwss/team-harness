import {useState} from 'react'
import {sameAttachment,type ChatAttachment} from '../../../../../packages/demo/attachments'
import {lineRange,type DocumentRange} from '../../../../../packages/demo/artifacts/content'
import type {Snapshot} from '../../../../../packages/demo/model'
import type {AttachmentSelection} from '../../../../../packages/demo/conversation/attachment-reader'
import {editFileAnnotation,fileAnnotationMarks,fileAnnotationTarget} from '../../../../../packages/demo/conversation/file-annotation'
import {fileReference,resolveReferences,type ContextReference} from '../../../../../packages/demo/conversation/context'
import {newFileAnnotationId} from '../../../../../packages/demo/browser/file-annotation'
import type {UIProps} from '../../framework/ui-face'

export function useFileAnnotation({props,data,routeId,scope,selection,active,file,references,allowHtml}:{props:UIProps;data:Snapshot;routeId:string;scope:string;selection?:AttachmentSelection;active:boolean;file?:ChatAttachment;references:ContextReference[];allowHtml:boolean}){
 const target=active?fileAnnotationTarget(data,routeId,selection,file,allowHtml):undefined,key=target?JSON.stringify([target.taskId,target.attempt,target.fileId,target.origin]):''
 const [activeKey,setActiveKey]=useState(''),[editor,setEditor]=useState<{key:string;file:ChatAttachment;range:DocumentRange;trigger:HTMLElement;id?:string;expected?:string}>()
 const annotating=!!key&&activeKey===key,marks=annotating?fileAnnotationMarks(data,routeId,target,file,references,allowHtml):[],openEditor=annotating&&editor?.key===key?editor:undefined
 function toggle(){setActiveKey(annotating?'':key);setEditor(undefined)}
 function start(line:number,trigger:HTMLElement){const range=file?.excerpt&&lineRange(file.excerpt,line);if(file&&range&&key)setEditor({key,file:{...file},range,trigger})}
 function openMark(id:string,trigger:HTMLElement){const item=marks.find(mark=>mark.id===id);if(file&&item)setEditor({key,file:{...file},range:item.range,trigger,id,expected:item.request??''})}
 function select(range:DocumentRange,request:string){
  if(!target||!file)return
  try{props.actions.reference(fileReference(data,routeId,target,range,newFileAnnotationId(),request),scope);props.actions.context(false);requestAnimationFrame(()=>document.querySelector<HTMLElement>('[data-primary-editor=true]')?.focus())}
  catch(error){props.notify(error instanceof Error?error.message:props.t('fileAnnotateUnavailable'))}
 }
 function update(value:string|null){
  if(!openEditor||!target)return
  try{
   if(!file||!sameAttachment(file,openEditor.file))throw new Error(props.t('fileAnnotateUnavailable'))
   if(openEditor.id){
    const item=references.find(reference=>reference.id===openEditor.id)
    if(!item||item.kind!=='file')throw new Error(props.t('fileAnnotateUnavailable'))
    resolveReferences(data,routeId,[item]);props.actions.references(editFileAnnotation(references,openEditor.id,openEditor.expected??'',value),scope)
   }else if(value!==null)props.actions.reference(fileReference(data,routeId,target,openEditor.range,newFileAnnotationId(),value),scope)
   setEditor(undefined)
  }catch(error){props.notify(error instanceof Error?error.message:props.t('fileAnnotateUnavailable'))}
 }
 return {target,annotating,marks,openEditor,toggle,start,openMark,select,update,cancel:()=>setEditor(undefined)}
}
