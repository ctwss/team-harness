// Browser regression input only; the application does not import this fixture.
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import path from 'node:path'
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..')
const require=createRequire(path.join(root,'apps/desktop/package.json'))
const result=await require('esbuild').build({entryPoints:[path.join(root,'scripts/fixtures/legacy-showcases/index.ts')],bundle:true,write:false,format:'esm',platform:'node',target:'node24'})
const fixture=await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].text).toString('base64'))
process.stdout.write(JSON.stringify({text:fixture.demoTaskAnswer()}))
