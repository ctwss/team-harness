#!/usr/bin/env node
// Verify grouped default exports against explicit e.s(..., moduleId) registrations in the decompiled chunk.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto')
const [recovery,output,table,...inputs]=process.argv.slice(2)
if(!inputs.length)throw Error('usage: inventory_manus_export_owners.cjs <recovery> <output.json> <table.md> <reference.json>...')
const parser=require(path.join(recovery,'tools/node_modules/@babel/parser'))
const digest=s=>crypto.createHash('sha256').update(s).digest('hex')
const cache=new Map(),indexes=new Map(),records=new Map()
function load(file){if(!cache.has(file))cache.set(file,fs.readFileSync(file,'utf8'));return cache.get(file)}
function chunkFor(file){const match=/chunk:\s*([^)]+)/.exec(load(file).split('\n',1)[0]);if(!match)throw Error('missing recovered chunk: '+file);return match[1]}
function indexFor(file){
 if(!indexes.has(file)){
  const source=fs.readFileSync(file,'utf8'),index=JSON.parse(source),groups=new Map()
  for(const module of index.modules)if(module.canonical){const counts=new Map();for(const item of module.exports)counts.set(item.name,(counts.get(item.name)??0)+1);groups.set(String(module.id),counts)}
  indexes.set(file,{groups,sha256:digest(source)})
 }
 return indexes.get(file)
}

function expressionOwner(source,raw,exportName){
 const endPattern=new RegExp('\\],\\s*'+raw+'\\s*\\)','g'),matches=[]
 for(const match of source.matchAll(endPattern)){
  let start=source.lastIndexOf('e.s([',match.index),attempts=0
  while(start>=0&&attempts++<8&&match.index-start<1000000){
   const fragment=source.slice(start,match.index+match[0].length)
   try{
    const call=parser.parseExpression(fragment,{plugins:['jsx','typescript']})
    if(call.type==='CallExpression'&&call.callee.type==='MemberExpression'&&call.callee.object.name==='e'&&call.callee.property.name==='s'&&call.arguments[1]?.type==='NumericLiteral'&&String(call.arguments[1].value)===raw&&call.arguments[0]?.type==='ArrayExpression'){
     const entries=call.arguments[0].elements
     for(let i=0;i<entries.length;i++)if(entries[i]?.type==='StringLiteral'&&entries[i].value===exportName){
      let value=entries[i+1];if(value?.type==='NumericLiteral'&&value.value===0)value=entries[i+2]
      if(value?.type==='ArrowFunctionExpression'&&value.body?.type==='Identifier')value=value.body
      const code=value?fragment.slice(value.start,value.end):''
      matches.push({expression:code,symbol:value?.type==='Identifier'?value.name:null,line:source.slice(0,start).split('\n').length})
     }
     break
    }
   }catch{/* Try an earlier enclosing registration; never guess an owner. */}
   start=source.lastIndexOf('e.s([',start-1)
  }
 }
 return matches
}
for(const input of inputs){
 const refData=JSON.parse(fs.readFileSync(input,'utf8'))
 for(const ref of refData.references){
  if(!['direct-export','ambiguous-grouped-export'].includes(ref.resolution))continue
  const raw=String(ref.module??''),canonical=String(ref.canonical_module??''),exportName=ref.export_name??ref.export,file=ref.file??ref.target_file
  if(!raw||!canonical||!exportName||!file)continue
  const chunk=chunkFor(file),indexFile=path.join(recovery,'index6',chunk+'.json'),index=indexFor(indexFile),group=index.groups.get(canonical)
  if(!group)continue
  const count=group.get(exportName)??0
  if(count<=1)continue
  const key=raw+':'+exportName,record=records.get(key)??{raw_module:raw,canonical_module:canonical,export_name:exportName,group_export_count:count,recovered_file:file,recovered_sha256:digest(load(file)),chunk,index_file:indexFile,index_sha256:index.sha256,sources:[]}
  record.sources.push({input,from:ref.source_node??ref.symbol,tag:ref.tag??ref.symbol})
  records.set(key,record)
 }
}
for(const record of records.values()){
 const chunkFile=path.join(recovery,'decompiled/chunks',record.chunk),source=load(chunkFile),matches=expressionOwner(source,record.raw_module,record.export_name)
 record.chunk_file=chunkFile;record.chunk_sha256=digest(source);record.registrations=matches
 record.resolution=matches.length===1&&matches[0].symbol?'explicit-registration':matches.length?'ambiguous-registration':'registration-not-found'
 if(record.resolution==='explicit-registration'){
  const symbol=matches[0].symbol,recovered=load(record.recovered_file),declaration=new RegExp('^(?:export\\s+)?(?:let|var|const|function|class)\\s+'+symbol.replace(/[$]/g,'\\$&')+'(?:\\b|(?=\\s*=))','gm'),decl=[...recovered.matchAll(declaration)]
  record.recovered_symbol=symbol;record.declaration_lines=decl.map(m=>recovered.slice(0,m.index).split('\n').length)
  if(decl.length!==1)record.resolution='ambiguous-recovered-binding'
 }
}
const items=[...records.values()].sort((a,b)=>a.canonical_module.localeCompare(b.canonical_module)||a.raw_module.localeCompare(b.raw_module))
fs.writeFileSync(output,JSON.stringify({method:'Check repeated export names in index6; map original module IDs only through a unique explicit decompiled e.s registration and unique recovered local declaration. This does not prove runtime reachability.',inputs:Object.fromEntries(inputs.map(file=>[file,digest(load(file))])),records:items},null,2)+'\n')
const rows=['# 合并模块导出归属审计','','恢复文件可能把多个模块的同名导出合并；只有原始模块号的注册和本地声明都唯一时，才能定位到相应符号。未解析项不得沿用同名的首个导出。','', '| 原模块 | 合并文件与导出 | 原始注册 | 恢复声明 | 状态 |','| --- | --- | --- | --- | --- |']
for(const r of items){const registration=r.registrations.length===1?'['+r.registrations[0].expression+']('+r.chunk_file+':'+r.registrations[0].line+')':String(r.registrations.length)+' 个';const local=r.declaration_lines?.length===1?'['+r.recovered_symbol+']('+r.recovered_file+':'+r.declaration_lines[0]+')':'—';rows.push('| '+r.raw_module+' | '+r.canonical_module+':'+r.export_name+'（'+r.group_export_count+' 同名） | '+registration+' | '+local+' | '+r.resolution+' |')}
fs.writeFileSync(table,rows.join('\n')+'\n')
console.log(JSON.stringify({grouped_export_references:items.reduce((n,r)=>n+r.sources.length,0),unique_raw_exports:items.length,explicit:items.filter(r=>r.resolution==='explicit-registration').length,unresolved:items.filter(r=>r.resolution!=='explicit-registration').length}))
