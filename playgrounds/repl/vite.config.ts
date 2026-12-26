import { libraryPlugin } from './type-libraries'
import { resolve } from 'node:path'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { icons as bx24 } from '@bxshefby/icons-json'
import bitrix24UIPluginVite from '@bxshefby/b24ui-nuxt/vite'
import { vueOverrides } from './vue-overrides'
import { isolatePreview } from './preview-isolation'
import { nativeExpressions } from './native-expressions'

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
    __REPL_ICONS__: JSON.stringify(replIcons)
  },
  worker: { plugins: () => [libraryPlugin()] },
  plugins: [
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
