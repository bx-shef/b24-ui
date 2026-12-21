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
    files: { 'App.vue': '<template><B24Button label="Сохранить" /></template>' },
    async check(frame) {
      await frame.getByRole('button', { name: 'Сохранить' }).waitFor()
    }
  }
]

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium' })
try {
  for (const project of projects) {
    const url = new URL(process.env.PLAY_URL || 'http://localhost:4173/play/')
    url.hash = deflateSync(JSON.stringify(project.files), { level: 9 }).toString('base64')
    const lengths = [url.href.length]
    for (let pass = 0; pass < 2; pass++) {
      const page = await browser.newPage()
      page.setDefaultTimeout(20000)
      try {
        await page.goto(url.href, { waitUntil: 'domcontentloaded' })
        await project.check(page.frameLocator('iframe').first())
        ok(!await page.locator('.msg.err').first().isVisible())
        url.hash = new URL(page.url()).hash
        const actual = JSON.parse(inflateSync(Buffer.from(url.hash.slice(1), 'base64')).toString())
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
