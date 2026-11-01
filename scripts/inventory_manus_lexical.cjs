#!/usr/bin/env node
// Resolve only previously ambiguous JSX member references, using actual lexical bindings.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto')
const [recovery,output,...inputs]=process.argv.slice(2)
if(!output||!inputs.length)throw new Error('usage: inventory_manus_lexical.cjs <recovery> <output.json> <graph.json>...')
const parser=require(path.join(recovery,'tools/node_modules/@babel/parser'))
const traverse=require(path.join(recovery,'tools/node_modules/@babel/traverse')).default
const sha=value=>crypto.createHash('sha256').update(value).digest('hex')
const refs=inputs.flatMap(file=>JSON.parse(fs.readFileSync(file,'utf8')).references.filter(ref=>ref.resolution==='ambiguous-lexical-binding'))
const byFile=new Map()
for(const ref of refs){const list=byFile.get(ref.source_file)||[];list.push(ref);byFile.set(ref.source_file,list)}
const results=[]
for(const [file,items] of byFile){
 const source=fs.readFileSync(file,'utf8'),digest=sha(source)
 if(items.some(item=>item.source_sha256!==digest))throw new Error('source digest changed: '+file)
 const seen=new Map(items.map(ref=>[ref.source_node+'|'+ref.tag,[]]))
 try{
  const ast=parser.parse(source,{sourceType:'module',plugins:['typescript','jsx'],errorRecovery:true})
  traverse(ast,{JSXOpeningElement(p){
   const tag=p.node.name
   if(tag.type!=='JSXMemberExpression'||tag.object.type!=='JSXIdentifier'||tag.property.type!=='JSXIdentifier')return
   for(const item of items){
    if(item.tag!==tag.object.name+'.'+tag.property.name)continue
    const symbol=item.source_node.split(':')[1]
    const owner=p.findParent(q=>q.node.loc?.start.line===item.source_line&&((q.isFunctionDeclaration()||q.isClassDeclaration())&&q.node.id?.name===symbol||q.isVariableDeclarator()&&q.node.id.type==='Identifier'&&q.node.id.name===symbol))
    if(!owner)continue
    const binding=p.scope.getBinding(tag.object.name),declaration=binding?.path.node,init=declaration?.type==='VariableDeclarator'?declaration.init:undefined
    const outer=!!binding?.scope.path.isProgram(),raw=outer&&init?.type==='CallExpression'&&init.callee.type==='Identifier'&&init.callee.name==='__lazy'&&init.arguments[0]?.type==='NumericLiteral'?String(init.arguments[0].value):undefined
    seen.get(item.source_node+'|'+item.tag).push({line:p.node.loc.start.line,binding_line:declaration?.loc?.start.line??null,outer,raw_module:raw??null,constant:binding?.constant??false})
   }
  }})
  for(const item of items){
   const uses=seen.get(item.source_node+'|'+item.tag),modules=[...new Set(uses.map(use=>use.raw_module))]
   const verified=uses.length>0&&modules.length===1&&modules[0]!==null&&uses.every(use=>use.outer&&use.constant)&&item.alias_candidates.includes(modules[0])
   results.push({...item,uses,resolution:verified?'verified-outer-lazy':'unresolved-lexical',...(verified?{module:modules[0]}:{})})
  }
 }catch(error){for(const item of items)results.push({...item,uses:[],resolution:'parser-or-scope-error',error:String(error)})}
}
results.sort((a,b)=>(a.source_node+'|'+a.tag).localeCompare(b.source_node+'|'+b.tag))
fs.writeFileSync(output,JSON.stringify({method:'Babel lexical bindings for previously ambiguous JSX member uses. Only stable program-level literal __lazy bindings are resolved. This does not discover other references or prove runtime reachability.',input_sha256:Object.fromEntries(inputs.map(file=>[file,sha(fs.readFileSync(file))])),results},null,2)+'\n')
console.log(JSON.stringify({references:results.length,resolved:results.filter(item=>item.resolution==='verified-outer-lazy').length,unresolved:results.filter(item=>item.resolution!=='verified-outer-lazy').length}))
