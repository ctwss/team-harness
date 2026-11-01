import {useState} from 'react'
import {Icon} from '../../ui/Icon'
import {text as t} from '../../../../../packages/demo/i18n'

export function WebsiteSuggestion({onCreate}:{onCreate:(prompt:string)=>Promise<unknown>}){
 const [busy,setBusy]=useState(false)
 async function create(){if(busy)return;setBusy(true);try{await onCreate(t('websiteSuggestionPrompt'))}finally{setBusy(false)}}
 return <button type="button" className="th-website-suggestion" data-testid="website-suggestion" disabled={busy} onClick={()=>void create()}><Icon name="browser" size={14}/>{t('websiteSuggestionAction')}</button>
}
