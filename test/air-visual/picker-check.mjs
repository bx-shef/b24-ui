import assert from 'node:assert/strict'
import { randomBytes, createHash } from 'node:crypto'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, symlinkSync, writeFileSync, copyFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { chromium } from 'playwright-core'
import { pickButton, guardNavigation } from '../../skills/b24-ui-design-review/scripts/picker.mjs'

const editing = process.argv.includes('--edit')
const session = randomBytes(16).toString('hex')
process.env.B24_PICK_SESSION = session
const kind = process.argv[2]
assert(['vue', 'nuxt'].includes(kind))
const nuxt = kind === 'nuxt'
const port = nuxt ? 4876 : 4875
const url = 'http://127.0.0.1:' + port
const results = tmpdir()
const root = mkdtempSync(join(results, 'picker-' + kind + '-'))
console.log(root)
const path = file => join(root, file)
const write = (file, text) => writeFileSync(path(file), text)
const read = file => readFileSync(path(file), 'utf8')
const deps = resolve('playgrounds/' + kind + '/node_modules')
mkdirSync(path('node_modules'))
for (const name of readdirSync(deps).filter(name => !name.startsWith('.'))) {
  symlinkSync(join(deps, name), path('node_modules/' + name), 'dir')
}
if (nuxt) symlinkSync(resolve('node_modules/vue'), path('node_modules/vue'), 'dir')
const bin = join(deps, '.bin', nuxt ? 'nuxt' : 'vite')
copyFileSync('skills/b24-ui-design-review/scripts/picker.mjs', path('picker.mjs'))
write('package.json', '{"private":true,"type":"module"}')
mkdirSync(path('app'))
write('app/app.vue', `<script setup>
import { ref } from 'vue'
import Detail from './Detail.vue'
import Repeated from './Repeated.vue'
import Inherited from './Inherited.vue'
const count = ref(0)
const title = 'Переменная'
</script>
<template>
  <B24App>
    <main>
      <h1>Проверка выбора</h1>
      <B24Button label="Сохранить" @click="count++" />
      <Detail @save="count++" />
      <B24Button :label="title" />
      <B24Button v-for="n in 2" :key="n" label="Список" />
      <B24Button label="Пример"><span>Слот</span></B24Button>
      <Repeated /><Repeated />
      <Inherited :label="title" />
      <output>{{ count }}</output>
    </main>
  </B24App>
</template>
<style>
main { display:grid; gap:12px; width:min(300px,90%); margin:30px auto }
</style>`)
if (editing) write('app/app.vue', (await import('./edit-check.mjs')).form)
write('app/Detail.vue', `<script setup>
defineEmits(['save'])
</script>
<template>
  <section>📌
    <B24Button
      label="Сохранить"
      @click="$emit('save')" />
  </section>
</template>`.replaceAll('\n', '\r\n'))
write('app/Inherited.vue', '<template><template v-if="true"><B24Button label="Переменная" /></template></template>')
write('app/Repeated.vue', '<template><B24Button label="Копия" /></template>')
write('style.css', '@import "tailwindcss" theme(static) source(none);\n@import "@bxshefby/b24ui-nuxt";\n@source "./app";')
if (nuxt) {
  write('nuxt.config.ts', `import { nuxtSourcePicker } from './picker.mjs'
export default defineNuxtConfig({
  modules: ['@bxshefby/b24ui-nuxt', nuxtSourcePicker], devtools: { enabled: false },
  css: ['~~/style.css'],
  compatibilityDate: '2025-07-15', telemetry: false,
  vite: {server:{fs:{allow:[process.cwd(),${JSON.stringify(process.cwd())}]}}},
})`)
} else {
  write('vite.config.mjs', `import { sourcePicker } from './picker.mjs'
import vue from '@vitejs/plugin-vue'
import ui from '@bxshefby/b24ui-nuxt/vite'
export default {server:{fs:{allow:[process.cwd(),${JSON.stringify(process.cwd())}]}},plugins:[sourcePicker(), vue(), ui({dts:false})]}`)
  write('index.html', '<link rel="icon" href="data:,"><meta name="viewport" content="width=device-width, initial-scale=1"><div id="app"></div><script type="module" src="/main.js"></script>')
  write('main.js', readFileSync('test/air-visual/main.js', 'utf8').replace('./App.vue', './app/app.vue'))
}

const options = { cwd: root, stdio: 'inherit', env: { ...process.env, NUXT_TELEMETRY_DISABLED: '1', HOST: '127.0.0.1' } }
const dev = spawn(bin, [...nuxt ? ['dev', '--no-fork'] : [], '--host', '127.0.0.1', '--port', String(port)], options)
let browser
const originals = ['app/app.vue', 'app/Detail.vue', 'app/Repeated.vue', 'app/Inherited.vue'].map(file => [file, read(file)])
const evidence = []
try {
  browser = await chromium.launch({ executablePath: process.env.CHROME_PATH })
  for (let i = 0; i < 150; i++) {
    if (dev.exitCode !== null) throw new Error('dev server failed')
    const ready = await fetch(url, { signal: AbortSignal.timeout(5000) }).then(async r => r.ok && (!nuxt || (await r.text()).includes('<main'))).catch(() => false)
    if (ready) break
    if (i === 149) throw new Error('Dev server did not become ready')
    await delay(500)
  }
  for (const mobile of [false, true]) {
    const page = await browser.newPage({ viewport: mobile ? { width: 390, height: 844 } : { width: 1280, height: 832 }, hasTouch: mobile, isMobile: mobile })
    page.on('pageerror', e => console.error(e.message))
    if (!editing) await guardNavigation(page)
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 })
    await page.waitForFunction(() => document.querySelector('main output') && document.querySelector('#__nuxt,#app')?.__vue_app__, null, { timeout: 50000 })
    await page.evaluate(() => document.fonts.ready.then(() => true))
    const buttons = page.locator('main button')
    if (editing) {
      const { checkEdit } = await import('./edit-check.mjs')
      evidence.push(await checkEdit({ root, page, mobile, path, read, write, pick }))
      continue
    }
    console.log('buttons', await buttons.count(), 'markers', await page.locator('[data-b24-pick]').count())
    assert.equal(await buttons.count(), 9)
    const output = page.locator('main output')
    await buttons.first().click()
    assert.equal(await output.textContent(), '0')
    async function pick(index, controls = buttons, expected = '0') {
      await controls.nth(index).scrollIntoViewIfNeeded()
      const box = await controls.nth(index).boundingBox()
      const pending = pickButton(page, { root, timeout: 8000 })
      await page.getByText('Выберите кнопку', { exact: false }).waitFor()
      const xy = [box.x + box.width / 2, box.y + box.height / 2]
      if (!editing && index === 1) {
        if (!mobile) await page.mouse.move(...xy)
        await page.screenshot({ path: path(mobile ? 'phone.png' : 'desktop.png') })
      }
      if (mobile) await page.touchscreen.tap(...xy)
      else await page.mouse.click(...xy)
      const result = await pending
      assert.equal(await page.locator('main output').textContent(), expected)
      return result
    }
    const first = await pick(0)
    const second = await pick(1)
    console.log({ first, second })
    assert.equal(first.file, 'app/app.vue')
    assert.equal(second.file, 'app/Detail.vue')
    for (const entry of [first, second]) {
      const source = read(entry.file)
      assert.equal(source.slice(entry.start, entry.end), '"Сохранить"')
      assert.equal(entry.revision, createHash('sha256').update(source).digest('hex'))
      assert.equal(entry.start, source.indexOf('"Сохранить"'))
    }
    assert.equal(second.line, 7)
    assert.equal(second.column, 13)
    const refusals = []
    for (const index of [2, 3, 5, 6, 8]) refusals.push((await pick(index)).reason)
    assert.deepEqual(refusals, ['dynamic', 'v-for', 'slot', 'multiple-instances', 'overridden-label'])
    assert.equal((await pickButton(page, { root, timeout: 50 })).reason, 'timeout')
    const cancel = pickButton(page, { root })
    await page.getByText('Выберите кнопку', { exact: false }).waitFor()
    await page.keyboard.press('Escape')
    assert.equal((await cancel).reason, 'cancelled')
    if (mobile) await buttons.nth(1).tap()
    else await buttons.nth(1).click()
    assert.equal(await output.textContent(), '1')
    evidence.push({ mobile, first, second, refusals, afterSelection: 0, afterOrdinaryClick: 1 })
    await page.close()
  }
  if (editing && process.env.VSCODE_BIN) (await import('./edit-vscode.mjs')).testEditor(root, url)
} finally {
  dev.kill('SIGTERM')
  await browser?.close()
}
for (const [file, original] of originals) assert.equal(read(file), original)
write('report.json', JSON.stringify(evidence, null, 2))
const build = spawn(bin, ['build'], options)
assert.equal((await once(build, 'exit'))[0], 0)
let count = 0
const out = path(nuxt ? '.output' : 'dist')
for (const f of readdirSync(out, { recursive: true, withFileTypes: true })) {
  if (!f.isFile() || !/\.(?:html|[cm]?js|css|map|json)$/.test(f.name)) continue
  count++
  const code = readFileSync(join(f.parentPath, f.name), 'utf8')
  for (const part of ['data-b24-pick', 'Выберите кнопку · Esc', session, root]) assert(!code.includes(part), f.name + ' leaked ' + part.slice(0, 12))
}
assert(count > 0)
console.log('OK', kind, count, 'production files')
