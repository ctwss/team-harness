import {attachmentReaderKind,attachmentReady,type ChatAttachment} from '../attachments'

/** Media and files follow the message's responsive row limits; no file bytes are copied. */
export function messageAttachments(files:readonly ChatAttachment[],mobile:boolean,expanded:boolean,separatePlans=false){
 const inputs=separatePlans?files.filter(file=>!file.userPlan||!attachmentReady(file)):files
 const videos=inputs.filter(file=>attachmentReady(file)&&file.type.startsWith('video/')),images=inputs.filter(file=>attachmentReady(file)&&file.type.startsWith('image/'))
 const media=[...videos,...images],voices=inputs.filter(file=>attachmentReady(file)&&file.voice===true),htmlFiles=inputs.filter(file=>attachmentReady(file)&&attachmentReaderKind(file)==='html'),html=htmlFiles.length===1?htmlFiles[0]:undefined
 const other=inputs.filter(file=>!attachmentReady(file)||file!==html&&!file.voice&&!file.type.startsWith('image/')&&!file.type.startsWith('video/'))
 const fileColumns=mobile?1:2,mediaColumns=Math.min(media.length,mobile?4:6)
 const mediaRows=media.length?(Math.ceil(other.length/fileColumns)>2?1:2):0
 const mediaLimit=mediaColumns*mediaRows,fileLimit=(4-mediaRows)*fileColumns
 return {html,voices,media:expanded?media:media.slice(0,mediaLimit),files:expanded?other:other.slice(0,fileLimit),mediaColumns,hiddenMedia:expanded?0:Math.max(0,media.length-mediaLimit),hiddenFiles:expanded?0:Math.max(0,other.length-fileLimit)}
}
