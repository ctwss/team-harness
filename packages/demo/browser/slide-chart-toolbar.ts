import type {StructuredSlideElement} from '../conversation/structured-slide'
import {text} from '../i18n'
import {openSlideContextMenu} from './slide-context-menu'
import {canEditSlideChart} from '../conversation/slide-chart-data'

const record=(value:unknown):value is Record<string,unknown>=>!!value&&typeof value==='object'&&!Array.isArray(value)

/** Chart toolbar for data and the recorded axis, label, grid and legend flags. */
export function appendSlideChartToolbar(toolbar:HTMLElement,element:StructuredSlideElement,edit:()=>void,change:(next:StructuredSlideElement)=>void){
 if(element.elementType!=='chart')return ()=>{}
 const doc=toolbar.ownerDocument,button=doc.createElement('button'),menuButton=doc.createElement('button')
 button.type='button';button.textContent=text('slidesChartEditData');button.dataset.slideChartControl='edit';button.disabled=!canEditSlideChart(element);button.dataset.unavailable=String(button.disabled);button.onclick=edit;toolbar.append(button)
 menuButton.type='button';menuButton.textContent=text('slidesChartElements');menuButton.dataset.slideChartControl='elements';menuButton.setAttribute('aria-expanded','false');toolbar.append(menuButton)
 let close:((restore?:boolean)=>void)|undefined
 const parts=(key:string)=>record(element[key])?element[key] as Record<string,unknown>:{}
 menuButton.onclick=()=>{
  if(close){close(true);return}
  const axes=parts('xAxis').show!==false||parts('yAxis').show!==false,grid=parts('xAxis').gridLine===true||parts('yAxis').gridLine===true,labels=parts('dataLabels').show===true,legend=record(element.legend)&&element.legend.show!==false
  const toggle=(key:string,value:boolean)=>change({...element,[key]:{...parts(key),show:value}})
  const toggles=[...(element.type==='pie'?[]:[{id:'axes',label:text('slidesChartAxes'),checked:axes,run:()=>change({...element,xAxis:{...parts('xAxis'),show:!axes},yAxis:{...parts('yAxis'),show:!axes}})}]),{id:'labels',label:text('slidesChartLabels'),checked:labels,run:()=>toggle('dataLabels',!labels)},...(element.type==='pie'?[]:[{id:'grid',label:text('slidesChartGrid'),checked:grid,run:()=>change({...element,xAxis:{...parts('xAxis'),gridLine:!grid},yAxis:{...parts('yAxis'),gridLine:!grid}})}]),{id:'legend',label:text('slidesChartLegend'),checked:legend,run:()=>toggle('legend',!legend)}]
  const rect=menuButton.getBoundingClientRect();menuButton.setAttribute('aria-expanded','true')
  close=openSlideContextMenu(doc,rect.left,rect.bottom+8,toggles,()=>menuButton.isConnected&&menuButton.focus({preventScroll:true}),()=>{close=undefined;menuButton.setAttribute('aria-expanded','false')})
 }
 return ()=>close?.()
}
