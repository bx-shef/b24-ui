import { resolve } from 'node:path'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { icons as bx24 } from '@bxshefby/icons-json'
import bitrix24UIPluginVite from '@bxshefby/b24ui-nuxt/vite'
import { vueOverrides } from './vue-overrides'

const shareIcon = bx24.icons['outline-share']
if (!shareIcon) throw new Error('The bx24 collection is missing outline-share')

export default defineConfig({
  // Сборка лежит на /play/ сайта документации (deploy/docs/Dockerfile) под любым NUXT_PUBLIC_BASE_URL,
  // поэтому пути ресурсов относительные: путь сайта в сборку не вшивается.
  base: process.env.NODE_ENV === 'production' ? './' : '/',
  define: {
    __REPL_SHARE_ICON__: JSON.stringify({ width: bx24.width, height: bx24.height, ...shareIcon })
  },
  plugins: [
    vueOverrides(),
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
