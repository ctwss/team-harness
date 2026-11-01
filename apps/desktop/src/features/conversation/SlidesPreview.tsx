import {useState} from 'react'
import type {SlidesOutput} from '../../../../../packages/demo/conversation/slides'
import {text as t} from '../../../../../packages/demo/i18n'
import {SlideSurface} from './SlideSurface'
import {SlidesPresentation} from './SlidesPresentation'
import {SlideEditor} from './SlideEditor'
import type {SlideEditCommand} from '../../../../../packages/demo/conversation/slide-edit'

export function SlidesPreview({output,scope,onAction}:{output:SlidesOutput;scope:string;onAction?:(command:SlideEditCommand)=>Promise<boolean|undefined>}){
 const [selected,setSelected]=useState<string>(),[presenting,setPresenting]=useState(false),current=selected??output.currentId??output.pages[0]?.id,index=Math.max(0,output.pages.findIndex(page=>page.id===current)),page=output.pages[index]
 return <div className="th-slides-preview" data-testid="slides-preview"><small>{t('slidesMock')}</small><h3>{output.title||t('slidesEditing')}</h3>{page?<>{page.structured&&output.mode==='edit'?<SlideEditor key={scope+':'+page.id} page={page} onAction={onAction}/>:<SlideSurface key={scope+':'+page.id} page={page} mode="page"/>}<div className="th-slides-navigation"><button type="button" data-slide-nav="previous" disabled={index===0} onClick={()=>setSelected(output.pages[index-1].id)}>{t('slidesPrevious')}</button><span>{t('slidesPosition').replace('{current}',String(index+1)).replace('{total}',String(output.pages.length))}</span><button type="button" data-slide-nav="next" disabled={index===output.pages.length-1} onClick={()=>setSelected(output.pages[index+1].id)}>{t('slidesNext')}</button><button type="button" data-slides-present onClick={()=>setPresenting(true)}>{t('slidesPresentation')}</button></div>{presenting&&<SlidesPresentation key={scope} output={output} scope={scope} onClose={()=>setPresenting(false)}/>}</>:<p>{t('slidesEmpty')}</p>}</div>
}
