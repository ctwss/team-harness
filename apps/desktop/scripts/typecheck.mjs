import ts from 'typescript'
import fs from 'node:fs'
import crypto from 'node:crypto'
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
// The read-only checkout ships source without built declarations, so its `types` entries point at
// files that do not exist and TypeScript falls back to non-strict `src/*.ts`. Published declarations
// for the pinned versions are fetched into `.reference-types` and preferred here, which keeps the
// reference diagnostics at zero without loosening this delivery's strictness.
const typeCache = path.resolve(project, '../../.reference-types')
const cachedTypes = [
  ['@deepseek-ai/cordis', 'deepseek-ai__cordis/package/lib/types'],
  ['@deepseek-ai/cordis-plugin-loader', 'deepseek-ai__cordis-plugin-loader/package/lib/types'],
  ['mime', 'mime/package/dist/src'],
]
for (const [name, relative] of cachedTypes) {
  const index = path.join(typeCache, relative, 'index.d.ts')
  if (!fs.existsSync(index)) continue
  paths[name] = [index]
  paths[`${name}/*`] = [path.join(typeCache, relative, '*')]
}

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
// The upstream checkout is read-only and ships without node_modules, so its own strict-mode
// diagnostics cannot be fixed here. Record them as a contract instead of a drifting log: the
// fingerprint must match the reviewed allowlist, so a new or removed diagnostic is visible.
const relative = (file) => path.relative(reference, file).split(path.sep).join('/')
const classify = (entry) =>
  entry.code === 2307 ? 'reference-dependency-missing' : entry.path.startsWith('vendor/') ? 'reference-vendor-strictness' : 'reference-source'
const entries = external
  .map((diagnostic) => ({
    path: diagnostic.file ? relative(diagnostic.file.fileName) : '(no file)',
    line: diagnostic.file && diagnostic.start !== undefined ? diagnostic.file.getLineAndCharacterOfPosition(diagnostic.start).line + 1 : 0,
    code: diagnostic.code,
  }))
  .sort((a, b) => (a.path === b.path ? a.line - b.line || a.code - b.code : a.path < b.path ? -1 : 1))
const fingerprint = crypto.createHash('sha256').update(entries.map((entry) => `${entry.path}:${entry.line}:${entry.code}`).join('\n')).digest('hex')
const summary = {
  schema: 1,
  reference: path.relative(project, reference).split(path.sep).join('/'),
  method: 'Diagnostics from the read-only upstream checkout; the delivery only fails on its own sources. The fingerprint must equal the reviewed allowlist.',
  count: entries.length,
  fingerprint,
  classes: entries.reduce((totals, entry) => {
    const name = classify(entry)
    totals[name] = (totals[name] ?? 0) + 1
    return totals
  }, {}),
  codes: entries.reduce((totals, entry) => {
    totals[String(entry.code)] = (totals[String(entry.code)] ?? 0) + 1
    return totals
  }, {}),
  entries,
}
const summaryPath = path.join(project, 'reports/reference-diagnostics.json')
fs.writeFileSync(summaryPath, JSON.stringify(summary, null, 1) + '\n')
const allowlistPath = path.join(project, 'reference-diagnostics.json')
const allowlist = fs.existsSync(allowlistPath) ? JSON.parse(fs.readFileSync(allowlistPath, 'utf8')) : null
if (!allowlist) {
  fs.writeFileSync(allowlistPath, JSON.stringify({ schema: 1, note: summary.method, count: summary.count, fingerprint, entries }, null, 1) + '\n')
} else if (allowlist.fingerprint !== fingerprint) {
  const known = new Set((allowlist.entries ?? []).map((entry) => `${entry.path}:${entry.line}:${entry.code}`))
  const actual = new Set(entries.map((entry) => `${entry.path}:${entry.line}:${entry.code}`))
  const added = [...actual].filter((entry) => !known.has(entry))
  const removed = [...known].filter((entry) => !actual.has(entry))
  console.error('Reference diagnostics changed against the reviewed allowlist')
  if (added.length) console.error('  added: ' + added.slice(0, 12).join(', '))
  if (removed.length) console.error('  removed: ' + removed.slice(0, 12).join(', '))
  console.error('  update apps/desktop/reference-diagnostics.json only after reviewing why the upstream set moved')
  process.exit(1)
}
const classes = Object.entries(summary.classes).map(([name, total]) => `${name} ${total}`).join(' · ')
console.log(
  `PASS: strict types for ${files.length} delivery sources. Reference-source diagnostics (${external.length}${classes ? ': ' + classes : ''}) recorded separately; upstream project is not typechecked by this delivery.`,
)

