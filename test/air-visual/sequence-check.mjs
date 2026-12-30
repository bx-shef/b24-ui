import { randomBytes } from 'node:crypto'
import { spawn } from 'node:child_process'
import { mkdtempSync, readdirSync, symlinkSync, writeFileSync, copyFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { testEditor } from './edit-vscode.mjs'
import { run } from './sequence-case.mjs'

process.env.B24_PICK_SESSION = randomBytes(16).toString('hex')
const root = mkdtempSync(join(tmpdir(), 'sequence-'))
console.log(root)
const path = file => join(root, file)
const write = (file, text) => writeFileSync(path(file), text)
const deps = resolve('playgrounds/vue/node_modules')
symlinkSync(deps, path('node_modules'), 'dir')
copyFileSync('skills/b24-ui-design-review/scripts/picker.mjs', path('picker.mjs'))
write('package.json', '{"private":true,"type":"module"}')
write('style.css', '@import "tailwindcss" theme(static) source(none);\n@import "@bxshefby/b24ui-nuxt";\n@source "./*.vue";')
write('vite.config.mjs', `import { sourcePicker } from './picker.mjs'
import vue from '@vitejs/plugin-vue'
import ui from '@bxshefby/b24ui-nuxt/vite'
export default { cacheDir: '.vite', server:{fs:{allow:[process.cwd(),${JSON.stringify(process.cwd())}]}},plugins:[sourcePicker(), vue(), ui({dts:false})] }`)
write('index.html', '<meta name="viewport" content="width=device-width, initial-scale=1"><div id="app"></div><script type="module" src="/main.js"></script>')
copyFileSync('test/air-visual/main.js', path('main.js'))
const dir = 'test/air-visual/sequence'
const files = readdirSync(dir).filter(f => f.endsWith('.vue'))
const reset = () => files.forEach(file => copyFileSync(join(dir, file), path(file)))
reset()
const url = 'http://127.0.0.1:4899'
const dev = spawn(join(deps, '.bin/vite'), ['--host', '127.0.0.1', '--port', '4899', '--strictPort'], { cwd: root, stdio: 'inherit' })
try {
  for (let i = 0; i < 100; i++) {
    if (dev.exitCode !== null) throw new Error('Vite stopped')
    if (await fetch(url).then(r => r.ok, () => false)) break
    await delay(250)
  }
  if (process.env.VSCODE_BIN) testEditor(root, url, new URL('./sequence-case.mjs', import.meta.url).href, 300000)
  else await run(null, root, url)
} finally {
  dev.kill()
}
