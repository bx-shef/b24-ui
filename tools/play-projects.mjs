// Smoke test for REPL links. Point PLAY_URL at the built playground or the public /play/ URL.
import { deflateSync, inflateSync } from 'node:zlib'
import { deepStrictEqual, ok } from 'node:assert/strict'
import { chromium } from 'playwright-core'

const projects = [
  {
    name: 'editor',
    files: {
      'App.vue': `<script setup>
import Toolbar from './Toolbar.vue'
import { ref } from 'vue'
const value = ref('<p>Черновик</p>')
</script>
<template>
  <B24Editor v-slot="{ editor }" v-model="value" content-type="html">
    <Toolbar :editor="editor" />
  </B24Editor>
</template>`,
      'Toolbar.vue': `<script setup>
defineProps(['editor'])
</script>
<template>
  <B24EditorToolbar :editor="editor" :items="[[{ kind: 'mark', mark: 'bold', icon: 'i-bx24-outline-bold' }]]" />
</template>`
    },
    async check(frame) {
      const editor = frame.locator('[contenteditable=true]').first()
      await editor.getByText('Черновик').waitFor()
      await editor.press('Control+a')
      await frame.locator('button').first().click()
      await editor.locator('strong').filter({ hasText: 'Черновик' }).waitFor()
    }
  },
  {
    name: 'table',
    files: {
      'App.vue': `<script setup lang="ts">
import { rows } from './rows.ts'
</script>
<template><B24Table :data="rows" /></template>`,
      'rows.ts': 'export const rows: { name: string }[] = [{ name: \'Север\' }, { name: \'Юг\' }]'
    },
    async check(frame) {
      for (const name of ['Север', 'Юг']) await frame.getByRole('cell', { name }).waitFor()
    }
  },
  {
    name: 'single',
    // First Button link in the public documentation before project support.
    hash: 'eNqrVnIsKNArK01VslKyKUnNLchJLEm1i8lTULBxMjJxKi0pyc+zuzDrwt4L+y7sv7DrwgYbfYR4TJ6NPlyPUi0AcMgekg==',
    files: { 'App.vue': '<template>\n  <B24Button>Кнопка</B24Button>\n</template>' },
    async check(frame) {
      await frame.getByRole('button', { name: 'Кнопка' }).waitFor()
    }
  }
]

const browser = await chromium.launch({ chromiumSandbox: true, executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium' })
try {
  for (const project of projects) {
    const url = new URL(process.env.PLAY_URL || 'http://localhost:4173/play/')
    url.hash = project.hash || deflateSync(JSON.stringify(project.files), { level: 9 }).toString('base64')
    const lengths = [url.href.length]
    for (let pass = 0; pass < 2; pass++) {
      const page = await browser.newPage()
      page.setDefaultTimeout(20000)
      try {
        await page.goto(url.href, { waitUntil: 'domcontentloaded' })
        const frame = page.frameLocator('iframe').first()
        await project.check(frame)
        const editor = page.locator('.CodeMirror').first()
        deepStrictEqual((await editor.evaluate(el => el.CodeMirror.getValue())).trim(), project.files['App.vue'])
        if (pass === 0) {
          const previous = new URL(page.url()).hash
          project.files['App.vue'] = project.files['App.vue'].replace('</template>', '<p>Проверка ссылки</p></template>')
          await editor.evaluate((el, value) => el.CodeMirror.setValue(value), project.files['App.vue'])
          await page.waitForFunction(hash => location.hash !== hash, previous)
        }
        await frame.getByText('Проверка ссылки', { exact: true }).waitFor()
        ok(!await page.locator('.msg.err').first().isVisible())
        url.hash = new URL(page.url()).hash
        const actual = JSON.parse(inflateSync(Buffer.from(url.hash.slice(1), 'base64'), { maxOutputLength: 64 * 1024 }).toString())
        const sources = Object.keys(actual).filter(key => !['tsconfig.json', 'import-map.json', '_version', '_tsVersion'].includes(key))
        deepStrictEqual(sources.sort(), Object.keys(project.files).sort())
        for (const [file, code] of Object.entries(project.files)) deepStrictEqual(actual[file]?.trim(), code.trim())
        lengths.push(url.href.length)
      } finally {
        await page.close()
      }
    }
    console.log(project.name, lengths)
  }
} finally {
  await browser.close()
}
