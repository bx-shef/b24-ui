import { readFileSync, existsSync } from 'node:fs'
import { createRequire } from 'node:module'
import { libraryPlugin } from './type-libraries'
import { resolve } from 'node:path'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { icons as bx24 } from '@bxshefby/icons-json'
import bitrix24UIPluginVite from '@bxshefby/b24ui-nuxt/vite'
import { vueOverrides } from './vue-overrides'
import { isolatePreview } from './preview-isolation'
import { nativeExpressions } from './native-expressions'

// Only follow artifacts referenced by the current library build. public/
// can also contain unrelated bundles and stale chunks after a local rebuild.
function guestAssets() {
  const files = new Set(['bitrix24-b24ui.js'])
  for (const file of files) {
    const path = resolve(__dirname, 'public', file)
    if (!existsSync(path)) continue
    for (const match of readFileSync(path, 'utf8').matchAll(/["']\.\/(bitrix24-b24ui\.[\w-]+\.js)["']/g)) files.add(match[1]!)
  }
  return [...files]
}

const runtime = readFileSync(createRequire(import.meta.url).resolve('vue/dist/vue.runtime.esm-browser.prod.js'))
const filename = 'bitrix24-b24ui.vue.js'

const replIcons = Object.fromEntries([
  'outline-copy', 'outline-circle-check', 'outline-microphone-on', 'outline-stop-l', 'outline-share', 'outline-ai-stars', 'outline-close-chat', 'outline-trashcan', 'outline-complete-task-list'
].map((name) => {
  const icon = bx24.icons[name]
  if (!icon) throw new Error(`The bx24 collection is missing ${name}`)
  return [name, { width: bx24.width, height: bx24.height, ...icon }]
}))

export default defineConfig({
  // Сборка лежит на /play/ сайта документации (deploy/docs/Dockerfile) под любым NUXT_PUBLIC_BASE_URL,
  // поэтому пути ресурсов относительные: путь сайта в сборку не вшивается.
  base: process.env.NODE_ENV === 'production' ? './' : '/',
  define: {
    __REPL_ICONS__: JSON.stringify(replIcons),
    __GUEST_ASSETS__: JSON.stringify(guestAssets())
  },
  worker: { plugins: () => [libraryPlugin()] },
  plugins: [
    {
      name: 'play:guest-runtime',
      generateBundle() {
        this.emitFile({ type: 'asset', fileName: filename, source: runtime })
      },
      configureServer(server) {
        server.middlewares.use((req, res, next) => {
          if (req.url !== '/' + filename) return next()
          res.setHeader('Access-Control-Allow-Origin', '*')
          res.setHeader('Content-Type', 'text/javascript')
          res.end(runtime)
        })
      }
    },
    libraryPlugin(),
    vueOverrides(),
    isolatePreview(),
    nativeExpressions(),
    vue(),
    bitrix24UIPluginVite({
      router: false,
      autoImport: {
        imports: ['vue']
      }
    })
  ],
  optimizeDeps: {
    exclude: ['@vue/repl']
  },
  build: {
    outDir: resolve(__dirname, 'dist')
  }
})
