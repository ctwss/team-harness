// The mobile bundle rewrites CSS tag selectors (`button`, `input`, `label`, `textarea`) to uni-app
// custom elements (`uni-button`, ...). Templates that keep native elements — the `:is="'button'"`
// pattern used to preserve DOM semantics — then stop matching those rules. This step appends a copy
// of every affected rule with the native tag so both markup styles are styled, and prints how many
// rules were rescued.
import fs from 'node:fs/promises'
import path from 'node:path'

const directory = process.argv[2]
if (!directory) {
  console.error('usage: node scripts/mobile_tag_shim.mjs <assets-dir>')
  process.exit(1)
}
const TAG = /uni-(button|input|label|textarea|select)/
const files = (await fs.readdir(directory)).filter((name) => name.endsWith('.css'))
let rescued = 0
for (const name of files) {
  const file = path.join(directory, name)
  const css = await fs.readFile(file, 'utf8')
  if (css.includes('/* native-element shim */')) continue
  const extra = []
  for (const match of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const selector = match[1].trim()
    if (!TAG.test(selector)) continue
    const parts = selector.split(',')
    const plain = []
    for (const part of parts) {
      const trimmed = part.trim()
      if (!/uni-(button|input|label|textarea|select)/.test(trimmed)) continue
      plain.push(trimmed.replace(/uni-(button|input|label|textarea|select)/g, (_, tag) => tag))
    }
    if (!plain.length) continue
    extra.push(plain.join(',') + '{' + match[2] + '}')
    rescued += plain.length
  }
  if (extra.length) await fs.writeFile(file, css + '\n/* native-element shim */\n\n' + extra.join('\n\n') + '\n')
}
console.log('native tag shim: ' + rescued + ' selector(s) restored in ' + files.length + ' stylesheet(s)')
