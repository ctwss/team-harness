import type {StructuredSlideElement} from '../conversation/structured-slide'
import {validLocalImageData} from '../local-image'
import {text} from '../i18n'
import {canCropSlideImage} from '../conversation/slide-crop-geometry'

/** Image actions are limited to the current locally recorded element. */
export function appendSlideImageToolbar(toolbar:HTMLElement,element:StructuredSlideElement,crop:()=>void,duplicate:()=>void,replace:(next:StructuredSlideElement)=>void,notify:(message:string)=>void){
 if(element.elementType!=='image')return ()=>{}
 const doc=toolbar.ownerDocument,input=doc.createElement('input'),replaceButton=doc.createElement('button'),cropButton=doc.createElement('button'),duplicateButton=doc.createElement('button');let reader:FileReader|undefined,disposed=false
 input.type='file';input.accept='image/png,image/jpeg,image/webp';input.hidden=true;input.dataset.slideImageInput=''
 replaceButton.type='button';replaceButton.textContent=text('slidesImageReplace');replaceButton.dataset.slideImageControl='replace';replaceButton.onclick=()=>input.click()
 cropButton.type='button';cropButton.textContent=text('slidesImageCrop');cropButton.dataset.slideImageControl='crop';cropButton.disabled=!canCropSlideImage(element);cropButton.dataset.unavailable=String(cropButton.disabled);if(cropButton.disabled)cropButton.title=text('slidesCropUnsupported');cropButton.onclick=crop
 duplicateButton.type='button';duplicateButton.textContent=text('slidesEditDuplicate');duplicateButton.dataset.slideImageControl='duplicate';duplicateButton.onclick=duplicate
 input.onchange=()=>{const file=input.files?.[0];input.value='';if(!file)return;if(!['image/png','image/jpeg','image/webp'].includes(file.type)||Math.ceil(file.size/3)*4+32>200000){notify(text('slidesImageInvalid'));return}reader=new FileReader();reader.onload=()=>{const value=reader?.result;if(!disposed&&validLocalImageData(value))replace({...element,src:value});else if(!disposed)notify(text('slidesImageInvalid'));reader=undefined};reader.onerror=()=>{if(!disposed)notify(text('slidesImageInvalid'));reader=undefined};reader.readAsDataURL(file)}
 toolbar.append(replaceButton,input,cropButton,duplicateButton)
 return ()=>{disposed=true;if(reader?.readyState===FileReader.LOADING)reader.abort();reader=undefined}
}
