#!/usr/bin/env node
// Read-only JSX traversal of reviewed external exports; dynamic imports remain unresolved.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto')
const [recovery,externalFile,reviewsFile,outputFile,tableFile,nestedReviewsFile]=process.argv.slice(2)
if(!tableFile)throw new Error('usage: inventory_manus_external_nested.cjs <recovery> <external.json> <reviews.json> <output.json> <table.md> [nested-reviews.json]')
const parser=require(path.join(recovery,'tools/node_modules/@babel/parser'))
const refs=JSON.parse(fs.readFileSync(externalFile)).references,reviews=JSON.parse(fs.readFileSync(reviewsFile)),nestedReviews=nestedReviewsFile?JSON.parse(fs.readFileSync(nestedReviewsFile)):{},results=[]
const sha=value=>crypto.createHash('sha256').update(value).digest('hex')
const modules=new Map()
function load(file){
 if(modules.has(file))return modules.get(file)
 const source=fs.readFileSync(file,'utf8'),ast=parser.parse(source,{sourceType:'module',plugins:['typescript','jsx'],errorRecovery:true}),bindings=new Map(),defaults=[]
 function add(name,node){if(name)bindings.set(name,[...(bindings.get(name)||[]),node])}
 for(const item of ast.program.body){
  const node=item.type==='ExportNamedDeclaration'||item.type==='ExportDefaultDeclaration'?item.declaration:item
  if(item.type==='ExportDefaultDeclaration')defaults.push(node)
  if(!node)continue
  if((node.type==='FunctionDeclaration'||node.type==='ClassDeclaration')&&node.id)add(node.id.name,node)
  if(node.type==='VariableDeclaration')for(const declaration of node.declarations)if(declaration.id.type==='Identifier')add(declaration.id.name,declaration)
  if(item.type==='ExportNamedDeclaration')for(const specifier of item.specifiers||[])if(specifier.exported?.name&&specifier.local?.name)add(specifier.exported.name,{type:'Alias',name:specifier.local.name,loc:specifier.loc})
 }
 const result={source,bindings,defaults};modules.set(file,result);return result
}
function name(node){if(!node)return '';if(node.type==='JSXIdentifier'||node.type==='Identifier')return node.name;if(node.type==='JSXMemberExpression')return name(node.object)+'.'+name(node.property);return ''}
function inspect(node){
 const tags=new Set(),callTags=new Set(),handlers=new Set(),messages=new Set(),localBindings=new Set(),dynamicLoads=[]
 function binding(pattern){
  if(!pattern)return
  if(pattern.type==='Identifier')localBindings.add(pattern.name)
  else if(pattern.type==='ObjectPattern')for(const property of pattern.properties)binding(property.type==='RestElement'?property.argument:property.value)
  else if(pattern.type==='ArrayPattern')pattern.elements.forEach(binding)
  else if(pattern.type==='RestElement')binding(pattern.argument)
  else if(pattern.type==='AssignmentPattern')binding(pattern.left)
 }
 const walk=value=>{
  if(!value||typeof value!=='object')return
  if(Array.isArray(value)){value.forEach(walk);return}
  if(value.type==='VariableDeclarator'&&value!==node)binding(value.id)
  if(['FunctionDeclaration','FunctionExpression','ArrowFunctionExpression'].includes(value.type)){
   if(value!==node&&value.id)binding(value.id)
   value.params.forEach(binding)
  }
  if(value.type==='CatchClause')binding(value.param)
  if(value.type==='JSXOpeningElement'){
   tags.add(name(value.name))
   for(const attr of value.attributes)if(attr.type==='JSXAttribute'&&/^on[A-Z]/.test(name(attr.name)))handlers.add(name(attr.name))
  }
  if(value.type==='CallExpression'&&['jsx','jsxs','createElement'].includes(value.callee?.property?.name??value.callee?.name)&&value.arguments[0]?.type==='Identifier')callTags.add(value.arguments[0].name)
  if(value.type==='CallExpression'&&value.callee?.type==='MemberExpression'&&value.callee.property?.name==='A'&&value.arguments[0]?.type==='NumericLiteral')dynamicLoads.push({module:value.arguments[0].value,line:value.loc.start.line,receiver:name(value.callee.object)})
  if(value.type==='CallExpression'&&value.callee?.type==='MemberExpression'&&value.callee.property?.name==='t'&&value.arguments[0]?.type==='StringLiteral')messages.add(value.arguments[0].value)
  for(const [key,child] of Object.entries(value))if(!['loc','start','end','extra','leadingComments','trailingComments','innerComments','tokens','errors'].includes(key))walk(child)
 }
 walk(node);return {tags:[...tags].filter(Boolean).sort(),call_tags:[...callTags].sort(),handlers:[...handlers].sort(),messages:[...messages].filter(value=>value.length<=180).slice(0,6),local_bindings:[...localBindings].sort(),dynamic_loads:dynamicLoads}
}
for(const key of Object.keys(reviews)){
 const [id,exportName]=key.split(':'),ref=refs.find(item=>String(item.canonical_module)===id&&item.export_name===exportName&&item.resolution==='direct-export')
 if(!ref)throw new Error('reviewed export missing from inventory: '+key)
 try{
  const {source,bindings,defaults}=load(ref.file)
  if(sha(source)!==ref.source_sha256)throw new Error('source digest changed')
  const queue=[exportName],seen=new Set(),nodes=[],unresolved=[]
  while(queue.length){
   const symbol=queue.shift();if(seen.has(symbol))continue;seen.add(symbol)
   const candidates=symbol==='default'?defaults:(bindings.get(symbol)||[])
   if(candidates.length!==1){unresolved.push({symbol,reason:candidates.length?'ambiguous-binding':'missing-binding'});continue}
   const node=candidates[0]
   if(node.type==='VariableDeclarator'&&node.init?.type==='CallExpression'&&node.init.callee?.name==='__lazy'){
    const module=node.init.arguments[0]?.value
    nodes.push({symbol,line:node.loc?.start.line,external_module:module});unresolved.push({symbol,reason:'external-module-'+String(module??'unknown')});continue
   }
   const alias=node.type==='Alias'||node.type==='Identifier'?node.name:node.type==='VariableDeclarator'&&node.init?.type==='Identifier'?node.init.name:undefined
   if(alias&&alias!==symbol){queue.push(alias);nodes.push({symbol,line:node.loc?.start.line,alias});continue}
   const data=inspect(node),local=[]
   for(const tag of new Set([...data.tags.filter(tag=>/^[A-Z_$]/.test(tag)&&!tag.includes('.')),...data.call_tags])){
    if(data.local_bindings.includes(tag)){unresolved.push({symbol:symbol+'.'+tag,reason:'local-jsx-binding'});continue}
    if(bindings.has(tag)){local.push(tag);queue.push(tag)}
   }
   nodes.push({symbol,line:node.loc?.start.line,local,...data})
  }
  for(const node of nodes)if(nestedReviews[id+':'+node.symbol])node.review=nestedReviews[id+':'+node.symbol]
  results.push({key,file:ref.file,source_sha256:ref.source_sha256,nodes,unresolved})
 }catch(error){results.push({key,file:ref.file,error:String(error),nodes:[],unresolved:[]})}
}
const known=new Set(results.flatMap(entry=>entry.nodes.map(node=>entry.key.split(':')[0]+':'+node.symbol)))
for(const key of Object.keys(nestedReviews))if(!known.has(key))throw new Error('nested review refers to unknown symbol: '+key)
fs.writeFileSync(outputFile,JSON.stringify({method:'Static local JSX, jsx/jsxs/createElement calls and simple export aliases from reviewed external exports; lexical shadowing can cause false matches, and dynamic components, cross-module internals, adapters and non-render references are not fully resolved.',results},null,2)+'\n')
const lines=['# Manus 外部业务导出：模块内渲染索引','','仅追踪已核查外部导出在各自模块中的 JSX、jsx/jsxs/createElement 和简单别名；同名变量可能误匹配，跨模块、动态组件、回调与对话框还需人工核查。符号数量不是 UI 组件数量，也不代表已经实现。','','| 外部导出 | 模块内静态入口 | 事件线索 | 未解析 |','| --- | --- | --- | --- |']
for(const entry of results){const escape=s=>String(s).replaceAll('|','\\|').replaceAll('\n',' ');const symbols=entry.nodes.map(node=>node.line?`[${escape(node.symbol)}](${entry.file}:${node.line})`:`\`${escape(node.symbol)}\``).join('、')||'—';const handlers=[...new Set(entry.nodes.flatMap(node=>node.handlers||[]))].join('、')||'—';lines.push(`| ${escape(entry.key)} | ${symbols} | ${escape(handlers)} | ${escape(entry.error||entry.unresolved.map(item=>item.symbol+': '+item.reason).join('、')||'—')} |`)}
lines.push('','## 模块内逐项状态','','| 外部导出 | 符号 | 作用与实现状态 |','| --- | --- | --- |')
for(const entry of results)for(const node of entry.nodes){const escape=s=>String(s).replaceAll('|','\\|').replaceAll('\n',' ');const status=node.review?node.review:node.alias?'导出别名，指向 '+node.alias:node.external_module?'动态外部模块，待追踪':'静态发现，待逐项核查';lines.push(`| ${escape(entry.key)} | [${escape(node.symbol)}](${entry.file}:${node.line}) | ${escape(status)} |`)}
fs.writeFileSync(tableFile,lines.join('\n')+'\n')
console.log(JSON.stringify({exports:results.length,nodes:results.reduce((n,item)=>n+item.nodes.length,0),unresolved:results.reduce((n,item)=>n+item.unresolved.length+(item.error?1:0),0)}))
