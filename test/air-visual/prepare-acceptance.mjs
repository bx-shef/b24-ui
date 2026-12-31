// Prepare only a fresh local fixture. No install, credentials, running server or writes to a user's app.
import { copyFileSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = fileURLToPath(new URL('.', import.meta.url))
const root = mkdtempSync(join(tmpdir(), 'air-acceptance-'))
const write = (file, text) => writeFileSync(join(root, file), text, { flag: 'wx' })
const read = file => readFileSync(join(here, file), 'utf8')
for (const file of ['App.vue', 'Contact.vue', 'Fields.vue']) {
  copyFileSync(join(here, 'sequence', file), join(root, file))
}
write('main.js', read('main.js').replace('router.push(\'/\')', 'router.push(location.pathname + location.search)'))
const source = read('sequence/Editor.vue')
const start = '    <div class="flex gap-2">'
if (!source.includes(start)) throw new Error('Check the Editor fixture before adding the audit scenario')
write('Editor.vue', source.replace('<script setup>', `<script setup>
const audit = new URLSearchParams(location.search).get('audit') === '1'`).replace(start, `    <div class="relative flex gap-2">
      <span v-if="audit" class="absolute left-4 top-0 z-10 rounded-lg bg-amber-100 p-1.5 text-amber-950 sm:hidden">Черновик</span>`))
write('index.html', '<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="icon" href="data:,"><title>Клиенты</title><div id="app"></div><script type="module" src="/main.js"></script></html>\n')
write('style.css', '@import "tailwindcss" theme(static) source(none);\n@import "@bxshefby/b24ui-nuxt";\n@source "./*.vue";\n')
write('vite.config.mjs', `import { sourcePicker } from './.agents/skills/b24-ui-design-review/scripts/picker.mjs'
import vue from '@vitejs/plugin-vue'
import ui from '@bxshefby/b24ui-nuxt/vite'
export default { plugins: [sourcePicker(), vue(), ui({ dts: false })] }
`)
write('.gitignore', 'node_modules/\ndist/\n')
write('package.json', JSON.stringify({
  name: 'air-acceptance',
  private: true,
  type: 'module',
  scripts: { dev: 'vite --host 127.0.0.1 --port 5192 --strictPort', build: 'vite build', preview: 'vite preview --host 127.0.0.1 --port 5193 --strictPort' },
  dependencies: {
    '@bxshefby/b24ui-nuxt': '3.2.0',
    '@bxshefby/icons-json': '0.7.2',
    '@iconify/vue': '5.0.6',
    '@vitejs/plugin-vue': '6.0.11',
    'playwright-core': '1.56.1',
    'tailwindcss': '4.3.5',
    'vite': '8.3.8',
    'vue': '3.5.46',
    'vue-router': '5.5.1'
  }
}, null, 2) + '\n')
console.log(root)
