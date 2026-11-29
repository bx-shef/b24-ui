import { resolve } from 'node:path'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import bitrix24UIPluginVite from '@bxshefby/b24ui-nuxt/vite'
import { vueOverrides } from './vue-overrides'

export default defineConfig({
  // Сборка лежит на /play/ сайта документации (deploy/docs/Dockerfile) под любым NUXT_PUBLIC_BASE_URL,
  // поэтому пути ресурсов относительные: путь сайта в сборку не вшивается.
  base: process.env.NODE_ENV === 'production' ? './' : '/',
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
