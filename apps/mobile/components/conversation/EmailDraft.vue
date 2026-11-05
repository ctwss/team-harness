<template>
  <section ref="root" tabindex="-1" class="th-email-draft" data-testid="email-draft" :data-draft-id="draft.id" :data-draft-status="draft.status">
    <header><Icon name="cable" :size="16"/><strong>{{t('emailDraft')}}</strong><small>{{event.accountName??(event.provider==='gmail'?'Gmail':'Outlook')}}</small></header>
    <p v-if="draft.status==='failed'" role="status">{{draft.error||t('emailFailed')}}</p>
    <template v-else>
      <div class="th-email-fields">
        <div v-for="field in visibleRecipientFields" :key="field" class="th-email-field">
          <span>{{t(fieldLabel[field])}}</span>
          <div class="th-email-recipient" :data-email-recipient="field">
            <span v-for="(recipient,index) in recipientChips(field)" :key="recipient.address+'-'+index" class="th-email-chip" :data-email-chip="recipient.address" :data-email-address-invalid="recipient.valid?undefined:'true'" :title="recipient.valid?undefined:t('emailRecipientInvalidChip')">
              <span class="th-email-chip-address">{{recipient.address}}</span>
              <component :is="'button'" v-if="editable" type="button" class="th-email-chip-remove" :data-email-remove="recipient.address" :aria-label="t('emailRecipientRemove').replace('{address}',recipient.address)" @click="removeRecipient(field,index)">×</component>
            </span>
            <component :is="'input'" v-if="editable" class="th-email-input" type="email" inputmode="email" autocomplete="off" :data-email-field="field" :value="queries[field]" :maxlength="2000" :placeholder="t('emailRecipientPlaceholder')" :aria-label="t(fieldLabel[field])" aria-autocomplete="list" :aria-expanded="openField===field&&suggestions[field].length>0" :aria-activedescendant="openField===field&&activeIndex[field]>=0?'email-suggest-'+field+'-'+activeIndex[field]:undefined" :aria-describedby="hints[field]?'email-hint-'+field:undefined" @focus="openField=field" @blur="blurField(field)" @input="onRecipientInput(field,$event)" @keydown="onRecipientKey(field,$event)"/>
            <ul v-if="editable&&openField===field&&suggestions[field].length" class="th-email-suggestions" role="listbox" :aria-label="t('emailRecipientSuggestions')">
              <li v-for="(address,index) in suggestions[field]" :id="'email-suggest-'+field+'-'+index" :key="address" class="th-email-suggestion" role="option" :aria-selected="activeIndex[field]===index" @mousedown.prevent @click="commitRecipient(field,address)">{{address}}</li>
            </ul>
            <span v-if="hints[field]" :id="'email-hint-'+field" class="th-email-hint" role="alert">{{t(hints[field])}}</span>
          </div>
          <component :is="'button'" v-if="field==='to'&&editable" type="button" class="th-email-cc" :aria-expanded="showCc" @click="showCc=!showCc">{{t('emailToggleCc')}}</component>
        </div>
        <label class="th-email-field"><span>{{t('emailSubject')}}</span><component :is="'input'" class="th-email-input" :value="draft.subject" data-email-field="subject" :maxlength="500" :disabled="!editable||busy" @input="editText('subject',$event)"/></label>
        <label class="th-email-body"><span>{{t('emailBody')}}</span><component :is="'textarea'" class="th-email-input" :value="draft.body" data-email-field="body" :maxlength="32000" :disabled="!editable||busy" @input="editText('body',$event)"/></label>
        <div v-if="editable||draft.attachments.length" class="th-email-attachments">
          <strong>{{t('emailAttachments')}}</strong>
          <div v-for="file in draft.attachments" :key="file.id" class="th-email-attachment" :data-email-attachment="file.name" :data-upload-status="file.upload?.status??'ready'" :data-upload-progress="file.upload?.status==='uploading'?String(file.upload?.progress??0):undefined">
            <span class="th-email-attachment-name">{{file.name}} · {{fileSize(file.size)}}</span>
            <span v-if="file.upload?.status==='uploading'" class="th-email-upload"><span class="th-email-upload-bar" aria-hidden="true"><span :style="{width:(file.upload?.progress??0)+'%'}"></span></span><small>{{attachmentUploadLabel(file)}}</small></span>
            <span v-else-if="file.upload?.status==='error'" class="th-email-upload-error" role="status">{{attachmentUploadLabel(file)}}</span>
            <small v-else class="th-email-upload-ready">{{t('emailAttachmentReady')}}</small>
            <component :is="'button'" v-if="editable&&file.upload?.status==='error'" type="button" class="th-email-retry" :data-email-retry="file.name" @click="retryFile(file.id)">{{t('emailAttachmentRetry')}}</component>
            <component :is="'button'" v-if="editable" type="button" class="th-email-remove-file" :data-email-remove-file="file.name" :aria-label="t('dismiss')+' '+file.name" @click="removeFile(file.id)">×</component>
          </div>
          <label v-if="editable" class="th-email-add">{{t('emailAddAttachment')}}<component :is="'input'" type="file" :accept="CHAT_FILE_ACCEPT" multiple :disabled="busy" @change="addFiles"/></label>
          <small v-if="draft.attachments.length" class="th-email-upload-mock">{{t('emailUploadMock')}}</small>
        </div>
      </div>
      <template v-if="draft.status==='editing'">
        <template v-if="editable">
          <div class="th-email-actions">
            <component :is="'button'" type="button" class="th-email-button" data-email-choice="cancel" :disabled="busy" @click="decide('cancel')">{{t('emailCancel')}}</component>
            <component :is="'button'" type="button" class="th-email-button" data-email-choice="draft" :disabled="busy" @click="decide('draft')">{{t('emailSaveDraft')}}</component>
            <component :is="'button'" type="button" class="th-email-button" data-email-choice="send" :disabled="busy||!sendable" :title="sendable?undefined:t('emailSendBlocked')" :aria-describedby="sendable?undefined:'email-send-hint-'+draft.id" @click="decide('send')">{{t('emailSend')}}</component>
          </div>
          <p v-if="pendingCount>0" :id="'email-send-hint-'+draft.id" class="th-email-send-hint" role="status">{{t('emailAttachmentsPending').replace('{count}',String(pendingCount))}} {{t('emailSendBlocked')}}</p>
        </template>
        <p v-else>{{t('emailInactive')}}</p>
      </template>
      <p v-else role="status">{{t(states[draft.status])}}</p>
    </template>
    <p v-if="error" role="alert">{{error}}</p>
    <small class="th-email-mock">{{t('emailMock')}}</small>
  </section>
</template>
<script setup lang="ts">
import {computed,onUnmounted,reactive,ref,watchEffect} from 'vue'
import {readChatFilesPartial} from '../../../../packages/demo/browser/files'
import {CHAT_FILE_ACCEPT,attachmentUploadLabel,fileSize} from '../../../../packages/demo/attachments'
import {EMAIL_UPLOAD_INTERVAL,advanceEmailUploads,emailAttachmentCounts,emailDraftSendable,retryEmailUpload,type EmailDraft,type EmailDraftEvent,type EmailDraftHandler} from '../../../../packages/demo/conversation/email-drafts'
import {addEmailRecipients,emailRecipientSuggestions,parseEmailRecipients,removeEmailRecipient,type EmailRecipientError} from '../../../../packages/demo/conversation/email-recipients'
import {text as t,type Word} from '../../../../packages/demo/i18n'
import Icon from '../Icon.uvue'
type Field='to'|'cc'|'bcc'
const props=defineProps<{event:EmailDraftEvent;draft:EmailDraft;onAction?:EmailDraftHandler}>()
const showCc=ref(!!(props.draft.cc||props.draft.bcc)),busy=ref(false),error=ref(''),root=ref<HTMLElement>()
const editable=computed(()=>!!props.onAction&&props.draft.status==='editing')
const states:Record<Exclude<EmailDraft['status'],'editing'>,Word>={cancelled:'emailCancelled',saved:'emailSaved',sent:'emailSent',failed:'emailFailed'}
const fieldLabel:Record<Field,Word>={to:'emailTo',cc:'emailCc',bcc:'emailBcc'}
const queries=reactive<Record<Field,string>>({to:'',cc:'',bcc:''})
const hints=reactive<Record<Field,EmailRecipientError|''>>({to:'',cc:'',bcc:''})
const activeIndex=reactive<Record<Field,number>>({to:-1,cc:-1,bcc:-1})
const openField=ref<Field|null>(null)
const visibleRecipientFields=computed<Field[]>(()=>['to',...(showCc.value||props.draft.cc||props.draft.bcc?['cc','bcc'] as Field[]:[] as Field[])])
const suggestions=computed<Record<Field,string[]>>(()=>({to:emailRecipientSuggestions(props.draft.to,queries.to),cc:emailRecipientSuggestions(props.draft.cc,queries.cc),bcc:emailRecipientSuggestions(props.draft.bcc,queries.bcc)}))
const pendingCount=computed(()=>emailAttachmentCounts(props.draft.attachments).pending)
const sendable=computed(()=>emailDraftSendable(props.draft))
const uploadSignature=computed(()=>props.draft.attachments.map(file=>file.id+':'+(file.upload?.status??'ready')+':'+(file.upload?.status==='uploading'?String(file.upload.progress??0):'')).join('|'))
let uploadTimer:ReturnType<typeof setTimeout>|undefined
watchEffect(()=>{
 if(uploadTimer){clearTimeout(uploadTimer);uploadTimer=undefined}
 if(!editable.value||!props.onAction)return
 const next=advanceEmailUploads(props.draft.attachments)
 if(!next)return
 const signature=uploadSignature.value
 uploadTimer=setTimeout(()=>{
  uploadTimer=undefined
  if(uploadSignature.value!==signature||!props.onAction)return
  void props.onAction(props.event.id,props.draft.id,{kind:'edit',patch:{attachments:next}})
 },EMAIL_UPLOAD_INTERVAL)
})
onUnmounted(()=>{if(uploadTimer){clearTimeout(uploadTimer);uploadTimer=undefined}})
function recipientChips(field:Field){return parseEmailRecipients(props.draft[field])}
function editRecipients(field:Field,value:string){if(editable.value&&props.onAction)void props.onAction(props.event.id,props.draft.id,{kind:'edit',patch:{[field]:value}})}
function removeRecipient(field:Field,index:number){hints[field]='';openField.value=null;editRecipients(field,removeEmailRecipient(props.draft[field],index))}
function commitRecipient(field:Field,raw:string){
 const result=addEmailRecipients(props.draft[field],raw)
 if(result.error){hints[field]=result.error;openField.value=null;activeIndex[field]=-1;return}
 if(!result.added.length)return
 editRecipients(field,result.value)
 queries[field]='';hints[field]='';openField.value=null;activeIndex[field]=-1
}
function onRecipientInput(field:Field,event:Event){queries[field]=(event.target as HTMLInputElement).value;hints[field]='';openField.value=field;activeIndex[field]=-1}
function blurField(field:Field){setTimeout(()=>{if(openField.value===field)openField.value=null},120)}
function onRecipientKey(field:Field,event:KeyboardEvent){
 const list=suggestions.value[field]
 if(event.key===','||event.key===';'){event.preventDefault();commitRecipient(field,queries[field]);return}
 if(event.key==='Enter'){event.preventDefault();commitRecipient(field,openField.value===field&&activeIndex[field]>=0?list[activeIndex[field]]:queries[field]);return}
 if(event.key==='ArrowDown'){event.preventDefault();if(list.length){openField.value=field;activeIndex[field]=activeIndex[field]<0?0:(activeIndex[field]+1)%list.length}return}
 if(event.key==='ArrowUp'){event.preventDefault();if(list.length){openField.value=field;activeIndex[field]=activeIndex[field]<0?list.length-1:(activeIndex[field]+list.length-1)%list.length}return}
 if(event.key==='Escape'){if(openField.value===field)openField.value=null;return}
 if(event.key==='Backspace'&&!queries[field]){const chips=recipientChips(field);if(chips.length){event.preventDefault();editRecipients(field,removeEmailRecipient(props.draft[field],chips.length-1))}}
}
function editText(field:'subject'|'body',event:Event){if(editable.value&&props.onAction)void props.onAction(props.event.id,props.draft.id,{kind:'edit',patch:{[field]:(event.target as HTMLInputElement).value}})}
function removeFile(id:string){if(editable.value&&props.onAction)void props.onAction(props.event.id,props.draft.id,{kind:'edit',patch:{attachments:props.draft.attachments.filter(file=>file.id!==id)}})}
function retryFile(id:string){if(editable.value&&props.onAction)void props.onAction(props.event.id,props.draft.id,{kind:'edit',patch:{attachments:props.draft.attachments.map(file=>file.id===id?retryEmailUpload(file):file)}})}
async function decide(decision:'cancel'|'draft'|'send'){if(!props.onAction||busy.value)return;busy.value=true;try{if(await props.onAction(props.event.id,props.draft.id,{kind:'decide',decision}))requestAnimationFrame(()=>root.value?.focus({preventScroll:true}))}finally{busy.value=false}}
async function addFiles(event:Event){
 if(!editable.value||!props.onAction||busy.value)return
 const input=event.target as HTMLInputElement,files=Array.from(input.files??[])
 input.value='';busy.value=true
 try{
  const result=await readChatFilesPartial(files,props.draft.attachments)
  error.value=result.errors.map(issue=>issue.name+'：'+issue.message).join('；')
  const known=new Set(props.draft.attachments.map(item=>item.id))
  const next=result.files.map(item=>known.has(item.id)?item:{...item,upload:{status:'uploading' as const,progress:0}})
  await props.onAction(props.event.id,props.draft.id,{kind:'edit',patch:{attachments:next}})
 }finally{busy.value=false}
}
</script>
