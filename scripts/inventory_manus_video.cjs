#!/usr/bin/env node
// Read-only, module-local discovery for the dynamically loaded video workspace.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto')
const [recovery,output,table]=process.argv.slice(2)
if(!table)throw new Error('usage: inventory_manus_video.cjs <recovery> <output.json> <table.md>')
const parser=require(path.join(recovery,'tools/node_modules/@babel/parser'))
const file=path.join(recovery,'recovered/modules/module-895130.tsx'),source=fs.readFileSync(file,'utf8')
const ast=parser.parse(source,{sourceType:'module',plugins:['typescript','jsx'],errorRecovery:true}),bindings=new Map()
function add(name,node){if(name)bindings.set(name,[...(bindings.get(name)||[]),node])}
for(const entry of ast.program.body){
 const node=entry.type==='ExportNamedDeclaration'?entry.declaration:entry
 if(node?.type==='FunctionDeclaration'&&node.id)add(node.id.name,node)
 if(node?.type==='VariableDeclaration')for(const item of node.declarations)if(item.id.type==='Identifier')add(item.id.name,item)
}
function name(node){if(!node)return '';if(node.type==='JSXIdentifier'||node.type==='Identifier')return node.name;if(node.type==='JSXMemberExpression'||node.type==='MemberExpression')return name(node.object)+'.'+name(node.property);return ''}
function inspect(node){
 const tags=new Set(),calls=new Set(),handlers=new Set(),messages=new Set(),local=new Set(),dynamic=[]
 function bind(pattern){if(!pattern)return;if(pattern.type==='Identifier')local.add(pattern.name);else if(pattern.type==='ObjectPattern')for(const p of pattern.properties)bind(p.type==='RestElement'?p.argument:p.value);else if(pattern.type==='ArrayPattern')pattern.elements.forEach(bind);else if(pattern.type==='AssignmentPattern')bind(pattern.left);else if(pattern.type==='RestElement')bind(pattern.argument)}
 function walk(value){
  if(!value||typeof value!=='object')return
  if(Array.isArray(value)){value.forEach(walk);return}
  if(value.type==='VariableDeclarator'&&value!==node)bind(value.id)
  if(['FunctionDeclaration','FunctionExpression','ArrowFunctionExpression'].includes(value.type)){if(value!==node&&value.id)bind(value.id);value.params.forEach(bind)}
  if(value.type==='CatchClause')bind(value.param)
  if(value.type==='JSXOpeningElement'){tags.add(name(value.name));for(const attr of value.attributes)if(attr.type==='JSXAttribute'&&/^on[A-Z]/.test(name(attr.name)))handlers.add(name(attr.name))}
  if(value.type==='CallExpression'){
   const callee=name(value.callee)
   if(/(?:^|\.)(?:jsx|jsxs|createElement)$/.test(callee)&&value.arguments[0]?.type==='Identifier')calls.add(value.arguments[0].name)
   if(value.callee?.type==='MemberExpression'&&value.callee.property?.name==='A'&&value.arguments[0]?.type==='NumericLiteral')dynamic.push({module:value.arguments[0].value,line:value.loc.start.line})
   if(/(?:^|\.)l10n\.t$/.test(callee)&&value.arguments[0]?.type==='StringLiteral'&&value.arguments[0].value.length<=150)messages.add(value.arguments[0].value)
  }
  for(const [key,child] of Object.entries(value))if(!['loc','start','end','extra','leadingComments','trailingComments','innerComments','tokens','errors'].includes(key))walk(child)
 }
 walk(node);return {tags:[...tags].filter(Boolean).sort(),calls:[...calls].sort(),handlers:[...handlers].sort(),messages:[...messages].slice(0,6),local:[...local].sort(),dynamic}
}
const queue=['AiVideo','NtComponent'],seen=new Set(),nodes=[],unresolved=[]
while(queue.length){
 const symbol=queue.shift();if(seen.has(symbol))continue;seen.add(symbol)
 const candidates=bindings.get(symbol)||[]
 if(candidates.length!==1){unresolved.push({symbol,reason:candidates.length?'ambiguous-binding':'missing-binding'});continue}
 const node=candidates[0]
 if(node.type==='VariableDeclarator'&&node.init?.type==='CallExpression'&&node.init.callee?.name==='__lazy'){
  nodes.push({symbol,line:node.loc?.start.line,external_module:node.init.arguments[0]?.value});continue
 }
 const data=inspect(node),children=[]
 for(const tag of new Set([...data.tags.filter(tag=>/^[A-Z_$]/.test(tag)&&!tag.includes('.')),...data.calls])){
  if(data.local.includes(tag)){unresolved.push({symbol:symbol+'.'+tag,reason:'local-binding'});continue}
  if(bindings.has(tag)){children.push(tag);queue.push(tag)}else unresolved.push({symbol:symbol+'.'+tag,reason:'unresolved-jsx'})
 }
 nodes.push({symbol,line:node.loc?.start.line,children,...data})
}
nodes.sort((a,b)=>(a.line??0)-(b.line??0)||a.symbol.localeCompare(b.symbol))
const sha=crypto.createHash('sha256').update(source).digest('hex')
fs.writeFileSync(output,JSON.stringify({source:file,source_sha256:sha,roots:['AiVideo','NtComponent'],method:'Static module-local JSX and jsx/jsxs/createElement traversal. NtComponent is included as a separately verified root because AiVideo reaches it through a dynamic wrapper. Lexical aliases, callbacks, cross-module components, SDK internals and other runtime routes are not exhaustively resolved.',nodes,unresolved},null,2)+'\n')
const esc=value=>String(value).replaceAll('|','\\|').replaceAll('\n',' ')
const lines=['# Manus 视频工作区：模块内静态入口','','从动态加载的 `895130:AiVideo` 和人工核实的编辑器根 `NtComponent` 出发，仅递归本模块 JSX 与 jsx/jsxs/createElement。`NtComponent` 经动态包装到达，不能仅靠静态 JSX 找到。这里的符号包含业务组件、图标、包装及外部引用，数量不是独立组件数量；同名遮蔽、回调、跨模块、第三方 SDK 和其他运行时路径尚未穷举。此表只登记发现，不能作为已实现或视觉验收证明。','','| 源码符号 | 静态子入口 | 事件线索 | 文案线索 | 状态 |','| --- | --- | --- | --- | --- |']
for(const node of nodes){const status=node.external_module?'外部模块 '+node.external_module+'，需继续追踪':'静态发现；需逐项映射和实现';lines.push(`| [${esc(node.symbol)}](${file}:${node.line}) | ${esc((node.children||[]).join('、')||'—')} | ${esc((node.handlers||[]).join('、')||'—')} | ${esc((node.messages||[]).slice(0,3).join(' / ')||'—')} | ${status} |`)}
lines.push('','## 静态未解析引用','',''+(unresolved.length?unresolved.map(item=>'`'+esc(item.symbol)+'` ('+esc(item.reason)+')').join('、'):'无')+'。','')
fs.writeFileSync(table,lines.join('\n'))
console.log(JSON.stringify({nodes:nodes.length,unresolved:unresolved.length,source_sha256:sha}))
