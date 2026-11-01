import {Modal} from '@deepseek-ai/dsh-client-ui-primitives'
import {text as t} from '../../../../../packages/demo/i18n'
import {Icon} from '../../ui/Icon'
import '../../../../../packages/demo/visual/fork-website.css'

export function ForkWebsiteDialog({open,onClose,onSettings}:{open:boolean;onClose:()=>void;onSettings:()=>void}){
 return <Modal open={open} title={t('branchWebsiteTitle')} onClose={onClose} headless backdropBlur={false} className="th-fork-website"><Icon name="browser" size={48}/><h2>{t('branchWebsiteTitle')}</h2><p>{t('branchWebsiteHint')}</p><footer><button type="button" onClick={onClose}>{t('cancel')}</button><button type="button" data-fork-website-settings onClick={onSettings}>{t('branchWebsiteOpenSettings')}</button></footer></Modal>
}
