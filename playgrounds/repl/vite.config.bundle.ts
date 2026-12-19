import { resolve } from 'node:path'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import bitrix24UIPluginVite from '@bxshefby/b24ui-nuxt/vite'
import { vueOverrides } from './vue-overrides'

export default defineConfig({
  plugins: [
    vueOverrides(),
    vue(),
    bitrix24UIPluginVite({
      ...{ content: true, prose: true },
      router: false,
      autoImport: false,
      components: false
    })
  ],
  publicDir: false,
  build: {
    lib: {
      entry: {
        'bitrix24-b24ui': resolve(__dirname, 'src/entry.ts'),
        'bitrix24-b24ui.ai-sdk': resolve(__dirname, 'src/ai-sdk.ts'),
        'bitrix24-b24ui.locale': resolve(__dirname, '../../src/runtime/locale/index.ts')
      },
      formats: ['es'],
      fileName: (_format, entryName) => `${entryName}.js`
    },
    outDir: resolve(__dirname, 'public'),
    emptyOutDir: false,
    cssCodeSplit: false,
    rollupOptions: {
      external: ['vue'],
      output: {
        globals: {
          vue: 'Vue'
        },
        assetFileNames: 'bitrix24-b24ui.[ext]',
        chunkFileNames: 'bitrix24-b24ui.[hash].js'
      }
    }
  }
})
