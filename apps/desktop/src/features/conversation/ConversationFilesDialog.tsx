import {useRef,useState} from 'react'
import type {Snapshot} from '../../../../../packages/demo/model'
import type {ChatAttachment} from '../../../../../packages/demo/attachments'
import {projectFileCopies} from '../../../../../packages/demo/conversation/project-files'
import {recordedFileKey} from '../../../../../packages/demo/conversation/file-record'
import {conversationResources} from '../../../../../packages/demo/conversation/tool-detail'
import type {presentConversation} from '../../../../../packages/demo/conversation/presentation'
import type {UIProps} from '../../framework/ui-face'
import {Modal} from '@deepseek-ai/dsh-client-ui-primitives'
import {Icon} from '../../ui/Icon'
import {ConversationFiles} from './ConversationFiles'
import {useConversationFileActions} from './useConversationFileActions'
import {AttachmentPreview} from './AttachmentPreview'
import {FileTypeIcon} from './FileTypeIcon'
import css from './ConversationFilesDialog.module.css'
import '../../../../../packages/demo/visual/project-files.css'

export function ConversationFilesDialog({open,onClose,data,id,conversation,...props}:UIProps&{open:boolean;onClose:()=>void;data:Snapshot;id:string;conversation:ReturnType<typeof presentConversation>}){
 const resources=conversationResources(data,id)
 const actions=useConversationFileActions(props,data,id,conversation.key,id,onClose)
 const copies=projectFileCopies(data,id),[file,setFile]=useState<ChatAttachment|null>(null),trigger=useRef<HTMLElement|null>(null)
 const close=()=>{setFile(null);onClose()}
 return <Modal open={open} onClose={close} title={props.t('viewTaskFiles')} headless className={css.dialog}>
  <header className={css.header}><h2>{props.t('viewTaskFiles')}</h2><button type="button" aria-label={props.t('close')} onClick={close}><Icon name="close" size={18}/></button></header>
  <div className={css.body} data-testid="task-files-dialog"><ConversationFiles scope={conversation.key} groupByDate uploads={conversation.files} families={resources.families} replies={resources.replies} links={resources.links} onOpenLink={selection=>{close();props.actions.answerLink(selection)}} onLocateLink={actions.onLocateLink} onLinkAction={actions.onLinkAction} onOpenArtifact={actions.onOpenArtifact} onReferenceArtifact={actions.onReferenceArtifact} onUseFile={actions.onUseFile} onFileOrigin={actions.onFileOrigin}/>{!!copies.length&&<section className="th-project-files" data-testid="project-file-list"><h3>{props.t('projectFileList')}</h3><p>{props.t('projectFileListHint')}</p><div className="th-project-files-list">{copies.map(copy=><button key={recordedFileKey(copy)} type="button" onClick={event=>{trigger.current=event.currentTarget;setFile(copy.file)}}><FileTypeIcon file={copy.file}/><span>{copy.file.name}</span></button>)}</div></section>}</div>
  <AttachmentPreview file={file} onClose={()=>{setFile(null);requestAnimationFrame(()=>{if(trigger.current?.isConnected)trigger.current.focus({preventScroll:true})})}}/>
 </Modal>
}
