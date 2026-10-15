import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..')
const require=createRequire(path.join(root,'apps/desktop/package.json'))
const {build}=require('esbuild')
const result=await build({entryPoints:[path.join(root,'scripts/test_model.ts')],bundle:true,write:false,format:'esm',platform:'node',target:'node24'})
await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].text).toString('base64'))

