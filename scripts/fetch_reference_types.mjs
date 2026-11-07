#!/usr/bin/env node
/**
 * Fetch the published type declarations for packages the read-only DSH checkout ships as source
 * only. The checkout has no `node_modules` and no `lib/` build output, so its `package.json`
 * `types` entries point at files that do not exist; TypeScript then falls back to non-strict
 * `src/*.ts` and reports strictness diagnostics that belong to upstream, not to this delivery.
 *
 * The published tarballs carry the exact `.d.ts` files for the pinned versions, so fetching them
 * keeps the delivery typecheck faithful instead of loosening it. Only declarations are extracted;
 * nothing from the cache is bundled or shipped.
 *
 *   node scripts/fetch_reference_types.mjs [--check]
 */
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { execFileSync } from 'node:child_process'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const reference = path.resolve(root, '../../../references/upstream/deepseek-ai/deepseek-harness')
const cache = path.join(root, '.reference-types')
const lockPath = path.join(root, 'reference-types.lock.json')
// Only packages that actually produce reference diagnostics are pulled, so the delivery keeps
// resolving every other package from the checkout source it was written against.
const TARGETS = [
  { name: '@deepseek-ai/cordis', directory: 'vendor/cordis' },
  { name: '@deepseek-ai/cordis-plugin-loader', directory: 'vendor/loader' },
  { name: 'mime', version: '4.1.2' },
]

const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf8'))
const safe = (name) => name.replace(/^@/, '').replace('/', '__')

async function resolveVersion(target) {
  if (target.version) return target.version
  const manifest = readJson(path.join(reference, target.directory, 'package.json'))
  if (manifest.name !== target.name) throw new Error(`checkout manifest mismatch for ${target.name}`)
  return manifest.version
}

async function fetchMeta(name, version) {
  const url = `https://registry.npmjs.org/${name.replace('/', '%2F')}/${version}`
  const response = await fetch(url)
  if (!response.ok) throw new Error(`registry ${name}@${version}: HTTP ${response.status}`)
  const meta = await response.json()
  return { tarball: meta.dist.tarball, integrity: meta.dist.integrity }
}

async function download(url, integrity) {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`tarball ${url}: HTTP ${response.status}`)
  const bytes = Buffer.from(await response.arrayBuffer())
  const [algorithm, expected] = integrity.split('-', 2)
  const actual = createHash(algorithm).update(bytes).digest('base64')
  if (actual !== expected) throw new Error(`integrity mismatch for ${url}`)
  return bytes
}

function extractDeclarations(tarball, destination) {
  fs.mkdirSync(destination, { recursive: true })
  const list = execFileSync('tar', ['-tzf', '-'], { input: tarball, encoding: 'utf8' })
  const wanted = list.split('\n').filter((entry) => entry.endsWith('.d.ts'))
  if (!wanted.length) throw new Error('tarball carries no declarations')
  execFileSync('tar', ['-xzf', '-', '-C', destination, ...wanted], { input: tarball })
  return wanted.map((entry) => entry.replace(/^package\//, ''))
}

async function main() {
  const check = process.argv.includes('--check')
  const lock = fs.existsSync(lockPath) ? readJson(lockPath) : { schema: 1, packages: {} }
  const next = { schema: 1, note: 'Pinned published type declarations for packages the read-only checkout ships as source only.', packages: {} }
  let changed = false
  for (const target of TARGETS) {
    const version = await resolveVersion(target)
    if (check && !lock.packages[target.name]) {
      console.error(`${target.name}: not in ${path.basename(lockPath)}; run node scripts/fetch_reference_types.mjs`)
      process.exit(1)
    }
    const pinned = lock.packages[target.name]
    if (check) {
      if (pinned.version !== version) {
        console.error(`${target.name}: checkout wants ${version}, lock has ${pinned.version}`)
        process.exit(1)
      }
      next.packages[target.name] = pinned
      continue
    }
    const meta = await fetchMeta(target.name, version)
    const destination = path.join(cache, safe(target.name))
    const files = extractDeclarations(await download(meta.tarball, meta.integrity), destination)
    next.packages[target.name] = { version, integrity: meta.integrity, files: files.length, directory: safe(target.name) }
    if (!pinned || pinned.integrity !== meta.integrity) changed = true
  }
  if (check) {
    console.log(`PASS reference types: ${Object.keys(next.packages).length} pinned package(s) match the checkout`)
    return
  }
  fs.mkdirSync(cache, { recursive: true })
  fs.writeFileSync(lockPath, JSON.stringify(next, null, 1) + '\n')
  console.log(`PASS fetched reference types for ${Object.keys(next.packages).length} package(s) into ${path.relative(root, cache)}${changed ? ' (updated)' : ''}`)
  for (const [name, entry] of Object.entries(next.packages)) console.log(`  ${name}@${entry.version} · ${entry.files} declaration file(s)`)
}

main().catch((error) => {
  console.error('reference type fetch failed: ' + error.message)
  process.exit(1)
})
