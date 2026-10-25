import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'

const requireCompiler=createRequire(resolve(process.env.UNI_HBUILDERX_PLUGINS??'/opt/HBuilderX/plugins','uniapp-cli-vite/package.json'))
const {default:uni}=requireCompiler('@dcloudio/vite-plugin-uni')
const projectDir=fileURLToPath(new URL('.',import.meta.url))

export default {
 plugins:[uni(),{
  name:'harness-web-chunk-names',
  // HBuilder's relative-directory names begin with "..-" for shared modules;
  // those names become bare dynamic imports instead of browser-relative URLs.
  outputOptions(output){return {...output,chunkFileNames:'assets/[name]-[hash].js',manualChunks(id){
   // Page files only declare the existing Workspace and route props. Keeping
   // them with the entry avoids an async module task after every cold menu
   // navigation; document rendering and other heavy features stay lazy.
   if(id===resolve(projectDir,'main.ts')||/^pages\/[^/]+\/index\.uvue$/.test(id.replace(projectDir, '')))return 'workspace-entry'
  }}},
 }],
}
