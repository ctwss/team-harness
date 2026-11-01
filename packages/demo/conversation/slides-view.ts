import type {SlideImageState,SlidePage} from './slides'
import type {StructuredSlide} from './structured-slide'

/** Shared state dispatch for the message thumbnail and workspace preview. */
export function slidePageView(page?:SlidePage,placeholder?:string,imageState?:SlideImageState,layout:'thumb'|'page'='page'){
 const source=page?.image,generating=page?.previewState==='generating',failed=!!source&&imageState?.source===source&&imageState.status==='error',loaded=!!source&&imageState?.source===source&&imageState.status==='loaded'
 const image=!!source&&!failed&&page?.previewState!=='unavailable'&&!placeholder
 const structured=page?.structured!==undefined&&page?.previewState!=='unavailable'&&!placeholder
 const html=page?.html!==undefined&&page?.previewState!=='unavailable'&&!placeholder
 const showImage=image&&(layout==='thumb'&&!generating&&!page?.localEdited||!html&&!structured)
 const kind=placeholder?'placeholder':page?.previewState==='unavailable'||failed&&!html&&!structured&&!page?.content&&!page?.description&&!generating?'unavailable':showImage?'image':structured?'structured':html?'html':generating&&!page?.content?'generating':'text'
 return {kind,source,html:structured?undefined:page?.html,generating,imageState:showImage?(loaded?'loaded':'loading'):failed?'error':undefined}
}

/** Load the bounded structured renderer only for a page that actually needs it. */
export async function renderStructuredSlide(value:StructuredSlide):Promise<string>{
 const {structuredSlideHtml}=await import('./structured-slide-render')
 return structuredSlideHtml(value)
}
