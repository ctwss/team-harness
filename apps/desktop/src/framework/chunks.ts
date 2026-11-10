/**
 * On-demand client chunks. The plugin build inlines dynamic imports, so heavy libraries
 * (PDF, syntax highlighting) are emitted as standalone ES modules whose hashed URLs the
 * build injects here. Loading is cached per URL; a missing entry fails loudly.
 */
declare const __TEAM_CHUNK_URLS__: Record<string, string>

const urls: Record<string, string> = typeof __TEAM_CHUNK_URLS__ === 'undefined' ? {} : __TEAM_CHUNK_URLS__
const pending = new Map<string, Promise<unknown>>()

export function loadChunk<T>(name: string): Promise<T> {
 const relative = urls[name]
 if (!relative) return Promise.reject(new Error('unknown client chunk: ' + name))
 // Resolve against the document, not the plugin script: the same chunk URL must work
 // regardless of how the loader mounted the script.
 const url = new URL(relative, document.baseURI).href
 let promise = pending.get(url) as Promise<T> | undefined
 if (!promise) {
  promise = (import(/* @vite-ignore */ url) as Promise<T>).catch((error: unknown) => {
   // A transient network failure must not disable the feature until reload.
   pending.delete(url)
   throw error
  })
  pending.set(url, promise)
 }
 return promise
}
