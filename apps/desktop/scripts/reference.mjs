import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'

export const project = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
export const reference = path.resolve(project, '../../../../../references/upstream/deepseek-ai/deepseek-harness')
export const revision = '22ddee3792402c3e70ec5f86a63c3e3e895a2f60'
export const requireProject = createRequire(path.join(project, 'package.json'))
export const markdownDependencies=Object.keys(JSON.parse(fs.readFileSync(path.resolve(project,'../../package.json'),'utf8')).dependencies)

/** Resolve only explicit source faces from the pinned local checkout. */
export const packages = new Map()
for (const group of ['vendor', 'packages']) {
  const parent = path.join(reference, group)
  for (const entry of fs.readdirSync(parent, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue
    const dirs =
      group === 'vendor'
        ? [entry.name]
        : fs.readdirSync(path.join(parent, entry.name)).map((name) => `${entry.name}/${name}`)
    for (const dir of dirs) {
      const location = path.join(parent, dir)
      const manifest = path.join(location, 'package.json')
      if (fs.existsSync(manifest))
        packages.set(JSON.parse(fs.readFileSync(manifest, 'utf8')).name, location)
    }
  }
}

export function checkReference() {
  const head = execFileSync('git', ['-C', reference, 'rev-parse', 'HEAD'], {
    encoding: 'utf8',
  }).trim()
  const changes = execFileSync(
    'git',
    ['-C', reference, 'status', '--porcelain', '--untracked-files=no'],
    { encoding: 'utf8' },
  ).trim()
  if (head !== revision || changes)
    throw new Error(`Harness checkout must be clean at ${revision}; current revision: ${head}`)
}

export const platformFaces = {
  '@deepseek-ai/dsh-client-ui-primitives': path.join(project, 'src/framework/primitives.ts'),
  '@deepseek-ai/dsh-client-ui-dockkit': path.join(project, 'src/framework/dockkit.ts'),
}

export function sourcePath(specifier) {
  if (platformFaces[specifier]) return platformFaces[specifier]
  const parts = specifier.split('/')
  const name = parts.slice(0, 2).join('/')
  const directory = packages.get(name)
  if (!directory) return undefined
  const tail = parts.slice(2).join('/')
  if (tail.startsWith('src/')) return path.join(directory, tail)
  if (tail === 'client') return path.join(directory, 'src/client/index.ts')
  if (!tail) return path.join(directory, 'src/index.ts')
  throw new Error(`Unmapped reference face: ${specifier}`)
}

export function resolveSource() {
  return {
    name: 'pinned-harness-source',
    setup(build) {
      build.onResolve({ filter: /^pdfjs-dist\/build\/pdf\.worker\.min\.mjs\?url$/ }, () => ({
        path: requireProject.resolve('pdfjs-dist/build/pdf.worker.min.mjs'),
        namespace: 'pdf-worker-url',
      }))
      build.onLoad({ filter: /.*/, namespace: 'pdf-worker-url' }, args => ({
        contents: fs.readFileSync(args.path),
        loader: 'file',
      }))
      build.onResolve({ filter: /^[^./]/ }, (args) =>
        build.initialOptions.external?.includes(args.path)
          ? { path: args.path, external: true }
          : undefined,
      )
      build.onResolve({ filter: /^@deepseek-ai\// }, (args) => {
        const target = sourcePath(args.path)
        return target ? { path: target } : undefined
      })
      build.onResolve({ filter: /^node:module$/ }, () => ({
        path: path.join(reference, 'apps/web/src/node-module-stub.ts'),
      }))
      build.onResolve({ filter: /^[^./]/ }, async (args) => {
        // Relative CSS assets and package-private imports belong to the importer.
        if (args.kind === 'url-token' || args.path.startsWith('#')) return undefined
        if (args.path.startsWith('@deepseek-ai/')) return undefined
        if (args.pluginData?.resolveFromProject) return undefined
        // Keep a single dependency tree while honoring import/require and browser exports.
        const resolved = await build.resolve(args.path, {
          kind: args.kind,
          resolveDir: project,
          pluginData: { resolveFromProject: true },
        })
        return { ...resolved, pluginData: undefined }
      })
    },
  }
}

export const browserDefines = {
  'process.versions.node': '"0.0.0"',
  'process.execArgv': '[]',
  'process.env.CORDIS_SHARED': 'undefined',
  'process.env.NODE_ENV': '"production"',
}

