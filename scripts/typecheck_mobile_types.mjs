#!/usr/bin/env node
/**
 * Full mobile type check through pinned vue-tsc.
 *
 * HBuilder ships the Vue compiler and uni-app type packages for this checkout, but their absolute
 * location depends on the machine. Generate a machine-local tsconfig for this run instead of
 * committing absolute paths, then remove it again.
 */
import fs from 'node:fs/promises'
import { existsSync } from 'node:fs'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const mobile = path.join(root, 'apps/mobile')
const plugins = process.env.UNI_HBUILDERX_PLUGINS ?? '/opt/HBuilderX/plugins'
const uni = path.join(plugins, 'uniapp-cli-vite/node_modules')
const types = path.join(uni, '@dcloudio/types')
const nodeTypes = path.join(root, 'apps/desktop/node_modules/@types')
const vue = path.join(uni, 'vue')
if (!existsSync(types)) throw new Error(`uni-app types not found: ${types}`)
if (!existsSync(nodeTypes)) throw new Error(`Node types not found: ${nodeTypes}`)
if (!existsSync(vue)) throw new Error(`Vue types not found: ${vue}`)

const generated = path.join(mobile, '.tsconfig.mobile-types.generated.json')
const config = {
  compilerOptions: {
    target: 'ES2022',
    module: 'ESNext',
    moduleResolution: 'Bundler',
    strict: true,
    noImplicitAny: true,
    noUnusedLocals: true,
    noUnusedParameters: true,
    noEmit: true,
    skipLibCheck: true,
    esModuleInterop: true,
    allowImportingTsExtensions: true,
    allowArbitraryExtensions: true,
    types: ['uni-app', 'node'],
    typeRoots: [types, nodeTypes],
    paths: {
      vue: [vue],
      'vue/*': [path.join(vue, '*')],
    },
  },
  include: [
    'env.d.ts',
    'components/**/*',
    'composables/**/*',
    'pages/**/*',
    'App.uvue',
    'main.ts',
    'model.ts',
    '../packages/demo/**/*.ts',
  ],
}
await fs.writeFile(generated, JSON.stringify(config, null, 2))
try {
  const command = process.platform === 'win32' ? 'npm.cmd' : 'npm'
  const result = spawnSync(command, ['exec', '--yes', '--package', 'vue-tsc@3.3.14', '--', 'vue-tsc', '--noEmit', '-p', generated], {
    cwd: root,
    stdio: 'inherit',
  })
  if (result.status !== 0) process.exit(result.status ?? 1)
  console.log('PASS mobile Vue type check (vue-tsc 3.3.14)')
} finally {
  await fs.rm(generated, { force: true })
}
