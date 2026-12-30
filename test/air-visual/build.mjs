import { createRequire } from 'node:module'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import vue from '@vitejs/plugin-vue'
import ui from '@bxshefby/b24ui-nuxt/vite'

// Use the Vue playground's locked Vite version without adding another dependency.
const requireVue = createRequire(new URL('../../playgrounds/vue/package.json', import.meta.url))
const { build } = requireVue('vite')
export const root = fileURLToPath(new URL('.', import.meta.url))

export async function bundle(local, examples = false, fixture) {
  const filename = examples ? 'cases/Examples.vue' : local ? 'Local.vue' : 'Confirmation.vue'
  if (fixture && !['Before', 'After', 'Restricted'].includes(fixture)) throw new Error('Unknown fixture')
  const result = await build({
    root,
    configFile: false,
    envDir: false,
    publicDir: false,
    logLevel: 'warn',
    plugins: [vue(), ui({ dts: false, colorModeInitialValue: 'light' })],
    resolve: {
      alias: { '#air-example': join(root, fixture ? `cycle/${fixture}.vue` : filename) },
      dedupe: ['vue', 'vue-router']
    },
    build: { write: false, target: 'esnext', reportCompressedSize: false }
  })
  const assets = new Map()
  for (const file of result.output) {
    assets.set('/' + file.fileName, file.type === 'chunk' ? file.code : Buffer.from(file.source))
  }
  return assets
}
