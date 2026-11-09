#!/usr/bin/env node
/**
 * Small project lint for the styles that materially hurt review and bundling quality.
 * This is intentionally narrower than ESLint: it rejects explicit any, debug output, and
 * build-blocking tab indentation while leaving the project's dense line style untouched.
 */
import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const roots = [
  'apps/desktop/src',
  'apps/mobile/components',
  'apps/mobile/composables',
  'apps/mobile/pages',
  'packages/demo',
]
const extensions = new Set(['.ts', '.tsx', '.vue', '.uvue'])
const patterns = [
  { name: 'explicit any', pattern: /:\s*any\b|<\s*any\s*>|\bas any\b/ },
  { name: 'console.log', pattern: /console\.log\s*\(/ },
  { name: 'debugger', pattern: /\bdebugger\b/ },
  { name: 'tab indentation', pattern: /^\t+/m },
]

async function collect(directory, output = []) {
  for (const entry of await fs.readdir(directory, { withFileTypes: true })) {
    const full = path.join(directory, entry.name)
    if (entry.isDirectory()) output.push(...await collect(full, output))
    else if (entry.isFile() && extensions.has(path.extname(entry.name))) output.push(full)
  }
  return output
}

const failures = []
for (const relative of roots) {
  const files = await collect(path.join(root, relative))
  for (const file of files) {
    const source = await fs.readFile(file, 'utf8')
    for (const { name, pattern } of patterns) {
      if (pattern.test(source)) failures.push(`${path.relative(root, file)}: ${name}`)
    }
  }
}

if (failures.length) {
  console.error(`FAIL style lint (${failures.length} finding(s))`)
  for (const failure of failures.slice(0, 80)) console.error(`  ${failure}`)
  process.exit(1)
}
console.log('PASS style lint: no explicit any, debug output, debugger or tab indentation in frontend sources')
