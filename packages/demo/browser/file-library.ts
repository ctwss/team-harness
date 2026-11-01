import {attachmentReady,fileTypeIcon,type ChatAttachment} from '../attachments'
import type {ArtifactFamily} from '../artifacts/queries'
import type {ReplyFile,ReplyLink} from '../conversation/tool-detail'
import type {RecordedDownload} from './download'
export interface FileLibraryView {query:string;filter:string;kind:string;expanded:string[]}
const views=new Map<string,FileLibraryView>()
export function fileLibraryView(scope:string):FileLibraryView{const view=views.get(scope)??{query:'',filter:'all',kind:'all',expanded:[]};return view.kind==='pdf'?{...view,kind:'document'}:view}
export function saveFileLibraryView(scope:string,view:FileLibraryView){views.set(scope,view);if(views.size>80)views.delete(views.keys().next().value!)}
export const fileLibraryCategories=[{id:'slides',label:'officeSlides'},{id:'document',label:'document'},{id:'spreadsheet',label:'fileCardSpreadsheet'},{id:'image',label:'attachmentImage'},{id:'media',label:'fileTypeMedia'},{id:'code',label:'fileCardCode'},{id:'website',label:'website'},{id:'link',label:'fileTypeLink'},{id:'other',label:'fileTypeOther'}] as const
export type FileLibraryKind=(typeof fileLibraryCategories)[number]['id']
export function attachmentKind(file:ChatAttachment):FileLibraryKind {
 const kind=fileTypeIcon(file).kind
 if(kind==='image'||kind==='slides'||kind==='spreadsheet'||kind==='link'||kind==='code')return kind
 if(kind==='audio'||kind==='video')return 'media'
 if(kind==='pdf'||kind==='document'||kind==='text')return 'document'
 return 'other'
}
export function availableFileCategories(files:ChatAttachment[],families:ArtifactFamily[],links:readonly ReplyLink[]=[]){
 const kinds=new Set<FileLibraryKind>([...files.map(attachmentKind),...families.map(family=>family.artifact.kind??'document'),...(links.length?['link' as const]:[])])
 return fileLibraryCategories.filter(category=>kinds.has(category.id))
}

/** Only complete local text is downloadable; summaries never stand in for originals. */
export function recordedDownloads(families:ArtifactFamily[],uploads:ChatAttachment[],replies:ReplyFile[]):RecordedDownload[]{
 const complete=(file:ChatAttachment)=>attachmentReady(file)&&file.reconstructedText===true&&typeof file.excerpt==='string'&&file.type.startsWith('text/')&&new TextEncoder().encode(file.excerpt).length===file.size
 return [...families.map(({artifact})=>({key:'artifact:'+artifact.id,kind:'artifact' as const,artifact})),...uploads.filter(complete).map(file=>({key:'upload:'+file.id,kind:'upload' as const,file})),...replies.filter(item=>complete(item.file)).map(item=>({key:'reply:'+item.key,kind:'reply' as const,file:item.file,taskTitle:item.taskTitle,attempt:item.attempt}))]
}
export type BrowseFile={key:string;kind:'upload';file:ChatAttachment}|{key:string;kind:'artifact';family:ArtifactFamily}|{key:string;kind:'reply';reply:ReplyFile}|{key:string;kind:'link';reply:ReplyLink}
type DateGroup='today'|'yesterday'|'earlier'|'unknown'
export type BrowseGroup={id:DateGroup|'uploads'|'generated'|'replies';items:BrowseFile[]}
export function browseGroupLabel(id:BrowseGroup['id']){return ({today:'fileBatchToday',yesterday:'fileBatchYesterday',earlier:'fileBatchEarlier',unknown:'fileBatchUnknown',uploads:'uploadedFiles',generated:'generatedFiles',replies:'replyFiles'} as const)[id]}
function dateGroup(at:number|undefined,now:number):DateGroup {
 if(at===undefined||!Number.isFinite(at))return 'unknown'
 const today=new Date(now);today.setHours(0,0,0,0)
 const yesterday=new Date(today);yesterday.setDate(yesterday.getDate()-1)
 return at>=today.getTime()?'today':at>=yesterday.getTime()?'yesterday':'earlier'
}
/** Dialog groups by recorded creation day. Undated attachments keep their source identity. */
export function browseFileGroups(uploads:ChatAttachment[],families:ArtifactFamily[],replies:ReplyFile[],links:ReplyLink[],byDate:boolean,now=Date.now()):BrowseGroup[]{
 const groups:BrowseGroup[]=(byDate?['today','yesterday','earlier','unknown']:['uploads','generated','replies']).map(id=>({id:id as BrowseGroup['id'],items:[]}))
 const entries:BrowseFile[]=[...uploads.map(file=>({key:'upload:'+file.id,kind:'upload' as const,file})),...families.map(family=>({key:'artifact:'+family.artifact.id,kind:'artifact' as const,family})),...replies.map(reply=>({key:'reply:'+reply.key,kind:'reply' as const,reply})),...links.map(reply=>({key:'link:'+reply.key,kind:'link' as const,reply}))]
 for(const item of entries){
  const id=byDate?dateGroup(item.kind==='artifact'?item.family.artifact.created:undefined,now):item.kind==='upload'?'uploads':item.kind==='artifact'?'generated':'replies'
  groups.find(group=>group.id===id)!.items.push(item)
 }
 return groups.filter(group=>group.items.length>0)
}
/** Group recorded timestamps by local calendar day; attachments have no saved time. */
export function downloadFileGroups(items:RecordedDownload[],now=Date.now()){
 const groups=[{id:'today',items:[]},{id:'yesterday',items:[]},{id:'earlier',items:[]},{id:'unknown',items:[]}] as {id:'today'|'yesterday'|'earlier'|'unknown';items:RecordedDownload[]}[]
 for(const item of items){const id=dateGroup(item.kind==='artifact'?item.artifact.created:undefined,now);groups.find(group=>group.id===id)!.items.push(item)}
 return groups.filter(group=>group.items.length>0)
}
