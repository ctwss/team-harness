#!/usr/bin/env node
// Bounded same-module JSX traversal from the recovered canvas sidebar entry.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto')
const [recovery,output,table]=process.argv.slice(2)
if(!table)throw new Error('usage: inventory_manus_canvas.cjs <recovery> <output.json> <output.md>')
const parser=require(path.join(recovery,'tools/node_modules/@babel/parser'))
const file=path.join(recovery,'recovered/modules/module-929165.tsx'),source=fs.readFileSync(file,'utf8')
const ast=parser.parse(source,{sourceType:'module',plugins:['typescript','jsx'],errorRecovery:true}),declarations=new Map()
for(const item of ast.program.body){
 const node=item.type==='ExportNamedDeclaration'?item.declaration:item
 if(node?.type==='FunctionDeclaration'&&node.id)declarations.set(node.id.name,[...(declarations.get(node.id.name)||[]),node])
 if(node?.type==='VariableDeclaration')for(const declaration of node.declarations)if(declaration.id.type==='Identifier'&&declaration.init)declarations.set(declaration.id.name,[...(declarations.get(declaration.id.name)||[]),declaration])
}
function tagName(node){if(!node)return '';if(node.type==='JSXIdentifier'||node.type==='Identifier')return node.name;if(node.type==='JSXMemberExpression'||node.type==='MemberExpression')return tagName(node.object)+'.'+tagName(node.property);return ''}
function describe(root){
 const tags=new Set(),handlers=new Set(),messages=new Set(),bindings=new Set()
 function bind(pattern){if(!pattern)return;if(pattern.type==='Identifier')bindings.add(pattern.name);else if(pattern.type==='ObjectPattern')for(const p of pattern.properties)bind(p.type==='RestElement'?p.argument:p.value);else if(pattern.type==='ArrayPattern')pattern.elements.forEach(bind);else if(pattern.type==='RestElement')bind(pattern.argument);else if(pattern.type==='AssignmentPattern')bind(pattern.left)}
 function walk(node){
  if(!node||typeof node!=='object')return
  if(Array.isArray(node)){node.forEach(walk);return}
  if(node.type==='VariableDeclarator'&&node!==root)bind(node.id)
  if(['FunctionDeclaration','FunctionExpression','ArrowFunctionExpression'].includes(node.type)){if(node!==root&&node.id)bind(node.id);node.params.forEach(bind)}
  if(node.type==='CatchClause')bind(node.param)
  if(node.type==='JSXOpeningElement'){tags.add(tagName(node.name));for(const a of node.attributes)if(a.type==='JSXAttribute'&&/^on[A-Z]/.test(tagName(a.name)))handlers.add(tagName(a.name))}
  if(node.type==='CallExpression'){
   const callee=tagName(node.callee)
   if(/(?:^|\.)(?:jsx|jsxs|createElement)$/.test(callee)&&node.arguments.length)tags.add(tagName(node.arguments[0]))
   if(/(?:^|\.)l10n\.t$/.test(callee)&&node.arguments[0]?.type==='StringLiteral')messages.add(node.arguments[0].value)
  }
  for(const [key,value] of Object.entries(node))if(!['loc','start','end','extra','leadingComments','trailingComments','innerComments','tokens','errors'].includes(key))walk(value)
 }
 walk(root);return {tags:[...tags].filter(Boolean).sort(),handlers:[...handlers].sort(),messages:[...messages].slice(0,8),localBindings:bindings}
}
const queue=['SsJ'],seen=new Set(),results=[],unresolved=[]
while(queue.length){
 const symbol=queue.shift();if(seen.has(symbol))continue;seen.add(symbol)
 const candidates=declarations.get(symbol)||[]
 if(candidates.length!==1){unresolved.push({symbol,reason:candidates.length?'ambiguous-declaration':'missing-declaration'});continue}
 const node=candidates[0],info=describe(node),children=[]
 for(const tag of info.tags){
  if(tag.includes('.')||!declarations.has(tag))continue
  if(info.localBindings.has(tag)){unresolved.push({symbol:symbol+'.'+tag,reason:'local-binding-requires-scope-review'});continue}
  const target=declarations.get(tag)
  if(target.length!==1){unresolved.push({symbol:symbol+'.'+tag,reason:'ambiguous-declaration'});continue}
  children.push(tag);queue.push(tag)
 }
 results.push({symbol,line:node.loc.start.line,end_line:node.loc.end.line,children,tags:info.tags,handlers:info.handlers,messages:info.messages})
}
const sha=crypto.createHash('sha256').update(source).digest('hex')
fs.writeFileSync(output,JSON.stringify({source:file,source_sha256:sha,root:'SsJ',method:'Static same-module JSX and jsx/jsxs/createElement identifiers from the canvas sidebar root. Local shadowing is conservative; dynamic components, controllers, adapters and external modules require separate review.',components:results,unresolved},null,2)+'\n')
const rows=['# Manus 生成图片画布：同模块静态组件线索','','由 `RlW` 的画布打开动作追到侧栏 `canvas → SsJ → Ss1`。本表包含包装器、图标及画布原语，数量不是独立业务组件数；动态、跨模块和适配器仍需追踪，也不代表本地已经实现。','','| 符号 | 直接本模块子项 | 交互线索 | 文案线索 |','| --- | --- | --- | --- |']
for(const item of [...results].sort((a,b)=>a.line-b.line))rows.push(`| [${item.symbol}](${file}:${item.line}) | ${item.children.join('、')||'—'} | ${item.handlers.join('、')||'—'} | ${item.messages.join(' / ').replace(/\s+/g,' ').replaceAll('|','\\|')||'—'} |`)
rows.push('',`未解析或局部遮蔽：${unresolved.length} 处，详见 JSON。`)
fs.writeFileSync(table,rows.join('\n')+'\n')
console.log(JSON.stringify({symbols:results.length,unresolved:unresolved.length}))
