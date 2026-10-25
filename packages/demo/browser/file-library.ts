import type {ChatAttachment} from '../attachments'
export interface FileLibraryView {query:string;filter:string;kind:string;expanded:string[]}
const views=new Map<string,FileLibraryView>()
export function fileLibraryView(scope:string):FileLibraryView{return views.get(scope)??{query:'',filter:'all',kind:'all',expanded:[]}}
export function saveFileLibraryView(scope:string,view:FileLibraryView){views.set(scope,view);if(views.size>80)views.delete(views.keys().next().value!)}
export function attachmentKind(file:ChatAttachment){return file.type.startsWith('image/')?'image':file.type==='application/pdf'||/\.pdf$/i.test(file.name)?'pdf':'document'}
