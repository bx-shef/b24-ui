import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import ui from '@bxshefby/b24ui-nuxt/vite'
export default defineConfig({
  plugins: [vue(), ui({ dts: false, colorModeInitialValue: 'light' })],
  resolve: { dedupe: ['vue', 'vue-router'] },
  cacheDir: '.vite',
})
