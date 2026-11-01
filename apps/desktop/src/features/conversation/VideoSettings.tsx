import {videoSettingBadges,type VideoSettings as Settings} from '../../../../../packages/demo/conversation/video-settings'
import {text as t} from '../../../../../packages/demo/i18n'
import {Icon} from '../../ui/Icon'
import '../../../../../packages/demo/visual/video-settings.css'
export function VideoSettings({settings}:{settings:Settings}){
 const badges=videoSettingBadges(settings)
 return badges.length?<div className="th-video-settings" data-video-settings aria-label={t('videoSettingsLabel')}>{badges.map(badge=><span key={badge.kind} data-video-setting={badge.kind}>{badge.icon&&<Icon name={badge.icon} size={14}/>}<span>{badge.label}</span></span>)}</div>:null
}
