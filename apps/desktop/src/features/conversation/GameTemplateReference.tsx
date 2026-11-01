import {useEffect,useRef,useState,type KeyboardEvent} from 'react'
import {Modal} from '@deepseek-ai/dsh-client-ui-primitives'
import {copyBrowserText} from '../../../../../packages/demo/web-ui'
import {observeReferenceHover} from '../../../../../packages/demo/browser/reference-hover'
import {gameTemplateImages,type GameTemplateReference as Template} from '../../../../../packages/demo/conversation/game-template'
import {text as t} from '../../../../../packages/demo/i18n'
import {Icon} from '../../ui/Icon'
import '../../../../../packages/demo/visual/game-template.css'
import '../../../../../packages/demo/visual/reference-hover.css'

export function GameTemplateReference({template}:{template:Template}){
 const root=useRef<HTMLSpanElement>(null),[open,setOpen]=useState(false),[index,setIndex]=useState(0),[copy,setCopy]=useState<'idle'|'done'|'failed'>('idle'),[failed,setFailed]=useState<Set<string>>(new Set()),images=gameTemplateImages(template)
 useEffect(()=>root.current?observeReferenceHover(root.current):undefined,[])
 function change(step:number){setIndex(value=>(value+step+images.length)%images.length)}
 function onKey(event:KeyboardEvent){if(images.length>1&&(event.key==='ArrowLeft'||event.key==='ArrowRight')){event.preventDefault();event.stopPropagation();change(event.key==='ArrowRight'?1:-1)}}
 function fail(source:string){setFailed(previous=>new Set([...previous,source]))}
 return <span ref={root} className="th-game-reference" data-reference-hover-anchor data-hover-title={template.title} data-hover-summary={template.description} data-hover-image={template.cover}>
  <button type="button" data-reference-open data-game-template={template.id} onClick={()=>{setIndex(0);setCopy('idle');setOpen(true)}}>{template.thumbnail&&!failed.has(template.thumbnail)?<img src={template.thumbnail} alt="" onError={()=>fail(template.thumbnail!)}/>:<Icon name="build" size={14}/>}<span>{template.title}</span></button>
  <Modal open={open} onClose={()=>setOpen(false)} title={t('gameTemplateDetails')} headless backdropBlur={false} className="th-game-template-dialog"><div data-testid="game-template-dialog" onKeyDown={onKey}><div className="th-game-template-grid"><div className="th-game-template-preview">{images[index]&&!failed.has(images[index])?<img src={images[index]} alt={template.title+' · '+t('gameTemplateImage').replace('{current}',String(index+1)).replace('{total}',String(images.length))} onError={()=>fail(images[index])}/>:<span>{t('gameTemplateImageMissing')}</span>}{images.length>1&&<><button type="button" aria-label={t('gameTemplatePrevious')} onClick={()=>change(-1)}>‹</button><button type="button" aria-label={t('gameTemplateNext')} onClick={()=>change(1)}>›</button></>}</div><div className="th-game-template-info"><header><h2>{template.title}</h2><button type="button" aria-label={t('close')} onClick={()=>setOpen(false)}><Icon name="close" size={18}/></button></header>{template.description&&<p>{template.description}</p>}{template.prompt&&<div className="th-game-template-prompt"><strong>{t('gameTemplatePrompt')}</strong><p>{template.prompt}</p><button type="button" data-game-template-copy onClick={()=>void copyBrowserText(template.prompt!).then(ok=>setCopy(ok?'done':'failed')).catch(()=>setCopy('failed'))}>{t(copy==='done'?'gameTemplateCopied':copy==='failed'?'gameTemplateCopyFailed':'gameTemplateCopy')}</button></div>}{template.simulated&&<small className="th-game-template-mock">{t('gameTemplateMock')}</small>}</div></div>{images.length>1&&<div className="th-game-template-thumbs">{images.map((image,i)=><button type="button" key={i} aria-label={t('gameTemplateImage').replace('{current}',String(i+1)).replace('{total}',String(images.length))} aria-pressed={index===i} onClick={()=>setIndex(i)}>{failed.has(image)?i+1:<img src={image} alt="" onError={()=>fail(image)}/>}</button>)}</div>}</div></Modal>
 </span>
}
