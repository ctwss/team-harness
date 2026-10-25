import type {Task} from '../model'
import {text} from '../i18n'

export interface TaskQuestion {
 schema:1;id:string;prompt:string;multiple:boolean
 options:{id:string;label:string;description?:string}[]
 response?:{selected:string[];text:string;at:number}
}
export function waitingForAnswer(task:Task){return !!task.question&&!task.question.response&&['queued','running'].includes(task.status)}
export function questionResponse(question:TaskQuestion,selected:string[],note:string){
 if(!Array.isArray(selected)||typeof note!=='string')throw new Error(text('questionInvalid'))
 const ids=new Set(selected),cleaned=note.trim()
 if(selected.some(id=>typeof id!=='string'||!question.options.some(option=>option.id===id))||ids.size!==selected.length||!question.multiple&&selected.length>1||cleaned.length>1000||!selected.length&&!cleaned)throw new Error(text('questionInvalid'))
 return {selected:question.options.filter(option=>ids.has(option.id)).map(option=>option.id),text:cleaned}
}
export function questionResponseText(question:TaskQuestion){
 const response=question.response
 return response?[...question.options.filter(option=>response.selected.includes(option.id)).map(option=>option.label),response.text].filter(Boolean).join('；'):''
}
export function validateQuestion(value:unknown):asserts value is TaskQuestion {
 if(!value||typeof value!=='object')throw new Error(text('schemaError'))
 const q=value as Partial<TaskQuestion>
 if(q.schema!==1||typeof q.id!=='string'||!q.id||q.id.length>200||typeof q.prompt!=='string'||!q.prompt.trim()||q.prompt.length>1000||typeof q.multiple!=='boolean'||!Array.isArray(q.options)||q.options.length>8)throw new Error(text('schemaError'))
 const ids=new Set<string>()
 for(const option of q.options){if(!option||typeof option.id!=='string'||!option.id||ids.has(option.id)||typeof option.label!=='string'||!option.label.trim()||option.label.length>200||option.description!==undefined&&(typeof option.description!=='string'||option.description.length>400))throw new Error(text('schemaError'));ids.add(option.id)}
 if(q.response){if(typeof q.response.text!=='string'||!Array.isArray(q.response.selected)||!Number.isFinite(q.response.at))throw new Error(text('schemaError'));questionResponse(q as TaskQuestion,q.response.selected,q.response.text)}
 else if(q.response!==undefined)throw new Error(text('schemaError'))
}
