import ts from 'typescript'
import fs from 'node:fs'
import path from 'node:path'
import {
  project,
  packages,
  reference,
  checkReference,
  requireProject,
  platformFaces,
  markdownDependencies,
} from './reference.mjs'
checkReference()
const paths = {}
for (const [name, directory] of packages) {
  paths[name] = [path.join(directory, 'src/index.ts')]
  paths[`${name}/client`] = [path.join(directory, 'src/client/index.ts')]
  paths[`${name}/src/*`] = [path.join(directory, 'src/*')]
}
for (const [name, file] of Object.entries(platformFaces)) paths[name] = [file]
paths.react = [
  path.join(path.dirname(requireProject.resolve('@types/react/package.json')), 'index.d.ts'),
]
paths['react/*'] = [
  path.join(
    path.dirname(
      path.join(path.dirname(requireProject.resolve('@types/react/package.json')), 'index.d.ts'),
    ),
    '*',
  ),
]
paths['react-dom'] = [
  path.join(path.dirname(requireProject.resolve('@types/react-dom/package.json')), 'index.d.ts'),
]
paths['react-dom/*'] = [
  path.join(
    path.dirname(
      path.join(
        path.dirname(requireProject.resolve('@types/react-dom/package.json')),
        'index.d.ts',
      ),
    ),
    '*',
  ),
]
paths['use-sync-external-store/*'] = [
  path.join(
    path.dirname(
      path.join(
        path.dirname(requireProject.resolve('@types/use-sync-external-store/package.json')),
        'index.d.ts',
      ),
    ),
    '*',
  ),
]
for (const name of ['zustand', 'immer', 'clsx', '@standard-schema/spec']) {
  const d = path.join(project, 'node_modules', name)
  paths[name] = [d]
  paths[`${name}/*`] = [path.join(d, '*')]
}
// Reference source resolves its dependencies through this delivery's pinned
// runtime, just as the two bundlers do. Never mutate the reference checkout.
for(const name of markdownDependencies){
 if(name === 'react' || name === 'react-dom' || name.startsWith('@types/')) continue
 paths[name]=[path.resolve(project,'../../node_modules',name)]
 paths[name+'/*']=[path.resolve(project,'../../node_modules',name,'*')]
}
paths.mdast=[path.resolve(project,'../../node_modules/@types/mdast/index.d.ts')]
paths.katex=[path.resolve(project,'../../node_modules/@types/katex/index.d.ts')]
const options = {
  strict: true,
  noEmit: true,
  skipLibCheck: true,
  target: ts.ScriptTarget.ES2022,
  module: ts.ModuleKind.ESNext,
  moduleResolution: ts.ModuleResolutionKind.Bundler,
  jsx: ts.JsxEmit.ReactJSX,
  resolveJsonModule: true,
  allowImportingTsExtensions: true,
  esModuleInterop: true,
  types: ['node', 'react', 'react-dom'],
  paths,
  lib: ['lib.es2022.d.ts', 'lib.dom.d.ts', 'lib.dom.iterable.d.ts'],
}
const shared = path.resolve(project, '../../packages/demo')
const files = [...ts.sys.readDirectory(path.join(project, 'src'), ['.ts', '.tsx'], undefined, undefined), ...ts.sys.readDirectory(shared, ['.ts'], undefined, undefined)]
const compilerHost=ts.createCompilerHost(options)
compilerHost.resolveModuleNames=(names,containingFile)=>names.map(name=>{
 const direct=ts.resolveModuleName(name,containingFile,options,compilerHost).resolvedModule
 if(direct||name.startsWith('.')||name.startsWith('/'))return direct
 return ts.resolveModuleName(name,path.join(project,'src','__reference_dependencies__.ts'),options,compilerHost).resolvedModule
})
const program = ts.createProgram(files, options,compilerHost)
const diagnostics = ts.getPreEmitDiagnostics(program)
const owned = diagnostics.filter(
  (d) => !d.file || d.file.fileName.startsWith(path.join(project, 'src')) || d.file.fileName.startsWith(shared),
)
const external = diagnostics.filter((d) => d.file?.fileName.startsWith(reference))
const host = {
  getCanonicalFileName: (f) => f,
  getCurrentDirectory: () => project,
  getNewLine: () => '\n',
}
fs.mkdirSync(path.join(project, 'reports'), { recursive: true })
fs.writeFileSync(
  path.join(project, 'reports/reference-types.log'),
  ts.formatDiagnostics(external, host),
)
if (owned.length) {
  console.error(ts.formatDiagnostics(owned, host))
  process.exit(1)
}
console.log(
  `PASS: strict types for ${files.length} delivery sources. Unchanged reference diagnostics (${external.length}) recorded separately; upstream project is not typechecked by this delivery.`,
)

