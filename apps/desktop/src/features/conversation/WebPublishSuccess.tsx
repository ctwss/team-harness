import {text as t} from '../../../../../packages/demo/i18n'
import type {ProjectVisibility} from '../../../../../packages/demo/conversation/web-publish'
import {Icon} from '../../ui/Icon'

export function WebPublishSuccess({visibility,update,onManage,onClose}:{visibility:ProjectVisibility;update:boolean;onManage:()=>void;onClose:()=>void}){
 return <section className="th-web-publish-success" data-web-publish-success><span><Icon name="browser" size={40}/></span><p>{t(update?'webPublishSuccessUpdate':'webPublishSuccessNew')}</p><p>{t(visibility==='private'?'webPublishSuccessPrivate':'webPublishSuccessPublic')}</p><small>{t('webProjectMock')}</small><footer><button type="button" onClick={onManage}>{t('webPublishManageAccess')}</button><button type="button" data-web-publish-success-close onClick={onClose}>{t('webPublishDone')}</button></footer></section>
}
