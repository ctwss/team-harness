import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import assert from 'node:assert/strict'
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..')
const require=createRequire(path.join(root,'apps/desktop/package.json'))
const {build}=require('esbuild')
const result=await build({entryPoints:[path.join(root,'scripts/test_model.ts')],bundle:true,write:false,format:'esm',platform:'node',target:'node24'})
try { await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].text).toString('base64')) } catch(error) { console.error(String(error.stack??error).replace(/data:text\/javascript;base64,[^\s)]+/g,'[bundled test]')); process.exitCode=1 }


// Check the emitted runtime graph: type-only references do not count as dependencies.
const graph=await build({absWorkingDir:root,entryPoints:['packages/demo/model.ts'],bundle:true,write:false,metafile:true,format:'esm',platform:'node'})
const inputs=graph.metafile.inputs
assert.ok(!Object.keys(inputs).some(file=>file.startsWith('scripts/fixtures/')), 'historical test data must not enter the application runtime graph')
assert.ok(!Object.keys(inputs).some(file=>/packages\/demo\/(browser\/|conversation\/(presentation|slides-view|structured-slide-render|structured-chart)|conversation-panels)/.test(file) || /node_modules\/echarts\//.test(file)), 'the business model must not depend on browser, conversation presentation or chart rendering')
const visiting=new Set(),visited=new Set()
function visit(file){
 assert.ok(!visiting.has(file),'runtime dependency cycle at '+file)
 if(visited.has(file))return
 visiting.add(file)
 for(const dependency of inputs[file]?.imports??[])if(!dependency.external)visit(dependency.path)
 visiting.delete(file);visited.add(file)
}
visit('packages/demo/model.ts')
console.log('PASS model runtime dependency graph: no cycles or browser/presentation dependencies')
