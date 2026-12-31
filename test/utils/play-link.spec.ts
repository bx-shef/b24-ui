import { deflateSync } from 'node:zlib'
import { expect, it } from 'vitest'
import dealsSource from '../../playgrounds/repl/src/deals.vue.txt?raw'
import { readPlayLink, maxLinkLength, writePlayLink } from '../../playgrounds/repl/src/playLink'

const zipped = (source: string) => '#' + deflateSync(source, { level: 9 }).toString('base64')
const files = { 'App.vue': '<template title="Кафе">☕</template>', 'rows.ts': 'export default []' }
const original = JSON.stringify(files)
const plain = '#' + Buffer.from(original).toString('base64')

it('keeps the original text, ignoring legacy compiler settings before REPL initialization', async () => {
  expect(await readPlayLink('')).toBe('')
  expect(await readPlayLink(plain)).toBe(plain)
  expect(await readPlayLink(zipped(JSON.stringify({ ...files, 'tsconfig.json': '{}', '_version': 'old', '_tsVersion': 'old' })))).toBe(plain)
})

it.each([
  '{"App.vue":"a","App.vue":"b"}',
  String.raw`{"App.vue":"a","App\u002evue":"b"}`,
  '{"App.vue":"a","APP.vue":"b"}',
  '{"App.vue":"a","import-map.json":"{}"}',
  '{"App.vue":"a","../rows.ts":"b"}',
  '{"App.vue":"a","hidden.vue":{}}',
  '{"App.vue":"a","__proto__":"b"}',
  '{"App.vue":"a","_version":false}',
  '[]',
  'null'
])('rejects ambiguous or unsupported input %s', async (source) => {
  await expect(readPlayLink(zipped(source))).rejects.toThrow()
})

it('bounds input, decoded bytes and individual UTF-8 files', async () => {
  await expect(readPlayLink('#' + 'A'.repeat(maxLinkLength))).rejects.toThrow()
  await expect(readPlayLink(zipped(' '.repeat(64000) + original))).rejects.toThrow()
  await expect(readPlayLink(zipped(JSON.stringify({ 'App.vue': 'я'.repeat(10001) })))).rejects.toThrow()
  await expect(readPlayLink(zipped(original).slice(0, -6))).rejects.toThrow()
  await expect(readPlayLink('#/w==')).rejects.toThrow()
})

it('normalizes one legacy source root before checking duplicate file names', async () => {
  expect(await readPlayLink(zipped(original.replace('App.vue', 'src/App.vue')))).toBe(plain)
  await expect(readPlayLink(zipped('{"App.vue":"a","src/App.vue":"b"}'))).rejects.toThrow()
})

it('keeps the full document at the limit on reload without generated metadata', async () => {
  const entries = [['App.vue', '<template>' + 'x'.repeat(19979) + '</template>'], ['rows.ts', '']]
  const free = 32000 - JSON.stringify(['b24-play/1', entries]).length
  entries[1]![1] = 'y'.repeat(free)
  const project = Object.fromEntries(entries)
  const hash = writePlayLink(project)
  const saved = JSON.parse(Buffer.from((await readPlayLink(hash)).slice(1), 'base64').toString())
  expect(saved).toEqual(project)
  expect(writePlayLink(saved)).toBe(hash)
  expect(() => writePlayLink({ ...project, 'rows.ts': 'y'.repeat(free + 1) })).toThrow()
})

it.each([
  'import "../missing.ts"', 'import "./Missing.vue"', 'export * from "https://example.invalid/lib"',
  'import "constructor"', 'import "reka-ui"', 'import "vue/dist/vue.js"', 'import("./rows.ts")',
  'import type { X } from "//example.invalid"', 'type T = import("external").T'
])('checks even unused files on opening and sharing (%s)', async (source) => {
  const map = { ...files, 'extra.ts': source }
  await expect(readPlayLink(zipped(JSON.stringify(map)))).rejects.toThrow()
  expect(() => writePlayLink(map)).toThrow()
})

it.each([
  '<script src="external"></script>', '<template src="external" />',
  '<template><button @click="import(denied)" /></template>', '<style>@import "x";</style>',
  '<template>{{ import /* comment */ ("external") }}</template>',
  '<template><img src="./missing.png" /></template>',
  '<template><img srcset="/a.png 1x, ./b.png 2x" /></template>',
  '<template><div /></template><style>.x { color: v-bind("import(external)") }</style>',
  '<script setup>import "external"</script>'
])('rejects external dependencies in SFC blocks (%s)', async (source) => {
  const map = { ...files, 'Extra.vue': source }
  await expect(readPlayLink(zipped(JSON.stringify(map)))).rejects.toThrow()
  expect(() => writePlayLink(map)).toThrow()
})

it('allows documented packages, erased types and direct project files', async () => {
  const map = { ...files, 'extra.ts': 'import type { X } from "reka-ui"\nimport "@internationalized/date"\nexport { default } from "./rows.ts"' }
  expect(await readPlayLink(writePlayLink(map))).toBe('#' + Buffer.from(JSON.stringify(map)).toString('base64'))
})

it('keeps strings and properties containing the word import', async () => {
  const map = { 'App.vue': `<template><div :title="ready ? 'import' : 'export'">{{ labels.import }} {{ 'import' }}</div></template>` }
  expect(await readPlayLink(writePlayLink(map))).toBe('#' + Buffer.from(JSON.stringify(map)).toString('base64'))
})

it('opens the editable deals example as a standalone Play project', async () => {
  const project = { 'App.vue': dealsSource }
  const hash = await readPlayLink(writePlayLink(project))
  expect(JSON.parse(Buffer.from(hash.slice(1), 'base64').toString())).toEqual(project)
})
