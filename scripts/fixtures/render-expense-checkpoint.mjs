// Builds the test fixture without importing it into either production client.
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import path from 'node:path'
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..')
const require=createRequire(path.join(root,'apps/desktop/package.json'))
const result=await require('esbuild').build({entryPoints:[path.join(root,'scripts/fixtures/expense-checkpoint.ts')],bundle:true,write:false,format:'esm',platform:'node',target:'node24'})
const fixture=await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].text).toString('base64'))
const [turn,phase,event]=process.argv.slice(2)
try{process.stdout.write(JSON.stringify(turn==='--catalog'?fixture.expenseCheckpointCatalog():await fixture.expenseCheckpoint({turn,phase,event})))}catch(error){console.error(error.message);process.exitCode=1}
