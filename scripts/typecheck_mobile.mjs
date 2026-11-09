#!/usr/bin/env node
/**
 * Validate every mobile single-file component with the same Vue compiler used by the Web build.
 * This is a syntax/template gate, not a replacement for the desktop TypeScript program: it catches
 * malformed SFCs, script compilation errors and template compilation failures in .vue/.uvue files.
 */
import fs from 'node:fs/promises'
import path from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const mobile = path.join(root, 'apps/mobile')
const compilerRoot = process.env.UNI_HBUILDERX_PLUGINS ?? '/opt/HBuilderX/plugins'
const requireCompiler = createRequire(path.join(compilerRoot, 'uniapp-cli-vite/package.json'))
const { parse, compileScript, compileTemplate } = requireCompiler('@vue/compiler-sfc')

async function files(directory) {
  const out = []
  for (const entry of await fs.readdir(directory, { withFileTypes: true })) {
    const full = path.join(directory, entry.name)
    if (entry.isDirectory() && entry.name !== 'unpackage') out.push(...await files(full))
    else if (entry.isFile() && /\.(vue|uvue)$/.test(entry.name)) out.push(full)
  }
  return out
}

const all = []
for (const directory of ['components', 'pages']) all.push(...await files(path.join(mobile, directory)))
all.push(path.join(mobile, 'App.uvue'))

const failures = []
for (const file of all) {
  const source = await fs.readFile(file, 'utf8')
  const relative = path.relative(root, file)
  const { descriptor, errors } = parse(source, { filename: file })
  if (errors.length) {
    failures.push(...errors.map((error) => `${relative}: ${error.message}`))
    continue
  }
  // HBuilder compiles these SFCs with the project's TypeScript preset even though many blocks do
  // not carry an explicit lang attribute. Tell the Vue compiler the same thing.
  for (const block of [descriptor.script, descriptor.scriptSetup]) if (block) block.lang = block.lang ?? 'ts'
  if (descriptor.script || descriptor.scriptSetup) {
    try {
      compileScript(descriptor, { id: relative.replace(/\W/g, '_') })
    } catch (error) {
      failures.push(`${relative}: script: ${error.message}`)
    }
  }
  if (descriptor.template) {
    const result = compileTemplate({
      source: descriptor.template.content,
      filename: file,
      id: relative.replace(/\W/g, '_'),
      compilerOptions: { mode: 'module', hoistStatic: false },
    })
    failures.push(...result.errors.map((error) => `${relative}: template: ${error.message}`))
  }
}

if (failures.length) {
  console.error(`FAIL mobile SFC compilation (${failures.length} error(s))`)
  for (const failure of failures.slice(0, 80)) console.error('  ' + failure)
  process.exit(1)
}
console.log(`PASS mobile SFC compilation: ${all.length} component(s) parse, scripts and templates compile`)
