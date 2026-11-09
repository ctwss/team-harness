import {openArchive,type ArchiveNode} from './archive-preview'
import type {OfficeBlock,OfficeComments,OfficePreviewData,OfficeSlide} from './office-state'
const MAX_ITEMS=300,MAX_COLUMNS=50,MAX_TEXT=4000
const elements=(root:Document|Element,name:string)=>Array.from(root.getElementsByTagNameNS('*',name))
const children=(root:Element,name:string)=>Array.from(root.children).filter(child=>child.localName===name)
function xml(source:string):Document {
 if(/<!\s*(?:DOCTYPE|ENTITY)/i.test(source))throw new Error('不支持含外部声明的文档')
 const result=new DOMParser().parseFromString(source,'application/xml')
 if(result.getElementsByTagName('parsererror').length)throw new Error('文档结构无法读取')
 return result
}
function allPaths(tree:ArchiveNode[]):string[]{return tree.flatMap(node=>node.directory?allPaths(node.children):[node.path])}
function paragraph(element:Element):string{return elements(element,'t').map(item=>item.textContent??'').join('')}
const attr=(element:Element,name:string)=>element.getAttributeNS('http://schemas.openxmlformats.org/wordprocessingml/2006/main',name)??element.getAttributeNS('http://purl.oclc.org/ooxml/wordprocessingml/main',name)??element.getAttribute('w:'+name)??element.getAttribute(name)??''
function column(address:string):number|undefined {
 const letters=address.match(/^([A-Za-z]{1,3})[1-9][0-9]*$/)?.[1]
 if(!letters)return undefined
 let value=0;for(const letter of letters.toUpperCase())value=value*26+letter.charCodeAt(0)-64
 return value>=1&&value<=MAX_COLUMNS?value-1:undefined
}

/** A bounded content-only view of a local OOXML file; no formulas or embedded content run. */
export async function readLocalOffice(file:File,signal?:AbortSignal):Promise<OfficePreviewData> {
 const archive=await openArchive(file),paths=allPaths(archive.tree),names=new Set(paths)
 const read=async(path:string)=>{if(!names.has(path))return undefined;const content=await archive.read(path,signal);if(content.kind!=='text')throw new Error('文档内容无法读取');return content.text}
 let limited=archive.truncated||archive.skipped>0
 const clip=(value:string)=>{if(value.length>MAX_TEXT)limited=true;return value.slice(0,MAX_TEXT)}
 if(/\.docx$/i.test(file.name)){
  const source=await read('word/document.xml');if(!source)throw new Error('未找到文档正文')
  const body=elements(xml(source),'body')[0];if(!body)throw new Error('未找到文档正文')
  const blocks:OfficeBlock[]=[]
  for(const child of Array.from(body.children)){
   if(blocks.length>=MAX_ITEMS){limited=true;break}
   if(child.localName==='p')blocks.push({kind:'paragraph',text:clip(paragraph(child))})
   else if(child.localName==='tbl'){
    const rows=children(child,'tr').slice(0,MAX_ITEMS).map(row=>children(row,'tc').slice(0,MAX_COLUMNS).map(cell=>clip(elements(cell,'p').map(paragraph).join('\n'))))
    if(children(child,'tr').length>MAX_ITEMS||children(child,'tr').some(row=>children(row,'tc').length>MAX_COLUMNS))limited=true
    blocks.push({kind:'table',rows})
   }
  }
  let comments:OfficeComments|undefined
  if(names.has('word/comments.xml')){
   try{
    const source=await read('word/comments.xml'),nodes=source?elements(xml(source),'comment'):[]
    comments={count:nodes.length,items:nodes.slice(0,100).map((node,index)=>({id:attr(node,'id').slice(0,120)+':'+index,author:attr(node,'author').slice(0,120),date:attr(node,'date').slice(0,80),text:elements(node,'p').map(paragraph).join('\n').slice(0,MAX_TEXT)})),limited:nodes.length>100||nodes.some(node=>elements(node,'p').map(paragraph).join('\n').length>MAX_TEXT)}
   }catch(error){if(signal?.aborted)throw error;comments={items:[],limited:false,error:true}}
  }
  return {kind:'word',blocks,limited,comments}
 }
 if(/\.pptx$/i.test(file.name)){
  const slides=paths.filter(path=>/^ppt\/slides\/slide[1-9][0-9]*\.xml$/i.test(path)).sort((a,b)=>Number(a.match(/slide(\d+)\.xml$/i)?.[1])-Number(b.match(/slide(\d+)\.xml$/i)?.[1]))
  if(!slides.length)throw new Error('未找到幻灯片')
  if(slides.length>50)limited=true
  const result:OfficeSlide[]=[]
  for(const [index,path] of slides.slice(0,50).entries()){const source=await read(path);if(!source)continue;result.push({name:'幻灯片 '+(index+1),text:clip(elements(xml(source),'t').map(item=>item.textContent??'').join('\n'))})}
  return {kind:'presentation',slides:result,limited}
 }
 if(/\.xlsx$/i.test(file.name)){
  const stringsSource=await read('xl/sharedStrings.xml'),stringNodes=stringsSource?elements(xml(stringsSource),'si'):[],strings=stringNodes.slice(0,10000).map(item=>clip(paragraph(item)))
  if(stringNodes.length>10000)limited=true
  const bookSource=await read('xl/workbook.xml'),relsSource=await read('xl/_rels/workbook.xml.rels'),sheetNames=new Map<string,string>(),sheetOrder:string[]=[]
  if(!bookSource||!relsSource)throw new Error('未找到工作簿结构')
  {
   const relationships=new Map(elements(xml(relsSource),'Relationship').filter(item=>item.getAttribute('TargetMode')!=='External').map(item=>[item.getAttribute('Id')??'',item.getAttribute('Target')??'']))
   const recordedSheets=elements(xml(bookSource),'sheet')
   for(const sheet of recordedSheets){
    const id=sheet.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships','id')??sheet.getAttribute('r:id')??'',target=relationships.get(id)
    if(!target)continue
    const path=target.startsWith('/')?target.slice(1):'xl/'+target
    if(/^xl\/worksheets\/[^/]+\.xml$/i.test(path)&&names.has(path)&&!sheetNames.has(path)){sheetNames.set(path,(sheet.getAttribute('name')??'工作表').slice(0,100));sheetOrder.push(path)}
   }
   if(sheetOrder.length<recordedSheets.length)limited=true
  }
  const pathsToRead=sheetOrder
  if(!pathsToRead.length)throw new Error('未找到工作表')
  if(pathsToRead.length>20)limited=true
  const sheets:Extract<OfficePreviewData,{kind:'spreadsheet'}>['sheets']=[]
  for(const path of pathsToRead.slice(0,20)){
   const source=await read(path);if(!source)continue
   const rowElements=elements(xml(source),'row');if(rowElements.length>MAX_ITEMS)limited=true
   const rows=rowElements.slice(0,MAX_ITEMS).map((row,index)=>{
    const cells:string[]=[]
    for(const cell of children(row,'c')){
     const index=column(cell.getAttribute('r')??'');if(index===undefined){limited=true;continue}
     const type=cell.getAttribute('t'),raw=children(cell,'v')[0]?.textContent??''
     let value=raw
     if(type==='s'){const number=/^(0|[1-9][0-9]*)$/.test(raw)?Number(raw):NaN;if(!Number.isSafeInteger(number)||number>=strings.length){limited=true;value=''}else value=strings[number]}
     else if(type==='inlineStr')value=paragraph(cell)
     else if(type==='b'){if(raw!=='0'&&raw!=='1')limited=true;value=raw==='1'?'TRUE':raw==='0'?'FALSE':''}
     cells[index]=clip(value)
    }
    const number=row.getAttribute('r')??String(index+1);if(number.length>32)limited=true
    return {number:number.slice(0,32),cells:Array.from({length:cells.length},(_,i)=>cells[i]??'')}
   })
   sheets.push({name:sheetNames.get(path)??path.split('/').at(-1)!,rows})
  }
  return {kind:'spreadsheet',sheets,limited}
 }
 throw new Error('不支持此文档类型')
}
