import * as React from 'react'
import * as ReactJsxRuntime from 'react/jsx-runtime'
import * as ReactDom from 'react-dom'
import * as ReactDomClient from 'react-dom/client'
import * as Cordis from '@deepseek-ai/cordis'
import * as Store from '@deepseek-ai/dsh-client-store'
import * as Slots from '@deepseek-ai/dsh-client-ui-slots'
import * as Modules from '@deepseek-ai/dsh-client-modules/client'
import { Button, Input, Modal, Switch, Menu, MarkdownText, CodeBlock } from '@deepseek-ai/dsh-client-ui-primitives'
import { clampSizes } from '@deepseek-ai/dsh-client-ui-dockkit'
import { bootClient } from '@deepseek-ai/dsh-client-web/src/boot-client.ts'
import { mountClient } from '@deepseek-ai/dsh-client-web/src/mount.ts'
import { installIconSprite,type IconReplacements } from '@deepseek-ai/dsh-client-ui-theme/src/client/icon-sprite.ts'
import type {
  ClientModuleLoaderTarget,
  WebBootGraph,
  ClientBundleRegistration,
} from '@deepseek-ai/dsh-client-modules/client'
import type {} from './framework/ui-face'
import { assertGraphDependencies } from './framework/graph'
import '@deepseek-ai/dsh-client-ui-theme/src/styles/shiki.css'
import './theme.css'

// This standalone upstream installer consumes only icon replacements. The
// optional full ui-theme plugin owns the complete theme/change contract.
declare module '@deepseek-ai/cordis' {
  interface Events { 'theme/change'(snapshot:{active:{icons?:IconReplacements}}):void }
}

declare global {
  interface Window {
    __ModuleLoader__: ClientModuleLoaderTarget
    __TEAM_APP__?: { ready: boolean; plugins: string[]; dispose(): Promise<void> }
  }
}
const loadScript = (url: string) => new Promise<void>((resolve, reject) => {
  const script = document.createElement('script')
  script.src = url
  script.onload = () => { script.remove(); resolve() }
  script.onerror = () => { script.remove(); reject(new Error('Plugin bundle failed: ' + url)) }
  document.head.append(script)
})
async function start(): Promise<void> {
  const root = document.getElementById('root')!
  let ctx: Cordis.Context | undefined
  try {
    const response = await fetch('./boot-graph.json')
    if (!response.ok) throw new Error('Boot graph unavailable: ' + response.status)
    const graph = await response.json() as WebBootGraph
    assertGraphDependencies(Modules.parseBootManifest(graph).modules)
    const target: ClientModuleLoaderTarget = {
      mode: 'queue', pendingQueue: [],
      load(row: ClientBundleRegistration) { target.pendingQueue.push(row) },
      create(options) { return Modules.createClientModuleSystem(target, { id: '@deepseek-ai/dsh-client-modules', exports: Modules }, options) },
    }
    window.__ModuleLoader__ = target
    const modules = target.create({ boot: graph, loadBundle: loadScript, staticModules: {
      react: React, 'react/jsx-runtime': ReactJsxRuntime, 'react-dom': ReactDom, 'react-dom/client': ReactDomClient,
      '@deepseek-ai/cordis': Cordis, '@deepseek-ai/dsh-client-store': Store, '@deepseek-ai/dsh-client-ui-slots': Slots,
      '@deepseek-ai/dsh-client-ui-primitives': { Button, Input, Modal, Switch, Menu, MarkdownText, CodeBlock },
      '@deepseek-ai/dsh-client-ui-dockkit': { clampSizes },
    } })
    ctx = new Cordis.Context()
    // The product uses DSH primitives without the full ui-theme plugin; their
    // <use> icons still require the upstream sprite and its context cleanup.
    installIconSprite(ctx, undefined)
    await bootClient({ ctx, modules, manifest: modules.manifest })
    if (!ctx.team || !ctx.teamView || !ctx.teamNavigation) throw new Error('Required team services did not activate')
    await mountClient(ctx, root)
    const context = ctx
    window.__TEAM_APP__ = { ready: true, plugins: graph.entries.map(row => row.id), dispose: async () => {
      window.__TEAM_APP__!.ready = false
      await context.fiber.dispose()
    } }
    window.addEventListener('pagehide', () => { void window.__TEAM_APP__?.dispose() }, { once: true })
  } catch (error) {
    await ctx?.fiber.dispose()
    root.replaceChildren()
    const box = document.createElement('div')
    box.className = 'boot-error'
    box.setAttribute('role', 'alert')
    box.textContent = '启动失败：' + (error instanceof Error ? error.message : String(error))
    root.append(box)
    console.error(error)
  }
}
void start()

