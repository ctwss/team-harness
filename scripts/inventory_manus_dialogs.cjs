#!/usr/bin/env node
// Locate indirect dialog adapters used by the indexed recovered module; read-only.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto')
const [recovery,graphPath,outputPath,tablePath,reviewsPath]=process.argv.slice(2)
if(!recovery||!graphPath||!outputPath)throw new Error('usage: node scripts/inventory_manus_dialogs.cjs <recovery-dir> <source-graph.json> <output.json> [output.md] [reviews.json]')
const parser=require(path.join(recovery,'tools/node_modules/@babel/parser'))
const sourcePath=path.join(recovery,'recovered/modules/module-929165.tsx'),source=fs.readFileSync(sourcePath,'utf8'),graph=JSON.parse(fs.readFileSync(graphPath,'utf8'))
const digest=crypto.createHash('sha256').update(source).digest('hex')
if(digest!==graph.source_sha256)throw new Error('recovered source differs from the indexed graph')
const ast=parser.parse(source,{sourceType:'module',plugins:['typescript','jsx'],errorRecovery:true}),declarations=new Map(),adapters=new Map()
const identifier=node=>node?.type==='Identifier'||node?.type==='JSXIdentifier'?node.name:''
for(const entry of ast.program.body){
 const node=entry.type==='ExportNamedDeclaration'?entry.declaration:entry
 if(node?.type==='FunctionDeclaration'&&node.id)declarations.set(node.id.name,node)
 if(node?.type!=='VariableDeclaration')continue
 for(const declaration of node.declarations){
  const name=identifier(declaration.id),call=declaration.init
  if(!name||!call)continue
  declarations.set(name,declaration)
  if(call.type==='CallExpression'&&call.callee.type==='MemberExpression'&&identifier(call.callee.property)==='createAdapter'&&identifier(call.arguments[0]))adapters.set(name,{target:identifier(call.arguments[0]),line:declaration.loc.start.line})
 }
}
function walk(value,visit){
 if(!value||typeof value!=='object')return
 if(Array.isArray(value)){for(const item of value)walk(item,visit);return}
 visit(value)
 for(const [key,child] of Object.entries(value))if(!['loc','start','end','extra','leadingComments','trailingComments','innerComments','tokens','errors'].includes(key))walk(child,visit)
}
const indexed=new Set(graph.components.map(component=>component.symbol)),uses=[]
for(const component of graph.components){
 const declaration=declarations.get(component.symbol);if(!declaration)continue
 walk(declaration,node=>{
  if(node.type!=='CallExpression'||node.callee.type!=='MemberExpression'||identifier(node.callee.property)!=='open')return
  const alias=identifier(node.callee.object),adapter=adapters.get(alias);if(!adapter)return
  const target=declarations.get(adapter.target)
  uses.push({source_component:component.symbol,source_line:node.loc.start.line,adapter:alias,adapter_line:adapter.line,target:adapter.target,target_line:target?.loc?.start.line??null,target_end_line:target?.loc?.end.line??null,target_in_jsx_graph:indexed.has(adapter.target),families:component.direct_family?[component.direct_family]:component.nearest_families})
 })
}
// Expand same-module JSX and additional dialog adapters from newly discovered
// dialog targets. This is a static reachability bound, not runtime evidence.
const dynamic=new Map(),pending=[]
function discover(name,parent,kind,families){
 if(!name||indexed.has(name)||!declarations.has(name))return
 let item=dynamic.get(name)
 if(!item){const node=declarations.get(name);item={symbol:name,line:node.loc?.start.line??null,end_line:node.loc?.end.line??null,parents:[],families:[]};dynamic.set(name,item);pending.push(name)}
 const link=JSON.stringify([parent,kind]);if(!item.parents.some(value=>JSON.stringify([value.symbol,value.kind])===link))item.parents.push({symbol:parent,kind})
 for(const family of families??[])if(!item.families.includes(family))item.families.push(family)
}
for(const use of uses)discover(use.target,use.source_component,'dialog-adapter',use.families)
while(pending.length){
 const name=pending.shift(),item=dynamic.get(name),declaration=declarations.get(name)
 walk(declaration,node=>{
  let child=''
  if(node.type==='JSXOpeningElement'){const tag=identifier(node.name);if(/^[A-Z]/.test(tag))child=tag}
  if(node.type==='CallExpression'&&node.callee.type==='MemberExpression'&&['jsx','jsxs'].includes(identifier(node.callee.property)))child=identifier(node.arguments[0])
  if(child)discover(child,name,'jsx',item.families)
  if(node.type!=='CallExpression'||node.callee.type!=='MemberExpression'||identifier(node.callee.property)!=='open')return
  const alias=identifier(node.callee.object),adapter=adapters.get(alias);if(!adapter)return
  const target=declarations.get(adapter.target)
  uses.push({source_component:name,source_line:node.loc.start.line,adapter:alias,adapter_line:adapter.line,target:adapter.target,target_line:target?.loc?.start.line??null,target_end_line:target?.loc?.end.line??null,target_in_jsx_graph:indexed.has(adapter.target),families:item.families})
  discover(adapter.target,name,'dialog-adapter',item.families)
 })
}
uses.sort((a,b)=>a.source_line-b.source_line||a.target.localeCompare(b.target))
fs.writeFileSync(outputPath,JSON.stringify({source:sourcePath,source_sha256:digest,method:'Static createAdapter(identifier) declarations and adapter.open() calls reachable from the indexed components, then same-module JSX and adapter calls from discovered targets; aliases, other adapters and cross-module dynamic calls remain unresolved.',adapter_declarations:adapters.size,uses,dynamic_components:[...dynamic.values()]},null,2)+'\n')
if(tablePath){
 const escape=value=>String(value).replaceAll('|','\\|').replaceAll('\n',' ')
 const reviews=reviewsPath?JSON.parse(fs.readFileSync(reviewsPath,'utf8')):{}
 const lines=['# Manus 对话流中的间接对话框入口','','本表是已索引组件及所发现目标中 `createAdapter(组件)` 加 `adapter.open()` 的静态调用线索。它不覆盖别名、其他适配器或跨模块调用；职责和状态来自单独记录的源码核查，并不表示已完成全部交互或官方验收。','', '| 调用入口 | 被打开的组件 | 最近组件族 | 已核查职责 | 状态 |','| --- | --- | --- | --- | --- |']
 for(const use of uses){
  const source=`${sourcePath}:${use.source_line}`,target=use.target_line?`${sourcePath}:${use.target_line}`:sourcePath
  const review=reviews[use.target]
  lines.push(`| [${escape(use.source_component)}](${source}) | [${escape(use.target)}](${target}) | ${escape(use.families?.join('、')||'待定位')} | ${escape(review?.role||'待核查')} | ${escape(review?.status||'待核查')} |`)
 }
 lines.push('','## 间接目标的同模块子组件','','以下符号从上述间接目标经 JSX 或进一步的对话框适配器静态追踪得到；其中包含图标、包装器及动态组件，未逐项核查。','','| 符号 | 父入口 | 最近组件族 |','| --- | --- | --- |')
 for(const item of [...dynamic.values()].sort((a,b)=>a.line-b.line||a.symbol.localeCompare(b.symbol))){const target=item.line?`${sourcePath}:${item.line}`:sourcePath;lines.push(`| [${escape(item.symbol)}](${target}) | ${escape(item.parents.map(parent=>parent.symbol+' ('+parent.kind+')').join('、'))} | ${escape(item.families.join('、')||'待定位')} |`)}
 fs.writeFileSync(tablePath,lines.join('\n')+'\n')
}
console.log(JSON.stringify({adapter_declarations:adapters.size,uses:uses.length,new_targets:[...new Set(uses.filter(use=>!use.target_in_jsx_graph).map(use=>use.target))].length,dynamic_components:dynamic.size}))
