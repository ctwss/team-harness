import {text as t,type Word} from '../i18n'

/** Recorded display settings only; this does not request video generation. */
export interface VideoSettings {generation:'auto'|'classic';mode:'fast'|'medium'|'quality';aspectRatio:'landscape'|'portrait';duration:number;music:boolean;explicit?:{duration?:boolean;aspectRatio?:boolean;music?:boolean};simulated:true}
export interface VideoSettingBadge {kind:'duration'|'aspectRatio'|'mode'|'music';label:string;icon?:'mobile'|'browser'}
const modes={fast:'videoModeFast',medium:'videoModeMedium',quality:'videoModeQuality'} satisfies Record<VideoSettings['mode'],Word>
export function validVideoSettings(value:unknown):value is VideoSettings {
 if(!value||typeof value!=='object'||Array.isArray(value))return false
 const settings=value as Partial<VideoSettings>,allowed=['generation','mode','aspectRatio','duration','music','explicit','simulated']
 if(Object.keys(settings).some(key=>!allowed.includes(key))||!['auto','classic'].includes(String(settings.generation))||!['fast','medium','quality'].includes(String(settings.mode))||!['landscape','portrait'].includes(String(settings.aspectRatio))||!Number.isInteger(settings.duration)||settings.duration!<5||settings.duration!>600||typeof settings.music!=='boolean'||settings.simulated!==true)return false
 const flags=settings.explicit
 return flags===undefined||!!flags&&typeof flags==='object'&&!Array.isArray(flags)&&Object.keys(flags).every(key=>['duration','aspectRatio','music'].includes(key)&&typeof Reflect.get(flags,key)==='boolean')
}
export function videoSettingBadges(settings:VideoSettings):VideoSettingBadge[]{
 const badges:VideoSettingBadge[]=[],visible=(key:'duration'|'aspectRatio'|'music')=>settings.explicit===undefined||settings.explicit[key]===true
 if(visible('duration')){const seconds=settings.duration,minutes=Math.floor(seconds/60),rest=seconds%60,duration=minutes?(rest?`${minutes} 分 ${rest} 秒`:`${minutes} 分`):`${seconds} 秒`;badges.push({kind:'duration',label:t('videoAbout').replace('{duration}',duration)})}
 if(visible('aspectRatio'))badges.push({kind:'aspectRatio',label:settings.aspectRatio==='portrait'?'9:16':'16:9',icon:settings.aspectRatio==='portrait'?'mobile':'browser'})
 if(settings.generation!=='auto')badges.push({kind:'mode',label:t(modes[settings.mode])})
 if(visible('music'))badges.push({kind:'music',label:t(settings.music?'videoWithMusic':'videoWithoutMusic')})
 return badges
}
