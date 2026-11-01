#!/usr/bin/env node
// Read-only index of recovered local component structure; no source is copied.
const fs=require('node:fs')
const path=require('node:path')
const crypto=require('node:crypto')
const [recovery,graphFile,outputFile,tableFile,reviewsFile]=process.argv.slice(2)
if(!recovery||!graphFile||!outputFile)throw new Error('usage: node scripts/inventory_manus_nested.cjs <recovery-dir> <source-graph.json> <output.json> [table.md] [reviews.json]')
const parser=require(path.join(recovery,'tools/node_modules/@babel/parser'))
const sourceFile=path.join(recovery,'recovered/modules/module-929165.tsx')
const source=fs.readFileSync(sourceFile,'utf8'),graph=JSON.parse(fs.readFileSync(graphFile,'utf8'))
const sha=value=>crypto.createHash('sha256').update(value).digest('hex')
if(sha(source)!==graph.source_sha256)throw new Error('recovered source differs from the indexed graph')
const ast=parser.parse(source,{sourceType:'module',plugins:['typescript','jsx'],errorRecovery:true})
const declarations=new Map()
for(const entry of ast.program.body){
 const node=entry.type==='ExportNamedDeclaration'?entry.declaration:entry
 if(!node)continue
 if(node.type==='FunctionDeclaration'&&node.id)declarations.set(node.id.name,[...(declarations.get(node.id.name)||[]),node])
 if(node.type==='VariableDeclaration')for(const declaration of node.declarations)if(declaration.id.type==='Identifier'&&declaration.init)declarations.set(declaration.id.name,[...(declarations.get(declaration.id.name)||[]),declaration])
}
function jsxName(node){
 if(!node)return ''
 if(node.type==='JSXIdentifier'||node.type==='Identifier')return node.name
 if(node.type==='JSXMemberExpression'||node.type==='MemberExpression')return jsxName(node.object)+'.'+jsxName(node.property)
 if(node.type==='StringLiteral')return node.value
 return ''
}
function describe(node){
 const tags=new Set(),handlers=new Set(),hooks=new Set(),messages=new Set(),dynamicLoads=[];let branches=0
 const walk=value=>{
  if(!value||typeof value!=='object')return
  if(Array.isArray(value)){value.forEach(walk);return}
  if(value.type==='JSXOpeningElement'){
   tags.add(jsxName(value.name))
   for(const attr of value.attributes)if(attr.type==='JSXAttribute'&&/^on[A-Z]/.test(jsxName(attr.name)))handlers.add(jsxName(attr.name))
  }
  if(value.type==='ConditionalExpression'||value.type==='IfStatement'||value.type==='SwitchStatement')branches++
  if(value.type==='CallExpression'){
   const name=jsxName(value.callee)
   if(value.callee?.type==='MemberExpression'&&jsxName(value.callee.property)==='A'&&value.arguments[0]?.type==='NumericLiteral')dynamicLoads.push({module:value.arguments[0].value,line:value.loc.start.line,receiver:jsxName(value.callee.object)})
   if(/(?:^|\.)use(?:State|Effect|Memo|Callback|Ref|Reducer|Context)$/.test(name))hooks.add(name.split('.').at(-1))
   if(/(?:^|\.)(?:jsx|jsxs)$/.test(name)&&value.arguments.length){const tag=jsxName(value.arguments[0]);if(tag)tags.add(tag)}
   if(/(?:^|\.)l10n\.t$/.test(name)){
    const first=value.arguments[0],message=first?.type==='StringLiteral'?first.value:first?.type==='ObjectExpression'?first.properties.find(property=>jsxName(property.key)==='message')?.value?.value:undefined
    if(typeof message==='string'&&message.length<=180)messages.add(message)
   }
  }
  for(const [key,child] of Object.entries(value))if(!['loc','start','end','extra','leadingComments','trailingComments','innerComments','tokens','errors'].includes(key))walk(child)
 }
 walk(node)
 return {tags:[...tags].filter(Boolean).sort(),handlers:[...handlers].sort(),hooks:[...hooks].sort(),messages:[...messages],conditional_nodes:branches,dynamic_loads:dynamicLoads}
}
const svgTags=new Set(['svg','path','circle','rect','line','polyline','polygon','ellipse','g','defs','linearGradient','radialGradient','stop','clipPath','mask','filter','feFlood','feBlend','feColorMatrix','feOffset','feGaussianBlur','feComposite','title','use','pattern'])
function staticShape(structure){
 const tags=structure.tags
 if(!tags.length)return 'no-direct-jsx'
 if(tags.includes('svg')&&tags.every(tag=>svgTags.has(tag)))return 'svg-only'
 return 'other-rendering'
}
const reviews=reviewsFile?JSON.parse(fs.readFileSync(reviewsFile,'utf8')):{}
const symbols=new Set(graph.components.map(component=>component.symbol))
for(const symbol of Object.keys(reviews))if(!symbols.has(symbol))throw new Error('review refers to unknown symbol: '+symbol)
const components=graph.components.map(component=>{
 const candidates=declarations.get(component.symbol)||[]
 const node=candidates.find(candidate=>candidate.loc?.start.line===component.line)||candidates.find(candidate=>candidate.loc?.start.line<=component.line&&candidate.loc?.end.line>=component.line)
 const structure=node?describe(node):undefined
 const shape=structure?staticShape(structure):undefined
 return {...component,end_line:node?.loc?.end.line??null,structure,static_shape:shape,structure_status:node?(reviews[component.symbol]?'reviewed-partial':shape==='svg-only'?'static-icon':'static-unreviewed'):'declaration-unresolved',...(reviews[component.symbol]?{review:reviews[component.symbol]}:{})}
})
fs.writeFileSync(outputFile,JSON.stringify({source:sourceFile,source_sha256:sha(source),source_graph_sha256:sha(fs.readFileSync(graphFile)),method:'Static JSX, handler, hook and conditional inventory; nested callbacks can contribute to the enclosing component. Runtime dispatch and behavior still require review.',components},null,2)+'\n')
if(tableFile){
 const escape=value=>String(value).replaceAll('|','\\|').replaceAll('\n',' ')
 const lines=['# Manus 对话模块符号索引','','本索引列出六个渲染入口可达的本模块符号。嵌套符号的族是最近调用路径；未附核查记录者仍待审阅。静态形状、文案线索、事件属性和 hook 仅用于定位，已核查不等于完整实现或官方观察。','', '| 符号与源码行 | 所属或最近组件族 | 静态形状 | 文案线索 | 事件属性 | React hook | 核对状态 |','| --- | --- | --- | --- | --- | --- | --- |']
 for(const component of [...components].sort((a,b)=>a.line-b.line||a.symbol.localeCompare(b.symbol))){
  const family=component.direct_family||component.nearest_families?.join('、')||'分派器或待核查'
  const status=component.review?'已核查：'+escape(component.review.status)+'；实现与证据见[组件实施清单](../../../docs/conversation-ui-design.md#组件实施清单先实现后统一视觉对照)':component.inventory_status==='direct-classified'?'直接符号已归类':component.structure_status==='static-icon'?'静态分类：仅 SVG 图形；用途及视觉仍待核对':'嵌套符号待逐项核查'
  lines.push(`| [${escape(component.symbol)}](${sourceFile}:${component.line}) | ${escape(family)} | ${escape(component.static_shape||'未知')} | ${escape(component.structure?.messages.slice(0,3).join(' / ')||'—')} | ${escape(component.structure?.handlers.join('、')||'—')} | ${escape(component.structure?.hooks.join('、')||'—')} | ${status} |`)
 }
 fs.writeFileSync(tableFile,lines.join('\n')+'\n')
}
console.log(JSON.stringify({components:components.length,indexed:components.filter(component=>component.structure).length,unresolved:components.filter(component=>!component.structure).length}))
