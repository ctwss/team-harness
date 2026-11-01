import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { sourcePath, requireProject, browserDefines, reference,markdownDependencies } from './scripts/reference.mjs'

export default defineConfig({
  base: './',
  plugins: [
    react(),
    {
      name: 'harness-source-faces',
      enforce: 'pre',
      resolveId(id) {
        if (id.startsWith('@deepseek-ai/')) return sourcePath(id)
        if (id === 'node:module') return `${reference}/apps/web/src/node-module-stub.ts`
        if(markdownDependencies.some(name=>id===name||id.startsWith(name+'/'))){
          const query=id.indexOf('?')
          return query<0?requireProject.resolve(id):requireProject.resolve(id.slice(0,query))+id.slice(query)
        }
        if (/^(react(?:\/.*)?|react-dom(?:\/.*)?|zustand(?:\/.*)?|immer|clsx)$/.test(id))
          return requireProject.resolve(id)
      },
    },
  ],
  define: browserDefines,
  resolve: { dedupe: ['react', 'react-dom', 'zustand', 'immer'] },
  server: { host: '0.0.0.0', port: 3004, strictPort: true, fs: { allow: ['.', reference] } },
  build: { target: 'es2022' },
})

