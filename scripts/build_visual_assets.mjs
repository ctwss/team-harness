import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createHash } from 'node:crypto'
import { iconPaths } from '../packages/demo/icons.ts'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const desktopOnly = process.argv.includes('--desktop-only')
const targets = ['apps/desktop/public/visual', ...(desktopOnly ? [] : ['apps/mobile/static/visual'])]
const source = path.join(root, 'packages/demo/visual')
const manifest = JSON.parse(await fs.readFile(path.join(source, 'asset-sources.json'), 'utf8'))
for (const asset of manifest.assets) {
  const bytes = await fs.readFile(path.join(source, asset.file))
  if (createHash('sha256').update(bytes).digest('hex') !== asset.sha256) {
    throw new Error('Visual reference asset checksum changed: ' + asset.file)
  }
}
for (const directory of targets) {
  const target = path.join(root, directory)
  await fs.rm(target, { recursive: true, force: true })
  await fs.cp(source, target, { recursive: true })
}
const design = JSON.parse(await fs.readFile(path.join(source, 'design.json'), 'utf8'))
let css = '/* Generated from design.json by build_visual_assets.mjs. */\n'
for (const [theme, values] of Object.entries(design.themes)) {
 const selector = theme === 'light' ? ':root,.screen' : ':root[data-theme=dark],.screen.dark'
 css += selector + '{color-scheme:' + theme + ';' + Object.entries(values).map(([key,value])=>'--'+key+':'+value+';').join('') + '}\n'
}
css += ':root{--th-font:'+design.font+';--th-brand-font:'+(design.brandFont??design.font)+';--th-duration-fast:'+design.motion.control+';--th-duration:'+design.motion.panel+';--th-ease:'+design.motion.easing+'}\n'
css += ':root{' + Object.entries(design.motion).filter(([,value])=>typeof value === 'number').map(([key,value])=>'--th-motion-'+key.replace(/[A-Z]/g,letter=>'-'+letter.toLowerCase())+':'+value+'ms;').join('') + '--th-process-ease:cubic-bezier('+design.motion.processEase.join(',')+')}\n'
// Reference-name aliases: recovered components use names like --text-primary, this delivery uses
// short semantic names. Emitting `--reference: var(--ours)` lets a port copy declarations verbatim
// while still following the active theme; imports are verbatim copies for tokens with no equivalent.
const aliasFixture = JSON.parse(await fs.readFile(path.join(root, 'scripts/fixtures/token-aliases.json'), 'utf8'))
const aliasNames = Object.keys(aliasFixture.aliases).sort()
css += ':root{' + aliasNames.map((name) => name + ':var(--' + aliasFixture.aliases[name] + ');').join('') + '}\n'
for (const [theme, values] of Object.entries(design.themes)) {
 const selector = theme === 'light' ? ':root,.screen' : ':root[data-theme=dark],.screen.dark'
 const imported = Object.entries(aliasFixture.imports).map(([name, pair]) => name + ':' + (pair[theme] ?? pair.light) + ';').join('')
 if (imported) css += selector + '{' + imported + '}\n'
}
const existing = await fs.readFile(path.join(source,'visual.css'),'utf8')
css += existing.slice(existing.indexOf('.th-typing'))
await fs.writeFile(path.join(source,'visual.css'),css)
for (const directory of targets) {
 await fs.writeFile(path.join(root,directory,'visual.css'),css)
}
if (!desktopOnly) for (const [theme, values] of Object.entries(design.themes)) {
 const tones={primary:values.text,secondary:values.secondary,tertiary:values.muted,'on-accent':values['on-accent'],success:values.success,error:values.error,warning:values.warning}
 for(const [tone,color] of Object.entries(tones)) {
  const directory=path.join(root,'apps/mobile/static/icons',theme,tone)
  await fs.mkdir(directory,{recursive:true})
  for(const [name,geometry] of Object.entries(iconPaths)) {
   const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="'+color+'" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="'+geometry+'"/></svg>\n'
   await fs.writeFile(path.join(directory,name+'.svg'),svg)
  }
 }
}
console.log('PASS shared visual assets: system font, SVG registry, theme variants, local art and animation checksums')
