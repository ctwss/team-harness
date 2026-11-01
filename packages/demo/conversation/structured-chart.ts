import {init,use,type EChartsCoreOption} from 'echarts/core'
import {BarChart,LineChart,PieChart,ScatterChart} from 'echarts/charts'
import {GridComponent,LegendComponent,TooltipComponent} from 'echarts/components'
import {SVGRenderer} from 'echarts/renderers'
import {LegacyGridContainLabel} from 'echarts/features'
import type {StructuredSlideElement} from './structured-slide'

// The preview iframe deliberately cannot execute scripts. ECharts produces an inert SVG there.
use([BarChart,LineChart,PieChart,ScatterChart,GridComponent,LegendComponent,TooltipComponent,SVGRenderer,LegacyGridContainLabel])

type Rec=Record<string,unknown>
type ResolveColor=(value:unknown,fallback?:string)=>string
const record=(value:unknown):value is Rec=>!!value&&typeof value==='object'&&!Array.isArray(value)
const number=(value:unknown):number|undefined=>typeof value==='number'&&Number.isFinite(value)?value:undefined
const scalar=(value:unknown)=>value===null||typeof value==='string'||typeof value==='number'&&Number.isFinite(value)
const field=(row:Rec,key:string):unknown=>Object.hasOwn(row,key)?row[key]:undefined
const numeric=(value:unknown):number|null=>{if(value===null||value===undefined)return null;const n=Number(value);return Number.isFinite(n)?n:null}
const bounded=(value:unknown,min:number,max:number,fallback:number)=>Math.max(min,Math.min(max,number(value)??fallback))
const labels=(value:unknown):string[]|undefined=>Array.isArray(value)&&value.every(item=>typeof item==='string')?value:undefined

/** The recovered label syntax permits only value, numeric arithmetic and fixed/percentage formats. */
function formatExpression(expression:string,value:unknown):string {
 if(value==null||typeof value==='string'&&!value.trim())return ''
 const original=Number(value);if(!Number.isFinite(original))return String(value)
 let matched=false,valid=true
 const result=expression.replace(/\{([^{}]+)\}/g,(_,part:string)=>{
  matched=true
  const colon=part.lastIndexOf(':'),formula=(colon<0?part:part.slice(0,colon)).trim(),format=colon<0?undefined:part.slice(colon+1).trim()
  if(!/^value(?:\s*[+\-*/]\s*-?(?:\d+(?:\.\d+)?|\.\d+))*$/.test(formula)){valid=false;return ''}
  let sum=0,term=original
  for(const token of formula.slice(5).matchAll(/([+\-*/])\s*(-?(?:\d+(?:\.\d+)?|\.\d+))/g)){
   const operand=Number(token[2]);if(!Number.isFinite(operand)||token[1]==='/'&&operand===0){valid=false;return ''}
   if(token[1]==='*')term*=operand;else if(token[1]==='/')term/=operand;else{sum+=term;term=token[1]==='-'?-operand:operand}
  }
  const result=sum+term;if(!Number.isFinite(result)){valid=false;return ''}
  if(format===undefined)return String(result)
  const parsed=/^(,)?\.([0-6])([f%])$/.exec(format);if(!parsed){valid=false;return ''}
  const places=Number(parsed[2]);if(parsed[3]==='%')return (100*result).toFixed(places)+'%'
  return parsed[1]?new Intl.NumberFormat('en-US',{minimumFractionDigits:places,maximumFractionDigits:places,useGrouping:true}).format(result):result.toFixed(places)
 })
 return matched&&valid&&!/[{}]/.test(result)?result:String(original)
}

function axis(value:unknown,type:'category'|'value',color:ResolveColor,data?:string[]):Rec {
 const config=record(value)?value:{},label=record(config.label)?config.label:undefined
 const result:Rec={type,...(data?{data}:{}),...(config.show===false?{show:false}:{})}
 if(label)result.axisLabel={show:true,...(typeof label.color==='string'?{color:color(label.color,'#555')}:{}),...(number(label.fontSize)?{fontSize:bounded(label.fontSize,4,128,12)}:{})}
 if(typeof config.gridLine==='boolean')result.splitLine={show:config.gridLine}
 if(number(config.min)!==undefined)result.min=config.min
 if(number(config.max)!==undefined)result.max=config.max
 if(typeof config.title==='string')Object.assign(result,{name:config.title,nameLocation:'middle',nameGap:30})
 return result
}

/** Returns an inert local SVG or an explicit failure; never fetches chart data or runs iframe scripts. */
export function structuredChartSvg(element:StructuredSlideElement,color:ResolveColor):{svg:string}|{error:string} {
 const {data,x,y,type}=element
 if(!['bar','line','area','scatter','pie'].includes(String(type))||typeof x!=='string'||!x||!Array.isArray(y)||!y.length||y.length>16||!y.every(item=>typeof item==='string'&&item.length>0&&item.length<=200)||!Array.isArray(data)||data.length>256||!data.every(row=>record(row)&&Object.values(row).every(scalar)))return {error:'图表数据不完整或超出本地预览范围'}
 const rows=data as Rec[],keys=y as string[],chartType=String(type),options=record(element.options)?element.options:{},seriesStyle=record(element.seriesStyle)?element.seriesStyle:{},legend=record(element.legend)?element.legend:undefined,dataLabels=record(element.dataLabels)?element.dataLabels:{},names=labels(element.names),colors=labels(element.colors)
 const palette=['#5470c6','#91cc75','#fac858','#ee6666','#73c0de'],themeColors=['$primary','$success','$accent','$danger','$muted']
 const paint=(index:number)=>color(colors?.[index]??themeColors[index%themeColors.length],palette[index%palette.length])
 const styleFor=(key:string)=>record(seriesStyle[key])?seriesStyle[key] as Rec:{}
 const labelFor=(key:string):Rec=>{
  const style=styleFor(key),items=labels(style.labels),expression=chartType==='scatter'?undefined:style.labelExpression
  const formatter=typeof expression==='string'&&expression.length<=500?(params:{dataIndex:number})=>formatExpression(expression,field(rows[params.dataIndex]??{},key)):items?(params:{dataIndex:number;value:unknown})=>items[params.dataIndex]??String(params.value??''):'{c}'
  return {show:dataLabels.show===true,...(typeof dataLabels.color==='string'?{color:color(dataLabels.color,'#555')}:{}),...(number(dataLabels.fontSize)?{fontSize:bounded(dataLabels.fontSize,4,128,12)}:{}),formatter}
 }
 const category=rows.map(row=>String(field(row,x)??'')),legendPosition=legend?.position,showLegend=!!legend&&legend.show!==false
 const legendConfig:Rec={show:showLegend,...(legendPosition==='top'?{top:0,left:'center'}:legendPosition==='left'?{left:0,top:'middle',orient:'vertical'}:legendPosition==='right'?{right:0,top:'middle',orient:'vertical'}:{bottom:0,left:'center'}),textStyle:{...(typeof legend?.color==='string'?{color:color(legend.color,'#555')}:{}),...(number(legend?.fontSize)?{fontSize:bounded(legend?.fontSize,4,128,12)}:{})}}
 const plot:Rec={animation:false,backgroundColor:'transparent',legend:legendConfig,textStyle:{fontFamily:typeof options.fontFamily==='string'&&/^[\w\s,\-]{1,100}$/.test(options.fontFamily)?options.fontFamily:'Arial, sans-serif'}}
 if(chartType==='pie'){
  const inner=number(options.innerRadius),key=keys[0]
  const label=labelFor(key);if(label.formatter==='{c}')label.formatter='{d}%'
  plot.series=[{type:'pie',radius:inner===undefined?'65%':[`${Math.round(65*bounded(inner,0,1,0))}%`,'65%'],center:['50%','50%'],data:rows.map((row,index)=>({name:String(field(row,x)??''),value:numeric(field(row,key))??0,itemStyle:{color:paint(index)}})),avoidLabelOverlap:true,labelLayout:{hideOverlap:true},label:{...label,position:'inside'},labelLine:{show:false}}]
 }else{
  const horizontal=chartType==='bar'&&options.direction==='horizontal',secondary=keys.some(key=>styleFor(key).axis==='secondary')&&!horizontal
  const categoryAxis=axis(element.xAxis,'category',color,category),primaryAxis=axis(element.yAxis,'value',color),secondaryAxis=axis(element.secondaryAxis,'value',color)
  if(secondary&&!('splitLine' in secondaryAxis))secondaryAxis.splitLine={show:false}
  if(typeof options.gridlineColor==='string')primaryAxis.splitLine={...(record(primaryAxis.splitLine)?primaryAxis.splitLine:{}),lineStyle:{color:color(options.gridlineColor,'#ddd')}}
  const titled=typeof (horizontal?primaryAxis:categoryAxis).name==='string'
  plot.grid={left:showLegend&&legendPosition==='left'?'18%':'3%',right:showLegend&&legendPosition==='right'?'18%':'4%',bottom:titled?(showLegend&&(!legendPosition||legendPosition==='bottom')?'22%':'10%'):showLegend&&(!legendPosition||legendPosition==='bottom')?'18%':'3%',top:showLegend&&legendPosition==='top'?'18%':'10%',containLabel:true}
  if(chartType==='scatter'){
   plot.xAxis=axis(element.xAxis,'value',color);plot.yAxis=primaryAxis
   plot.series=keys.map((key,index)=>({type:'scatter',name:names?.[index]??key,data:rows.map(row=>[numeric(field(row,x))??0,numeric(field(row,key))??0]),itemStyle:{color:paint(index),opacity:.8},symbolSize:bounded(options.markerSize,1,100,10),label:{...labelFor(key),position:'bottom',distance:4}}))
  }else{
   plot.xAxis=horizontal?primaryAxis:categoryAxis;plot.yAxis=horizontal?categoryAxis:secondary?[primaryAxis,secondaryAxis]:primaryAxis
   const stacked=options.stacked===true||options.stacked==='100%',bars=keys.filter(key=>(styleFor(key).type??chartType)==='bar').length,gap=bounded(options.gapWidth,0,10000,stacked?50:150),slots=stacked?1:Math.max(1,bars)
   plot.series=keys.map((key,index)=>{
    const style=styleFor(key),kind=['bar','line','area'].includes(String(style.type))?String(style.type):chartType,line=kind==='line'||kind==='area',seriesColor=paint(index),values=rows.map(row=>numeric(field(row,key))),label=labelFor(key)
    if(label.show===true){if(line&&bars>0)label.position='bottom';else if(!line)label.position=stacked?'inside':horizontal?'right':'top'}
    const result:Rec={type:line?'line':'bar',name:names?.[index]??key,data:!line&&keys.length===1&&colors&&colors.length>1?values.map((value,i)=>({value,itemStyle:{color:paint(i%colors.length)}})):values,itemStyle:{color:seriesColor},label,...(stacked?{stack:'total'}:{}),...(secondary?{yAxisIndex:style.axis==='secondary'?1:0}:{})}
    if(line){result.smooth=style.smooth===true;result.lineStyle={color:seriesColor,...(number(options.lineWidth)!==undefined?{width:bounded(options.lineWidth,0,100,2)}:{}),...(options.lineDash==='dash'?{type:'dashed'}:options.lineDash==='dot'?{type:'dotted'}:{})};if(kind==='area')result.areaStyle={color:seriesColor,opacity:bounded(options.fillOpacity,0,1,.7)};result.showSymbol=options.marker===true||kind!=='area'||label.show===true;result.symbolSize=bounded(options.markerSize,1,100,options.marker===true?5:kind==='area'&&label.show===true?1:8)}
    else{result.barCategoryGap=`${gap/(100*slots+gap)*100}%`;if(!stacked)result.barGap='0%'}
    return result
   })
  }
 }
 const width=bounded(element.bounds[2],1,10000,1),height=bounded(element.bounds[3],1,10000,1)
 let chart:ReturnType<typeof init>|undefined
 try{chart=init(null,undefined,{renderer:'svg',ssr:true,width,height});chart.setOption(plot as EChartsCoreOption);return {svg:chart.renderToSVGString()}}
 catch{return {error:'图表渲染失败'}}
 finally{chart?.dispose()}
}
