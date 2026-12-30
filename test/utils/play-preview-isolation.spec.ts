import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join, resolve } from 'node:path'
import { expect, it } from 'vitest'
import { restrictPreview } from '../../playgrounds/repl/preview-isolation'

const requireRepl = createRequire(resolve('playgrounds/repl/package.json'))
const source = readFileSync(join(dirname(requireRepl.resolve('@vue/repl')), 'vue-repl.js'), 'utf8')

it('allows local handlers and blocks native form navigation before any content', () => {
  const result = restrictPreview(source)
  expect(result).toContain('sandbox.setAttribute("sandbox", "allow-scripts allow-forms");')
  expect(result).toContain('form-action \'none\'')
  expect(result.indexOf('form-action \'none\'')).toBeLessThan(result.indexOf('<style>'))
  expect(result).not.toContain('"allow-top-navigation-by-user-activation"')
  expect(result).not.toContain('"allow-same-origin"')
})

it('requires a review when upstream changes or duplicates its sandbox policy', () => {
  expect(() => restrictPreview(source.replace('"allow-forms"', '"allow-downloads"'))).toThrow(/permissions/)
  expect(() => restrictPreview(source.replace('<head>', '<head lang="en">'))).toThrow(/permissions/)
  expect(() => restrictPreview(source + source)).toThrow(/permissions/)
  expect(() => restrictPreview('')).toThrow(/permissions/)
})

it('loads Air CSS anonymously in the opaque preview, including on loopback', () => {
  const app = readFileSync(resolve('playgrounds/repl/src/App.vue'), 'utf8')
  expect(app).toContain('<link crossorigin="anonymous" rel="stylesheet" href="./bitrix24-b24ui.css">')
})
