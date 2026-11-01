import type {CreditNotice as Notice} from '../../../../../packages/demo/conversation/credit-notice'
import {text as t} from '../../../../../packages/demo/i18n'
import {Icon} from '../../ui/Icon'
import '../../../../../packages/demo/visual/credit-notice.css'

/** Only explicit mock records can show a billing notice. */
export function CreditNotice({notice}:{notice?:Notice}){
 return notice?<div className="th-credit-notice" data-credit-notice={notice}><Icon name="sparkles" size={16}/><span>{t(notice==='campaign'?'creditCampaignMock':'creditWaivedMock')}</span></div>:null
}
