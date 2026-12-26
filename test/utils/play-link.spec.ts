import { deflateSync } from 'node:zlib'
import { expect, it } from 'vitest'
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
  const entries = [['App.vue', 'x'.repeat(20000)], ['rows.ts', '']]
  const free = 32000 - JSON.stringify(['b24-play/1', entries]).length
  entries[1]![1] = 'y'.repeat(free)
  const project = Object.fromEntries(entries)
  const hash = writePlayLink(project)
  const saved = JSON.parse(Buffer.from((await readPlayLink(hash)).slice(1), 'base64').toString())
  expect(saved).toEqual(project)
  expect(writePlayLink(saved)).toBe(hash)
  expect(() => writePlayLink({ ...project, 'rows.ts': 'y'.repeat(free + 1) })).toThrow()
})
